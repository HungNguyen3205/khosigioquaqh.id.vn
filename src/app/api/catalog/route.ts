import { getCatalog } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ ok: true, products: await getCatalog() });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Lỗi" }, { status: 500 });
  }
}
