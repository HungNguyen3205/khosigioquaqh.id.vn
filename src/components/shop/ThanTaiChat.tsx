"use client";
// Chatbot "Thần Tài": nút nổi góc phải, mở khung chat tư vấn quà Tết.
import { Fragment, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle, SendHorizontal, X } from "lucide-react";
import { vnd } from "@/lib/calc";
import { ProductImage } from "@/components/ProductImage";
import { ThanTaiSvg } from "./ThanTai";
import { retailOf, useCatalog, useShopUI } from "./catalog";

type Msg = { role: "user" | "assistant"; content: string; products?: string[] };

const GREETING: Msg = {
  role: "assistant",
  content: "Chúc mừng năm mới! 🧧 Thần Tài đây — bạn cần tìm giỏ quà theo ngân sách, hỏi giá sỉ hay cách đặt hàng? Cứ hỏi nha!",
};
const QUICK = ["Giỏ quà dưới 300k", "Giá sỉ thế nào?", "Cách đặt hàng", "Theo dõi đơn", "Phí ship", "Liên hệ shop"];
const STORE_KEY = "kgq-chat";

/** **in đậm** + xuống dòng */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (part.startsWith("**") && part.endsWith("**") ? <b key={j}>{part.slice(2, -2)}</b> : <Fragment key={j}>{part}</Fragment>))}
        </Fragment>
      ))}
    </>
  );
}

export function ThanTaiChat() {
  const { products } = useCatalog();
  const setUI = useShopUI((s) => s.set);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Giữ cuộc trò chuyện trong phiên làm việc
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (Array.isArray(saved) && saved.length) setMsgs(saved);
    } catch {}
    const t = setTimeout(() => setTeaser(true), 2500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-30)));
    } catch {}
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);
  useEffect(() => {
    if (open) {
      setTeaser(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => m !== GREETING).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({ ok: false }));
      setMsgs((m) => [...m, data.ok ? { role: "assistant", content: data.reply, products: data.products } : { role: "assistant", content: data.error || "Thần Tài bị lag xíu 😅 Bạn hỏi lại giúp nha!" }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: "Mất kết nối rồi 😅 Bạn thử lại sau chút nha!" }]);
    } finally {
      setBusy(false);
    }
  };

  const openProduct = (id: string) => {
    setUI({ detail: id });
    if (window.innerWidth < 640) setOpen(false);
    if (pathname !== "/") router.push("/");
  };

  return (
    <>
      {/* Nút nổi */}
      {!open && (
        <div className="fixed right-4 bottom-20 z-30 flex items-end gap-2 sm:right-5 sm:bottom-5">
          {teaser && (
            <button onClick={() => setOpen(true)} className="pop-in mb-6 hidden rounded-2xl rounded-br-sm bg-white px-3 py-2 text-left text-sm font-semibold text-lucky-800 shadow-lift ring-1 ring-gold-200 sm:block">
              Hỏi Thần Tài nè! 💬
              <span className="block text-xs font-normal text-muted">Tư vấn quà Tết miễn phí</span>
            </button>
          )}
          <button onClick={() => setOpen(true)} aria-label="Mở chat với Thần Tài" className="group relative">
            <span className="absolute inset-2 animate-ping rounded-full bg-gold-300/50" />
            <span className="relative grid h-[4.5rem] w-[4.5rem] place-items-center overflow-hidden rounded-full bg-gradient-to-b from-gold-100 to-gold-300 shadow-lift ring-4 ring-white sm:h-20 sm:w-20">
              <ThanTaiSvg className="thantai-bob mt-3 h-[115%] w-[115%]" />
            </span>
            <span className="absolute -top-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-lucky-600 text-xs text-white ring-2 ring-white">💬</span>
          </button>
        </div>
      )}

      {/* Khung chat */}
      {open && (
        <div
          role="dialog"
          aria-label="Chat với Thần Tài"
          className="pop-in fixed inset-x-2 bottom-2 z-40 flex h-[min(620px,calc(100dvh-1rem))] flex-col overflow-hidden rounded-3xl bg-paper shadow-2xl ring-1 ring-gold-200 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]"
        >
          <div className="cloud-pattern relative flex items-center gap-3 px-4 py-3 text-white">
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-b from-gold-100 to-gold-300 ring-2 ring-gold-200">
              <ThanTaiSvg className="thantai-bob mt-2.5 h-[115%] w-[115%]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg leading-tight font-extrabold gold-text">Thần Tài tư vấn</div>
              <div className="flex items-center gap-1.5 text-xs text-white/80">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Đang trực · trả lời ngay
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Đóng chat" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15">
              <X size={20} />
            </button>
          </div>

          <div ref={listRef} className="scroll-thin flex-1 space-y-3 overflow-y-auto px-3 py-4">
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-gradient-to-b from-lucky-500 to-lucky-600 px-3.5 py-2 text-sm text-white shadow">{m.content}</div>
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-gold-100 ring-1 ring-gold-200">
                    <ThanTaiSvg className="mt-1.5 h-[120%] w-[120%]" />
                  </span>
                  <div className="min-w-0 max-w-[85%]">
                    <div className="rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-sm leading-relaxed text-ink shadow-sm ring-1 ring-line">
                      <Rich text={m.content} />
                    </div>
                    {!!m.products?.length && (
                      <div className="mt-2 grid gap-1.5">
                        {m.products
                          .map((id) => products.find((p) => p.id === id))
                          .filter((p) => !!p)
                          .map((p) => (
                            <button
                              key={p.id}
                              onClick={() => openProduct(p.id)}
                              className="flex items-center gap-2.5 rounded-xl bg-white p-1.5 pr-3 text-left shadow-sm ring-1 ring-line transition hover:ring-lucky-300"
                            >
                              <ProductImage p={p} className="h-12 w-12 shrink-0 rounded-lg" emojiClass="text-2xl" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-semibold">{p.name}</span>
                                <span className="num text-xs font-bold text-lucky-700">{vnd(retailOf(p))}</span>
                              </span>
                              <span className="text-xs font-semibold text-gold-600">Xem →</span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
            {busy && (
              <div className="flex items-center gap-2 pl-10 text-xs text-muted">
                <LoaderCircle size={14} className="animate-spin text-lucky-500" /> Thần Tài đang gõ…
              </div>
            )}
          </div>

          <div className="border-t border-line bg-white/70 px-3 pt-2 pb-3">
            <div className="scroll-thin -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {QUICK.map((q) => (
                <button
                  key={q}
                  onClick={() => void send(q)}
                  disabled={busy}
                  className="shrink-0 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-lucky-800 ring-1 ring-gold-200 hover:bg-gold-200 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex gap-2"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder="Hỏi Thần Tài về quà Tết…"
                className="input h-11 flex-1"
                aria-label="Câu hỏi"
              />
              <button disabled={busy || !input.trim()} aria-label="Gửi" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 text-white disabled:opacity-50">
                <SendHorizontal size={18} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
