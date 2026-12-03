import { createHmac, createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "kgq_admin";
const MAX_AGE = 30 * 24 * 3600; // 30 ngày

export const adminConfigured = () => (process.env.ADMIN_PASSWORD ?? "").length >= 6;
const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "";

const sha = (s: string) => createHash("sha256").update(s).digest();
export const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("hex");

export function checkPassword(pw: string) {
  if (!adminConfigured()) return false;
  return timingSafeEqual(sha(pw), sha(process.env.ADMIN_PASSWORD as string));
}

export function makeToken() {
  const exp = Date.now() + MAX_AGE * 1000;
  return `${exp}.${sign("admin." + exp)}`;
}

export function verifyToken(t?: string) {
  if (!t || !adminConfigured()) return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const want = sign("admin." + exp);
  return sig.length === want.length && timingSafeEqual(Buffer.from(sig), Buffer.from(want));
}

export async function isAdmin() {
  return verifyToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIE !== "1",
  path: "/",
  maxAge: MAX_AGE,
};

/** Dùng trong route handler admin: trả về Response 401 nếu chưa đăng nhập */
export async function guard(): Promise<Response | null> {
  if (await isAdmin()) return null;
  return Response.json({ ok: false, error: "Chưa đăng nhập admin" }, { status: 401 });
}
