import { guard } from "@/lib/server/auth";
import { getDriver } from "@/lib/server/db";

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  try {
    const { dataUrl, name } = await req.json();
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) throw new Error("Ảnh không hợp lệ");
    const d = await getDriver();
    const r = await d.upload(dataUrl, String(name ?? "anh"));
    return Response.json({ ok: true, id: r.id, url: r.url });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Lỗi tải ảnh" }, { status: 500 });
  }
}
