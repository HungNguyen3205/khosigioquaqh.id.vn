import { guard } from "@/lib/server/auth";
import { getDriver, type SyncIn } from "@/lib/server/db";
import { setProductsCache } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  try {
    const body = (await req.json()) as SyncIn;
    const d = await getDriver();
    const orders = body.orders ?? { upserts: [], deletes: [] };
    if (body.replace) {
      // "Ghi đè" không bao giờ được làm mất đơn khách đặt trên web mà máy admin chưa có
      const cur = await d.sync({ orders: { upserts: [], deletes: [] } });
      const known = new Set(orders.upserts.map((o) => o.id));
      const keep = (cur.orders ?? []).filter((o) => o.source === "web" && !known.has(o.id));
      orders.upserts = [...orders.upserts, ...keep];
    }
    const out = await d.sync({
      replace: !!body.replace,
      products: body.products ?? { upserts: [], deletes: [] },
      orders,
    });
    if (out.products) setProductsCache(out.products);
    return Response.json({ ok: true, driver: d.kind, products: out.products ?? [], orders: out.orders ?? [] });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Lỗi đồng bộ" }, { status: 500 });
  }
}
