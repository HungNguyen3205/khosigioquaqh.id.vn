import { currentCustomer, hasCustomPassword } from "@/lib/server/customer";
import { ordersOfPhone } from "@/lib/server/orders";

export const dynamic = "force-dynamic";

/** Đơn hàng của khách đang đăng nhập */
export async function GET() {
  const ph = await currentCustomer();
  if (!ph) return Response.json({ ok: false, error: "Chưa đăng nhập" }, { status: 401 });
  try {
    const orders = await ordersOfPhone(ph);
    return Response.json({ ok: true, phone: "0" + ph, orders, customPassword: await hasCustomPassword(ph) });
  } catch {
    return Response.json({ ok: false, error: "Lỗi máy chủ, thử lại sau." }, { status: 500 });
  }
}
