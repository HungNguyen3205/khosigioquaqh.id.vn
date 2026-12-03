// Tài khoản khách: đăng nhập bằng số điện thoại đã đặt hàng.
// Mật khẩu mặc định 123456; khách đổi mật khẩu thì lưu (đã băm) trong MySQL (nếu cấu hình) hoặc data/accounts.json.
import { promises as fs } from "fs";
import path from "path";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { DATA_DIR } from "./config";
import { cookieOptions, sign } from "./auth";
import { mysqlEnabled, mysqlGetAccount, mysqlSetAccount } from "./mysql";

export const DEFAULT_CUSTOMER_PASSWORD = "123456";
export const CUSTOMER_COOKIE = "kgq_khach";
const FILE = path.join(DATA_DIR, "accounts.json");

type Account = { salt: string; hash: string; at: number };
type Accounts = Record<string, Account>;

async function load(): Promise<Accounts> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}

async function getAccount(ph: string): Promise<Account | null> {
  if (mysqlEnabled()) return mysqlGetAccount(ph);
  return (await load())[ph] ?? null;
}

const hashOf = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString("hex");

export async function checkCustomerPassword(ph: string, pw: string) {
  const acc = await getAccount(ph);
  if (!acc) return pw === DEFAULT_CUSTOMER_PASSWORD;
  const a = Buffer.from(hashOf(pw, acc.salt), "hex");
  const b = Buffer.from(acc.hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function hasCustomPassword(ph: string) {
  return !!(await getAccount(ph));
}

export async function setCustomerPassword(ph: string, pw: string) {
  const salt = randomBytes(16).toString("hex");
  const acc = { salt, hash: hashOf(pw, salt), at: Date.now() };
  if (mysqlEnabled()) return mysqlSetAccount(ph, acc);
  const all = await load();
  all[ph] = acc;
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(all), "utf8");
  await fs.rename(tmp, FILE);
}

const MAX_AGE = 30 * 24 * 3600;

export function makeCustomerToken(ph: string) {
  const exp = Date.now() + MAX_AGE * 1000;
  return `${ph}.${exp}.${sign(`khach.${ph}.${exp}`)}`;
}

/** Số điện thoại (9 số cuối) của khách đang đăng nhập, hoặc null */
export async function currentCustomer(): Promise<string | null> {
  const t = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!t) return null;
  const [ph, exp, sig] = t.split(".");
  if (!ph || !exp || !sig || Number(exp) < Date.now()) return null;
  const want = sign(`khach.${ph}.${exp}`);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  return ph;
}

export const customerCookie = { ...cookieOptions, maxAge: MAX_AGE };
