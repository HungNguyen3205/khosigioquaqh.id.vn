import { guard } from "@/lib/server/auth";
import { getConfig, isSheetUrl, saveConfig } from "@/lib/server/config";
import { callScript, getDriver } from "@/lib/server/db";
import { invalidateCatalog } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

/** Xem cấu hình lưu trữ hiện tại (không trả về mã bí mật) */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const c = await getConfig();
  const d = await getDriver();
  return Response.json({ ok: true, driver: d.kind, sheetUrl: c.sheetUrl, hasSecret: !!c.sheetSecret, fromEnv: c.fromEnv });
}

/** Kiểm tra & lưu kết nối Google Sheet. body: { sheetUrl, sheetSecret, test?: boolean } hoặc { disconnect: true } */
export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const cur = await getConfig();
  if (cur.fromEnv) return Response.json({ ok: false, error: "Đang cấu hình bằng biến môi trường trên máy chủ — sửa ở đó." }, { status: 400 });
  if (body.disconnect) {
    await saveConfig({ sheetUrl: "", sheetSecret: "" });
    invalidateCatalog();
    return Response.json({ ok: true });
  }
  const url = String(body.sheetUrl ?? "").trim();
  const secret = String(body.sheetSecret ?? "").trim() || cur.sheetSecret;
  if (!isSheetUrl(url)) return Response.json({ ok: false, error: "URL phải bắt đầu bằng https://script.google.com/" }, { status: 400 });
  if (!secret) return Response.json({ ok: false, error: "Nhập mã bí mật" }, { status: 400 });
  try {
    const r = await callScript<{ sheet: string }>(url, secret, "ping");
    if (!body.test) {
      await saveConfig({ sheetUrl: url, sheetSecret: secret });
      invalidateCatalog();
    }
    return Response.json({ ok: true, sheet: r.sheet });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Không kết nối được" }, { status: 400 });
  }
}
