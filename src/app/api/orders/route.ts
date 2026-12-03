import { placeOrder, OrderError } from "@/lib/server/orders";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit("order:" + clientIp(req), 6, 10 * 60_000)) {
    return Response.json({ ok: false, error: "Bạn gửi quá nhiều đơn, vui lòng thử lại sau ít phút hoặc gọi cho shop." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  // Ô bẫy chống bot: người thật không thấy ô này nên luôn để trống
  if (body.website) return Response.json({ ok: true, code: "W000000-0000" });
  try {
    const o = await placeOrder(body as never);
    return Response.json({ ok: true, code: o.code });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ ok: false, error: e.message }, { status: 400 });
    console.error("placeOrder", e);
    return Response.json({ ok: false, error: "Không gửi được đơn, vui lòng thử lại hoặc gọi cho shop." }, { status: 500 });
  }
}
