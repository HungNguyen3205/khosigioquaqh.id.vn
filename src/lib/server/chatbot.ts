// Chatbot "Thần Tài" cho trang khách.
// - Có ANTHROPIC_API_KEY: trả lời bằng Claude, dựa trên danh mục & thông tin cửa hàng.
// - Không có key / lỗi: tự trả lời bằng bộ quy tắc (tìm sản phẩm, giá sỉ, ship, cách đặt, liên hệ…).
import Anthropic from "@anthropic-ai/sdk";
import { stripVN } from "../calc";
import { CATEGORIES } from "../constants";
import { SHOP } from "../shop";
import type { Category } from "../types";
import type { PublicProduct } from "./catalog";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
export interface ChatReply {
  reply: string;
  products: string[]; // id sản phẩm gợi ý
  ai: boolean;
}

const money = (n: number) => n.toLocaleString("vi-VN") + "đ";
const retail = (p: PublicProduct) => p.retailPrice || p.wholesalePrice;
const wholesale = (p: PublicProduct) => {
  const w = p.wholesalePrice || p.retailPrice;
  return w > 0 && w < retail(p) ? w : 0;
};

function productLine(p: PublicProduct) {
  const w = wholesale(p);
  const sỉ = w ? (p.unitsPerCarton > 1 ? `; sỉ ${money(w)}/${p.unit} khi lấy thùng ${p.unitsPerCarton}` : p.minWholesale ? `; sỉ ${money(w)}/${p.unit} từ ${p.minWholesale} ${p.unit}` : "") : "";
  return `${p.code ? p.code + " · " : ""}${p.name} [${CATEGORIES[p.category].label}${p.segment ? ", " + p.segment : ""}] — ${money(retail(p))}/${p.unit}${sỉ}${p.colors ? "; màu: " + p.colors : ""}`;
}

/* ---------------- Tìm sản phẩm ---------------- */
const CAT_WORDS: [RegExp, Category][] = [
  [/gio qua|set|hop qua|qua tet|qua bieu|combo/, "gio-qua"],
  [/banh|keo|mut|hat/, "banh-keo"],
  [/yen/, "yen"],
  [/ruou|vang|champagne/, "ruou"],
  [/phu kien|tui|gio may|no |thiep|hop giay|rom|bong/, "phu-kien"],
];
const STOP = new Set("toi minh em anh chi co ko khong cho hoi xem muon can mua lay voi va la gi nao bao nhieu gia tien re dep nhat loai shop thi duoi tren tam khoang".split(" "));

function parseBudget(q: string): { max?: number; min?: number } {
  const m = q.match(/(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|tr|trieu|cu)?/);
  if (!m) return {};
  let n = parseFloat(m[1].replace(",", "."));
  const u = m[2] ?? "";
  if (/tr|trieu|cu/.test(u)) n *= 1_000_000;
  else if (/k|nghin|ngan/.test(u) || n < 5000) n *= 1000;
  if (n < 1000) return {};
  if (/tren|tu |hon|it nhat/.test(q)) return { min: n };
  if (/tam|khoang|co/.test(q)) return { min: n * 0.7, max: n * 1.2 };
  return { max: n };
}

export function searchProducts(products: PublicProduct[], query: string, limit = 4): PublicProduct[] {
  const q = stripVN(query);
  const cat = CAT_WORDS.find(([re]) => re.test(q))?.[1];
  const budget = /\d/.test(q) && /k|nghin|ngan|tr|trieu|duoi|tren|tam|khoang|gia|tien|\d{3}/.test(q) ? parseBudget(q) : {};
  const code = q.match(/\bm\s?(\d{1,2})\b/);
  if (code) {
    const c = "m" + code[1].padStart(2, "0");
    const hit = products.filter((p) => stripVN(p.code ?? "") === c);
    if (hit.length) return hit;
  }
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+k?$/.test(w));
  const scored = products
    .filter((p) => !cat || p.category === cat)
    .filter((p) => (budget.max ? retail(p) <= budget.max : true) && (budget.min ? retail(p) >= budget.min : true))
    .map((p) => {
      const hay = stripVN(`${p.code ?? ""} ${p.name} ${p.colors} ${p.segment ?? ""} ${CATEGORIES[p.category].label}`);
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 2 : 0), 0) + (p.image || p.colorImages?.length ? 0.5 : 0);
      return { p, score };
    })
    .filter((x) => x.score >= 1 || cat || budget.max || budget.min);
  scored.sort((a, b) => b.score - a.score || (budget.max ? retail(b.p) - retail(a.p) : retail(a.p) - retail(b.p)));
  return scored.slice(0, limit).map((x) => x.p);
}

