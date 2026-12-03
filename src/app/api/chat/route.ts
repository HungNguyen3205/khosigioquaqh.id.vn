import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";
import { aiEnabled, aiReply, ruleReply, type ChatTurn } from "@/lib/server/chatbot";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit("chat:" + clientIp(req), 30, 10 * 60_000)) {
    return NextResponse.json({ ok: false, error: "Bạn hỏi nhanh quá, đợi Thần Tài chút xíu nha!" }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { messages?: unknown } | null;
  const raw = Array.isArray(body?.messages) ? body.messages : [];
  // Chỉ giữ 12 lượt gần nhất, cắt độ dài, bắt đầu bằng lượt của khách
  let history: ChatTurn[] = raw
    .filter((m): m is ChatTurn => !!m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim() !== "")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 800) }))
    .slice(-12);
  while (history.length && history[0].role !== "user") history = history.slice(1);
  const last = history.at(-1);
  if (!last || last.role !== "user") return NextResponse.json({ ok: false, error: "Thiếu câu hỏi" }, { status: 400 });

  const products = await getCatalog();
  if (aiEnabled()) {
    try {
      return NextResponse.json({ ok: true, ...(await aiReply(products, history)) });
    } catch (e) {
      console.error("[chat] AI lỗi, dùng trả lời tự động:", e instanceof Error ? e.message : e);
    }
  }
  return NextResponse.json({ ok: true, ...ruleReply(products, last.content) });
}
