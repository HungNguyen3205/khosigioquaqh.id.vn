// Lưu trữ phía máy chủ. 3 cách (ưu tiên theo thứ tự):
//  - "mysql": MySQL/MariaDB (VD: hosting cPanel) khi có DB_NAME + DB_USER (+ ảnh ở data/uploads)
//  - "sheet": Google Sheet qua Apps Script (+ ảnh ở Google Drive) — khi đã cấu hình
//  - "file":  data/db.json (+ ảnh ở data/uploads) — mặc định, hợp khi chạy trên máy/VPS riêng
import { promises as fs } from "fs";
import path from "path";
import type { Order, Product } from "../types";
import { seedOrders, seedProducts } from "../seed";
import { uid } from "../calc";
import { ORDER_TABLE, PRODUCT_TABLE, SHEET_ORDERS, SHEET_PRODUCTS, orderToRow, productToRow, rowToOrder, rowToProduct } from "../sheetMap";
import { DATA_DIR, getConfig, isSheetUrl } from "./config";
import { mergeRecords, type Del } from "./merge";
import { mysqlEnabled, mysqlSync } from "./mysql";

export interface TableIn<T> {
  upserts: T[];
  deletes: Del[];
}
export interface SyncIn {
  replace?: boolean;
  products?: TableIn<Product>;
  orders?: TableIn<Order>;
}
export interface SyncOut {
  products?: Product[];
  orders?: Order[];
}
export interface Driver {
  kind: "file" | "sheet" | "mysql";
  sync(input: SyncIn): Promise<SyncOut>;
  upload(dataUrl: string, name: string): Promise<{ id: string; url: string }>;
  deleteFile(id: string): Promise<void>;
}

const EMPTY = { upserts: [], deletes: [] };
export const readAll = (d: Driver) => d.sync({ products: EMPTY, orders: EMPTY }) as Promise<Required<SyncOut>>;

/* ---------------- FILE ---------------- */
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
let chain: Promise<unknown> = Promise.resolve();
const withLock = <T>(fn: () => Promise<T>): Promise<T> => {
  const r = chain.then(fn);
  chain = r.catch(() => {});
  return r;
};

async function loadFile(): Promise<{ products: Product[]; orders: Order[] }> {
  try {
    return JSON.parse(await fs.readFile(DB_FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    // Lần đầu chạy: khởi tạo bằng dữ liệu mẫu lấy từ Google Sheet
    const db = { products: seedProducts, orders: seedOrders };
    await saveFile(db);
    return db;
  }
}
async function saveFile(db: { products: Product[]; orders: Order[] }) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db), "utf8");
  await fs.rename(tmp, DB_FILE);
}

const fileDriver: Driver = {
  kind: "file",
  sync: (input) =>
    withLock(async () => {
      const db = await loadFile();
      const out: SyncOut = {};
      let dirty = !!input.replace;
      if (input.products) {
        const t = input.products;
        if (t.upserts.length || t.deletes.length) dirty = true;
        db.products = mergeRecords(db.products, t.upserts, t.deletes, input.replace);
        out.products = db.products;
      }
      if (input.orders) {
        const t = input.orders;
        if (t.upserts.length || t.deletes.length) dirty = true;
        db.orders = mergeRecords(db.orders, t.upserts, t.deletes, input.replace);
        out.orders = db.orders;
      }
      if (dirty) await saveFile(db);
      return out;
    }),
  async upload(dataUrl) {
    const m = dataUrl.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
    if (!m) throw new Error("Ảnh không hợp lệ");
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 5 * 1024 * 1024) throw new Error("Ảnh quá lớn (tối đa 5MB)");
    const id = uid() + "." + (m[1] === "jpeg" ? "jpg" : m[1]);
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, id), buf);
    return { id, url: `/api/img/${id}` };
  },
  async deleteFile(id) {
    if (!/^[\w.-]+$/.test(id)) return;
    await fs.unlink(path.join(UPLOAD_DIR, id)).catch(() => {});
  },
};

/* ---------------- GOOGLE SHEET ---------------- */
export async function callScript<T = Record<string, unknown>>(url: string, secret: string, action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(url.trim(), {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, secret: secret.trim(), ...payload }),
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google trả lỗi (${res.status})`);
  const text = await res.text();
  let data: { ok?: boolean; error?: string };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Không đọc được phản hồi từ Apps Script — kiểm tra URL và quyền truy cập “Bất kỳ ai”.");
  }
  if (!data.ok) throw new Error(data.error || "Lỗi Apps Script");
  return data as T;
}

function sheetDriver(url: string, secret: string): Driver {
  return {
    kind: "sheet",
    async sync(input) {
      const tables = [];
      if (input.products)
        tables.push({ ...PRODUCT_TABLE, replace: !!input.replace, upserts: input.products.upserts.map(productToRow), deletes: input.products.deletes });
      if (input.orders) tables.push({ ...ORDER_TABLE, replace: !!input.replace, upserts: input.orders.upserts.map(orderToRow), deletes: input.orders.deletes });
      const res = await callScript<{ tables: Record<string, (string | number | boolean | null)[][]> }>(url, secret, "sync", { tables });
      const out: SyncOut = {};
      if (input.products) out.products = (res.tables[SHEET_PRODUCTS] ?? []).map(rowToProduct).filter(Boolean) as Product[];
      if (input.orders) out.orders = (res.tables[SHEET_ORDERS] ?? []).map(rowToOrder).filter(Boolean) as Order[];
      return out;
    },
    async upload(dataUrl, name) {
      const [meta, data] = dataUrl.split(",");
      const mime = meta.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
      const safe = name.replace(/[^\p{L}\p{N}\- ]/gu, "").slice(0, 60) || "anh";
      return callScript<{ id: string; url: string }>(url, secret, "upload", { data, mime, name: `${safe}.jpg` });
    },
    async deleteFile(id) {
      await callScript(url, secret, "deleteFile", { id }).catch(() => {});
    },
  };
}

/* ---------------- MYSQL ---------------- */
const mysqlDriver: Driver = {
  kind: "mysql",
  sync: (input) => mysqlSync(input),
  upload: (dataUrl, name) => fileDriver.upload(dataUrl, name),
  deleteFile: (id) => fileDriver.deleteFile(id),
};

export async function getDriver(): Promise<Driver> {
  if (mysqlEnabled()) return mysqlDriver;
  const c = await getConfig();
  if (isSheetUrl(c.sheetUrl) && c.sheetSecret) return sheetDriver(c.sheetUrl, c.sheetSecret);
  return fileDriver;
}