/* ---------------- Bộ quy tắc (không cần AI) ---------------- */
const contact = () =>
  [SHOP.phone && `📞 Gọi/Zalo: ${SHOP.phone}`, SHOP.email && `✉️ ${SHOP.email}`, `🕖 ${SHOP.hours}`, `📍 ${SHOP.address}`].filter(Boolean).join("\n");

export function ruleReply(products: PublicProduct[], text: string): ChatReply {
  const q = stripVN(text);
  const out = (reply: string, list: PublicProduct[] = []): ChatReply => ({ reply, products: list.map((p) => p.id), ai: false });

  if (/^(xin )?chao|^hi\b|^hello|^alo|^hey/.test(q.trim()) && q.length < 25)
    return out("Thần Tài chào bạn nè! 🧧 Bạn cần tìm giỏ quà Tết, bánh kẹo hay muốn hỏi giá sỉ? Cứ nói ngân sách (VD: “giỏ quà dưới 300k”), Thần Tài chọn giúp liền!");
  if (/so dien thoai|sdt|zalo|lien he|hotline|goi dien|dia chi|o dau|email/.test(q)) return out(`Liên hệ shop nha:\n${contact()}`);
  if (/gio mo|mo cua|dong cua|may gio/.test(q)) return out(`Shop mở cửa ${SHOP.hours}. Đặt hàng trên web thì lúc nào cũng được nha! 🌙`);
  if (/theo doi|tra cuu|don cua toi|kiem tra don|ma don|don hang|toi dau roi|bao gio giao/.test(q))
    return out(
      "Để xem hành trình đơn, bạn bấm **“Đơn của tôi”** trên đầu trang, đăng nhập bằng số điện thoại đã đặt và mật khẩu mặc định **123456**. Hoặc vào **Tra cứu đơn** bằng mã đơn + SĐT nha! 📦"
    );
  if (/ship|giao hang|van chuyen|phi giao|tinh|ngoai tinh|giao tan/.test(q)) return out(`🚚 ${SHOP.shipNote}\nGhi rõ “Ngày cần nhận hàng” khi đặt để shop sắp xếp kịp nha.`);
  if (/thanh toan|coc|chuyen khoan|tra tien|cod/.test(q))
    return out("💰 Sau khi bạn gửi đơn, shop sẽ gọi/nhắn Zalo xác nhận, báo phí ship và hướng dẫn đặt cọc/chuyển khoản. Chưa cần trả tiền trên web đâu nha!");
  if (/dat hang|cach mua|mua the nao|dat nhu nao|cach dat|order/.test(q))
    return out(
      "Đặt quà chỉ 4 bước thôi:\n1️⃣ Chọn sản phẩm, chọn màu\n2️⃣ Bấm “Thêm vào giỏ” (lấy thùng/đủ số lượng có giá sỉ)\n3️⃣ Mở giỏ → “Đặt hàng”, điền tên, SĐT, địa chỉ\n4️⃣ Shop gọi xác nhận & báo ship. Theo dõi đơn ở “Đơn của tôi” (mật khẩu 123456) 🧧"
    );
  if (/gia si|lay si|so luong lon|doanh nghiep|cong ty|nguyen thung|chiet khau|giam gia/.test(q) && !/\d/.test(q)) {
    const sets = products.filter((p) => p.minWholesale && wholesale(p)).slice(0, 3);
    return out(
      "Giá sỉ áp dụng tự động khi:\n• Lấy **nguyên thùng** bánh kẹo → giá sỉ từng hộp\n• Giỏ quà lấy **đủ số lượng tối thiểu** (VD 5–10 set) → giá sỉ\nĐơn doanh nghiệp số lượng lớn, in thiệp tên công ty… cứ ghi chú khi đặt hoặc nhắn Zalo shop nha! 🏢",
      sets
    );
  }
  if (/cam on|thank|thanks|ok|oke/.test(q) && q.length < 20) return out("Không có chi! Chúc bạn năm mới phát tài phát lộc, mua may bán đắt! 🧧💰");

  const found = searchProducts(products, text);
  if (found.length) {
    const lines = found.map((p) => `• ${p.code ? p.code + " " : ""}${p.name}: **${money(retail(p))}**/${p.unit}${wholesale(p) ? ` (sỉ ${money(wholesale(p))})` : ""}`);
    return out(`Thần Tài tìm được mấy món hợp ý nè:\n${lines.join("\n")}\nBấm vào sản phẩm bên dưới để xem ảnh, chọn màu và thêm vào giỏ nha!`, found);
  }
  return out(
    "Hihi, câu này Thần Tài chưa rõ lắm 😅 Bạn thử hỏi kiểu:\n• “Giỏ quà dưới 300k”\n• “Có yến không?”\n• “Giá sỉ thế nào?”\n• “Phí ship”\nHoặc nhắn Zalo shop " + (SHOP.zalo || SHOP.phone) + " để được tư vấn trực tiếp nha!"
  );
}

