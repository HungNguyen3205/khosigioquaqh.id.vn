import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminConfigured, checkPassword, cookieOptions, makeToken } from "@/lib/server/auth";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return Response.json({ ok: false, error: "Chưa đặt mật khẩu admin (ADMIN_PASSWORD trong file .env.local, ít nhất 6 ký tự)." }, { status: 500 });
  }
  if (!rateLimit("login:" + clientIp(req), 10, 15 * 60_000)) {
    return Response.json({ ok: false, error: "Sai quá nhiều lần, thử lại sau 15 phút." }, { status: 429 });
  }
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!checkPassword(String(password ?? ""))) return Response.json({ ok: false, error: "Sai mật khẩu" }, { status: 401 });
  (await cookies()).set(ADMIN_COOKIE, makeToken(), cookieOptions);
  return Response.json({ ok: true });
}
