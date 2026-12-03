import { cookies } from "next/headers";
import { checkCustomerPassword, CUSTOMER_COOKIE, customerCookie, makeCustomerToken } from "@/lib/server/customer";
import { ordersOfPhone, phoneKey } from "@/lib/server/orders";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!process.env.SESSION_SECRET && !process.env.ADMIN_PASSWORD) {
    return Response.json({ ok: false, error: "Máy chủ chưa cấu hình SESSION_SECRET" }, { status: 500 });
  }
  if (!rateLimit("cus-login:" + clientIp(req), 10, 15 * 60_000)) {
    return Response.json({ ok: false, error: "Đăng nhập sai quá nhiều lần, thử lại sau 15 phút." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const ph = phoneKey(String(body.phone ?? ""));
  const pw = String(body.password ?? "");
  if (ph.length < 9) return Response.json({ ok: false, error: "Nhập số điện thoại đã dùng khi đặt hàng" }, { status: 400 });
  if (!(await checkCustomerPassword(ph, pw))) return Response.json({ ok: false, error: "Sai số điện thoại hoặc mật khẩu" }, { status: 401 });
  if ((await ordersOfPhone(ph)).length === 0) {
    return Response.json({ ok: false, error: "Chưa có đơn hàng nào với số điện thoại này" }, { status: 404 });
  }
  (await cookies()).set(CUSTOMER_COOKIE, makeCustomerToken(ph), customerCookie);
  return Response.json({ ok: true });
}