/* ---------------- Claude ---------------- */
export const aiEnabled = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const MODEL = process.env.CHATBOT_MODEL || "claude-opus-5-5";
let client: Anthropic | null = null;

function systemPrompt(products: PublicProduct[]) {
  return `Bạn là "Thần Tài" — trợ lý bán hàng dễ thương của cửa hàng ${SHOP.name} (${SHOP.address}), chuyên giỏ quà Tết, bánh kẹo, yến, rượu, phụ kiện gói quà.
Nói tiếng Việt, xưng "Thần Tài", gọi khách là "bạn", vui vẻ, ngắn gọn (tối đa khoảng 80 từ), có thể dùng 1–2 emoji Tết. Có thể dùng **in đậm** và gạch đầu dòng "•".

Chỉ dùng thông tin dưới đây. Không bịa giá, sản phẩm, khuyến mãi hay thời gian giao. Câu nào không biết thì mời khách liên hệ shop.
Khi gợi ý sản phẩm, ghi đúng mã (VD M28) hoặc đúng tên sản phẩm như trong danh mục để web hiện thẻ sản phẩm.
Không nhận đặt hàng qua chat: hướng dẫn khách bấm sản phẩm → "Thêm vào giỏ" → mở giỏ → "Đặt hàng".

THÔNG TIN CỬA HÀNG
- Liên hệ: SĐT/Zalo ${SHOP.phone}${SHOP.email ? ", email " + SHOP.email : ""}. Giờ mở cửa: ${SHOP.hours}.
- Giao hàng: ${SHOP.shipNote}
- Thanh toán: chưa trả tiền trên web; shop gọi/nhắn Zalo xác nhận, báo phí ship, hướng dẫn cọc/chuyển khoản.
- Giá sỉ tự áp dụng khi lấy nguyên thùng (bánh kẹo) hoặc lấy đủ số lượng tối thiểu (giỏ quà).
- Theo dõi đơn: bấm "Đơn của tôi", đăng nhập bằng SĐT đã đặt, mật khẩu mặc định 123456 (nên đổi sau khi đăng nhập). Hoặc "Tra cứu đơn" bằng mã đơn + SĐT.
- Trạng thái đơn: Chờ xác nhận → Đã xác nhận → Đang soạn quà → Đang giao → Đã giao.

DANH MỤC SẢN PHẨM (giá lẻ/đơn vị; giá sỉ nếu có)
${products.map(productLine).join("\n")}`;
}

export async function aiReply(products: PublicProduct[], history: ChatTurn[]): Promise<ChatReply> {
  client ??= new Anthropic();
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: [{ type: "text", text: systemPrompt(products), cache_control: { type: "ephemeral" } }],
    messages: history.map((t) => ({ role: t.role, content: t.content })),
  });
  if (response.stop_reason === "refusal") throw new Error("refusal");
  const reply = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  if (!reply) throw new Error("empty");
  // Sản phẩm được nhắc tới trong câu trả lời -> hiện thẻ
  const r = stripVN(reply);
  const mentioned = products.filter((p) => (p.code && new RegExp(`\\b${stripVN(p.code)}\\b`).test(r)) || (p.name.length > 5 && r.includes(stripVN(p.name)))).slice(0, 4);
  return { reply, products: mentioned.map((p) => p.id), ai: true };
}
