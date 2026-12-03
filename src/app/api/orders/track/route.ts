import { trackOrder } from "@/lib/server/orders";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!rateLimit("track:" + clientIp(req), 30, 10 * 60_000)) {
    return Response.json({ ok: false, error: "Tra cứu quá nhiều lần, thử lại sau." }, { status: 429 });
  }
  const u = new URL(req.url);
  const code = u.searchParams.get("code") ?? "";
  const phone = u.searchParams.get("phone") ?? "";
  if (!code || !phone) return Response.json({ ok: false, error: "Nhập mã đơn và số điện thoại" }, { status: 400 });
  try {
    const o = await trackOrder(code, phone);
    if (!o) return Response.json({ ok: false, error: "Không tìm thấy đơn — kiểm tra lại mã đơn và số điện thoại đặt hàng." }, { status: 404 });
    return Response.json({ ok: true, order: o });
  } catch {
    return Response.json({ ok: false, error: "Lỗi máy chủ, thử lại sau." }, { status: 500 });
  }
}
