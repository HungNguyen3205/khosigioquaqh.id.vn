import { guard } from "@/lib/server/auth";
import { getDriver } from "@/lib/server/db";

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const { id } = await req.json().catch(() => ({ id: "" }));
  if (id) await (await getDriver()).deleteFile(String(id));
  return Response.json({ ok: true });
}
