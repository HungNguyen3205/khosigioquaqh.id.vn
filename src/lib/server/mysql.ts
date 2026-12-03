// Lưu trữ bằng MySQL/MariaDB (VD: cơ sở dữ liệu của hosting cPanel).
// Bật khi có DB_NAME + DB_USER trong biến môi trường. Bảng tự tạo ở lần chạy đầu.
//   kgq_products / kgq_orders : mỗi dòng 1 bản ghi (JSON), gộp theo "bản mới hơn thắng"
//   kgq_accounts               : mật khẩu (đã băm) của tài khoản khách
//   kgq_meta                   : cờ đã khởi tạo dữ liệu
import { promises as fs } from "fs";
import path from "path";
import mysql, { type Pool, type PoolConnection, type RowDataPacket } from "mysql2/promise";
import type { Order, Product } from "../types";
import { seedOrders, seedProducts } from "../seed";
import { DATA_DIR } from "./config";
import { mergeRecords } from "./merge";

export const mysqlEnabled = () => !!(process.env.DB_NAME && process.env.DB_USER);

const g = globalThis as unknown as { __kgqPool?: Pool; __kgqInit?: Promise<void> };

export function pool(): Pool {
  g.__kgqPool ??= mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: "utf8mb4",
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true,
  });
  return g.__kgqPool;
}

const TABLES = { products: "kgq_products", orders: "kgq_orders" } as const;
type Table = keyof typeof TABLES;

function init(): Promise<void> {
  g.__kgqInit ??= (async () => {
    const p = pool();
    const opts = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    for (const t of Object.values(TABLES)) {
      await p.query(`CREATE TABLE IF NOT EXISTS ${t} (id VARCHAR(64) NOT NULL PRIMARY KEY, updated_at BIGINT NOT NULL DEFAULT 0, data LONGTEXT NOT NULL) ${opts}`);
    }
    await p.query(`CREATE TABLE IF NOT EXISTS kgq_accounts (phone VARCHAR(20) NOT NULL PRIMARY KEY, salt VARCHAR(64) NOT NULL, hash VARCHAR(128) NOT NULL, at BIGINT NOT NULL) ${opts}`);
    await p.query(`CREATE TABLE IF NOT EXISTS kgq_meta (k VARCHAR(64) NOT NULL PRIMARY KEY, v TEXT NOT NULL) ${opts}`);
    await withDbLock(async (c) => {
      const [m] = await c.query<RowDataPacket[]>("SELECT v FROM kgq_meta WHERE k = 'seeded'");
      if (m.length) return;
      // Lần đầu: lấy dữ liệu cũ trong data/db.json nếu có, không thì dùng dữ liệu mẫu
      let db = { products: seedProducts, orders: seedOrders };
      try {
        db = JSON.parse(await fs.readFile(path.join(DATA_DIR, "db.json"), "utf8"));
      } catch {}
      for (const t of ["products", "orders"] as Table[]) {
        const [n] = await c.query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM ${TABLES[t]}`);
        if (Number(n[0].n) === 0) await upsertRows(c, t, db[t] ?? []);
      }
      await c.query("INSERT INTO kgq_meta (k, v) VALUES ('seeded', ?)", [String(Date.now())]);
    });
  })().catch((e) => {
    g.__kgqInit = undefined; // lỗi kết nối: lần sau thử lại
    throw e;
  });
  return g.__kgqInit;
}

/** Khoá dùng chung giữa các tiến trình (Passenger có thể chạy nhiều tiến trình) */
async function withDbLock<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await pool().getConnection();
  try {
    const [r] = await c.query<RowDataPacket[]>("SELECT GET_LOCK('kgq_sync', 15) AS ok");
    if (Number(r[0].ok) !== 1) throw new Error("Cơ sở dữ liệu đang bận, thử lại sau");
    try {
      return await fn(c);
    } finally {
      await c.query("SELECT RELEASE_LOCK('kgq_sync')");
    }
  } finally {
    c.release();
  }
}

async function loadRows<T>(c: PoolConnection, t: Table): Promise<Map<string, { json: string; rec: T }>> {
  const [rows] = await c.query<RowDataPacket[]>(`SELECT id, data FROM ${TABLES[t]}`);
  return new Map(rows.map((r) => [r.id as string, { json: r.data as string, rec: JSON.parse(r.data) as T }]));
}

async function upsertRows(c: PoolConnection, t: Table, recs: { id: string; updatedAt: number }[]) {
  for (let i = 0; i < recs.length; i += 200) {
    const chunk = recs.slice(i, i + 200);
    await c.query(
      `INSERT INTO ${TABLES[t]} (id, updated_at, data) VALUES ? ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at), data = VALUES(data)`,
      [chunk.map((r) => [r.id, r.updatedAt || 0, JSON.stringify(r)])],
    );
  }
}

export interface MysqlTableIn<T> {
  upserts: T[];
  deletes: { id: string; at: number }[];
}

/** Gộp thay đổi vào bảng, trả về toàn bộ bản ghi sau khi gộp */
export async function mysqlSync(input: {
  replace?: boolean;
  products?: MysqlTableIn<Product>;
  orders?: MysqlTableIn<Order>;
}): Promise<{ products?: Product[]; orders?: Order[] }> {
  await init();
  return withDbLock(async (c) => {
    const out: { products?: Product[]; orders?: Order[] } = {};
    for (const t of ["products", "orders"] as const) {
      const tin = input[t] as MysqlTableIn<Product | Order> | undefined;
      if (!tin) continue;
      const cur = await loadRows<Product | Order>(c, t);
      const merged = mergeRecords([...cur.values()].map((v) => v.rec), tin.upserts, tin.deletes, input.replace);
      const keep = new Set(merged.map((r) => r.id));
      const changed = merged.filter((r) => cur.get(r.id)?.json !== JSON.stringify(r));
      const removed = [...cur.keys()].filter((id) => !keep.has(id));
      if (changed.length || removed.length) {
        await c.beginTransaction();
        try {
          await upsertRows(c, t, changed);
          if (removed.length) await c.query(`DELETE FROM ${TABLES[t]} WHERE id IN (?)`, [removed]);
          await c.commit();
        } catch (e) {
          await c.rollback();
          throw e;
        }
      }
      (out as Record<string, unknown>)[t] = merged;
    }
    return out;
  });
}

/* ---------- tài khoản khách ---------- */
export async function mysqlGetAccount(phone: string) {
  await init();
  const [r] = await pool().query<RowDataPacket[]>("SELECT salt, hash, at FROM kgq_accounts WHERE phone = ?", [phone]);
  return r.length ? { salt: r[0].salt as string, hash: r[0].hash as string, at: Number(r[0].at) } : null;
}

export async function mysqlSetAccount(phone: string, acc: { salt: string; hash: string; at: number }) {
  await init();
  await pool().query(
    "INSERT INTO kgq_accounts (phone, salt, hash, at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE salt = VALUES(salt), hash = VALUES(hash), at = VALUES(at)",
    [phone, acc.salt, acc.hash, acc.at],
  );
}
