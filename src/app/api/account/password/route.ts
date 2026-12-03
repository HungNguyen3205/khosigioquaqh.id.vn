import { checkCustomerPassword, currentCustomer, setCustomerPassword } from "@/lib/server/customer";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ph = await currentCustomer();
  if (!ph) return Response.json({ ok: false, error: "Chưa đăng nhập" }, { status: 401 });
  if (!rateLimit("cus-pw:" + clientIp(req), 10, 15 * 60_000)) {
    return Response.json({ ok: false, error: "Thử lại sau ít phút." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const oldPw = String(body.oldPassword ?? "");
  const newPw = String(body.newPassword ?? "");
  if (!(await checkCustomerPassword(ph, oldPw))) return Response.json({ ok: false, error: "Mật khẩu hiện tại chưa đúng" }, { status: 400 });
  if (newPw.length < 6) return Response.json({ ok: false, error: "Mật khẩu mới cần ít nhất 6 ký tự" }, { status: 400 });
  if (newPw === "123456") return Response.json({ ok: false, error: "Hãy chọn mật khẩu khác 123456" }, { status: 400 });
  await setCustomerPassword(ph, newPw);
  return Response.json({ ok: true });
}
