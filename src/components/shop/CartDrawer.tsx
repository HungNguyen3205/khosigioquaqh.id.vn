"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, KeyRound, ChevronRight, Copy, LoaderCircle, Minus, Plus, ShoppingBag, Trash2, X, Send, Sparkles } from "lucide-react";
import { useCart, useCartReady, type Customer } from "@/lib/cart";
import { vnd } from "@/lib/calc";
import { swatch } from "@/lib/colors";
import { SHOP, telHref, zaloHref } from "@/lib/shop";
import { ProductImage } from "@/components/ProductImage";
import { LuckyBag, MoneyBurst } from "./TetDecor";
import { colorOptions, linePrice, useCatalog, wholesaleOf, type PublicProduct } from "./catalog";

type Step = "cart" | "info" | "done";

export function CartDrawer() {
  const ready = useCartReady();
  const { open, setOpen, lines, setQty, remove, clear, customer, setCustomer, addPlaced } = useCart();
  const { products } = useCatalog();
  const [step, setStep] = useState<Step>("cart");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ code: string; total: number } | null>(null);
  const [trap, setTrap] = useState("");

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  useEffect(() => {
    if (open && step === "done" && !done) setStep("cart");
  }, [open, step, done]);

  const rows = useMemo(
    () =>
      lines.map((l) => {
        const p = products.find((x) => x.id === l.productId);
        return { l, p, ...linePrice(p, l) };
      }),
    [lines, products]
  );
  const valid = rows.filter((r) => r.p);
  const total = valid.reduce((s, r) => s + r.total, 0);
  const units = valid.reduce((s, r) => s + r.units, 0);
  const saved = valid.reduce((s, r) => (r.wholesale && r.p ? s + (r.p.retailPrice - r.unitPrice) * r.units : s), 0);

  if (!ready || !open) return null;

  const close = () => {
    setOpen(false);
    if (step === "done") {
      setStep("cart");
      setDone(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...customer,
          website: trap,
          items: valid.map(({ l }) => ({ productId: l.productId, color: l.color, qtyMode: l.qtyMode, qty: l.qty })),
        }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "Lỗi máy chủ" }));
      if (!data.ok) throw new Error(data.error);
      addPlaced({ code: data.code, phone: customer.phone, at: Date.now(), total });
      setDone({ code: data.code, total });
      clear();
      setCustomer({ note: "", deliveryDate: "" });
      setStep("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không gửi được đơn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-lucky-900/40 backdrop-blur-sm" onMouseDown={close}>
      <aside onMouseDown={(e) => e.stopPropagation()} className="slide-in flex h-full w-full max-w-md flex-col bg-paper shadow-lift" aria-label="Giỏ hàng">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          {step === "info" ? (
            <button onClick={() => setStep("cart")} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-700" aria-label="Quay lại">
              <ArrowLeft size={20} />
            </button>
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lucky-50 text-lucky-600">
              <ShoppingBag size={18} />
            </span>
          )}
          <h2 className="flex-1 font-display text-xl font-bold text-lucky-800">{step === "cart" ? "Giỏ hàng" : step === "info" ? "Thông tin nhận hàng" : "Đặt hàng thành công"}</h2>
          <button onClick={close} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-700" aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        {step === "done" && done ? (
          <Done code={done.code} total={done.total} phone={customer.phone} onClose={close} />
        ) : step === "cart" ? (
          <>
            <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">
              {rows.length === 0 ? (
                <div className="grid h-full place-items-center text-center text-muted">
                  <div>
                    <LuckyBag className="mx-auto mb-3 h-28 w-28" />
                    <div className="font-semibold text-ink">Giỏ hàng đang trống</div>
                    <p className="mt-1 text-sm">Chọn vài món quà Tết thật xinh nhé!</p>
                    <button onClick={close} className="mt-4 rounded-full bg-lucky-50 px-5 py-2 text-sm font-semibold text-lucky-700 hover:bg-lucky-100">
                      Xem sản phẩm
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="space-y-3">
                  {rows.map(({ l, p, unitPrice, wholesale, units, total: t }) => {
                    const img = p ? colorOptions(p).find((c) => c.color === l.color)?.image : undefined;
                    return (
                      <li key={l.key} className={`flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-line ${p ? "" : "opacity-60"}`}>
                        {p ? (
                          <ProductImage p={p} src={img} className="h-20 w-20 rounded-xl" emojiClass="text-3xl" />
                        ) : (
                          <div className="grid h-20 w-20 place-items-center rounded-xl bg-cream text-3xl">🎁</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1 text-sm leading-snug font-semibold">
                              {p ? (
                                <>
                                  {p.code && <span className="mr-1 rounded bg-lucky-50 px-1 py-px text-[11px] font-bold text-lucky-700">{p.code}</span>}
                                  {p.name}
                                </>
                              ) : (
                                "Sản phẩm không còn bán"
                              )}
                            </div>
                            <button onClick={() => remove(l.key)} className="-mt-1 -mr-1 rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-600" aria-label="Xoá">
                              <Trash2 size={15} />
                            </button>
                          </div>
                          {p && (
                            <>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                                {l.color && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2 py-0.5 ring-1 ring-line">
                                    <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ background: swatch(l.color) }} />
                                    {l.color}
                                  </span>
                                )}
                                {l.qtyMode === "thung" && (
                                  <span className="rounded-full bg-gold-100 px-2 py-0.5 font-semibold text-gold-600">
                                    Thùng {p.unitsPerCarton} {p.unit}
                                  </span>
                                )}
                                <span className="num">
                                  {vnd(unitPrice)}/{p.unit}
                                </span>
                                {wholesale && <span className="font-semibold text-emerald-700">· giá sỉ</span>}
                              </div>
                              <div className="mt-2 flex items-center justify-between">
                                <Stepper value={l.qty} onChange={(v) => setQty(l.key, v)} suffix={l.qtyMode === "thung" ? "thùng" : p.unit} />
                                <div className="num text-right font-bold text-lucky-700">
                                  {vnd(t)}
                                  {l.qtyMode === "thung" && <div className="text-[11px] font-normal text-muted">{units} {p.unit}</div>}
                                </div>
                              </div>
                              <Upsell p={p} qty={l.qty} mode={l.qtyMode} />
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {rows.length > 0 && (
              <div className="border-t border-line bg-cream/70 px-5 py-4">
                {saved > 0 && (
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    <Sparkles size={15} /> Bạn tiết kiệm {vnd(saved)} nhờ giá sỉ
                  </div>
                )}
                <div className="flex items-end justify-between">
                  <div className="text-sm text-muted">
                    Tạm tính · {units} sản phẩm
                    <div className="text-xs">Chưa gồm phí ship</div>
                  </div>
                  <div className="num font-display text-2xl font-extrabold text-lucky-700">{vnd(total)}</div>
                </div>
                <button
                  onClick={() => setStep("info")}
                  disabled={valid.length === 0}
                  className="tap mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 font-semibold text-white shadow-md shadow-lucky-600/30 disabled:opacity-50"
                >
                  Đặt hàng <Send size={17} />
                </button>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="scroll-thin flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <Info label="Họ tên *">
                <input className="input" required autoComplete="name" value={customer.customerName} onChange={(e) => setCustomer({ customerName: e.target.value })} placeholder="Nguyễn Văn A" />
              </Info>
              <Info label="Số điện thoại / Zalo *">
                <input
                  className="input"
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ phone: e.target.value })}
                  placeholder="0905 123 456"
                />
              </Info>
              <Info label="Địa chỉ giao hàng *">
                <textarea
                  className="input min-h-[72px] py-2.5"
                  required
                  autoComplete="street-address"
                  value={customer.address}
                  onChange={(e) => setCustomer({ address: e.target.value })}
                  placeholder="Số nhà, đường, phường, quận…"
                />
              </Info>
              <Info label="Ngày cần nhận hàng">
                <input className="input" type="date" min={today()} value={customer.deliveryDate} onChange={(e) => setCustomer({ deliveryDate: e.target.value })} />
              </Info>
              <Info label="Ghi chú cho shop">
                <textarea
                  className="input min-h-[72px] py-2.5"
                  value={customer.note}
                  onChange={(e) => setCustomer({ note: e.target.value })}
                  placeholder="VD: in thiệp tên công ty, xuất hoá đơn, giao giờ hành chính…"
                />
              </Info>
              {/* Ô bẫy chống bot — người dùng không nhìn thấy */}
              <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />

              <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
                <div className="mb-2 font-semibold">Đơn của bạn ({valid.length} món)</div>
                <ul className="space-y-1 text-ink/80">
                  {valid.map(({ l, p, total: t }) => (
                    <li key={l.key} className="flex gap-2">
                      <span className="min-w-0 flex-1 truncate">
                        {l.qty} {l.qtyMode === "thung" ? "thùng" : p!.unit} × {p!.name}
                        {l.color && <span className="text-muted"> ({l.color})</span>}
                      </span>
                      <span className="num">{vnd(t)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-dashed border-line pt-2 font-bold">
                  <span>Tạm tính</span>
                  <span className="num text-lucky-700">{vnd(total)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">Shop sẽ gọi/nhắn Zalo xác nhận đơn, báo phí ship và hướng dẫn đặt cọc.</p>
              </div>
              {err && <p className="rounded-xl bg-lucky-50 px-3 py-2 text-sm font-semibold text-lucky-700">⚠ {err}</p>}
            </div>
            <div className="border-t border-line bg-cream/70 px-5 py-4">
              <button
                disabled={busy || !valid.length}
                className="tap flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 font-semibold text-white shadow-md shadow-lucky-600/30 disabled:opacity-50"
              >
                {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={17} />} Gửi đơn · {vnd(total)}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
    </label>
  );
}

export function Stepper({ value, onChange, suffix, big }: { value: number; onChange: (v: number) => void; suffix?: string; big?: boolean }) {
  const h = big ? "h-11" : "h-8";
  const w = big ? "w-11" : "w-8";
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className={`inline-flex items-center overflow-hidden rounded-xl bg-white ring-1 ring-line ${h}`}>
        <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} className={`grid ${h} ${w} place-items-center text-ink/70 hover:bg-lucky-50 disabled:opacity-30`} aria-label="Bớt">
          <Minus size={big ? 17 : 14} />
        </button>
        <input
          className={`num ${big ? "w-14 text-base" : "w-10 text-sm"} h-full border-x border-line text-center font-bold outline-none`}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 1)}
        />
        <button type="button" onClick={() => onChange(value + 1)} className={`grid ${h} ${w} place-items-center text-ink/70 hover:bg-lucky-50`} aria-label="Thêm">
          <Plus size={big ? 17 : 14} />
        </button>
      </div>
      {suffix && <span className="text-xs text-muted">{suffix}</span>}
    </div>
  );
}

/** Gợi ý: còn bao nhiêu nữa thì được giá sỉ */
function Upsell({ p, qty, mode }: { p: PublicProduct; qty: number; mode: "don-vi" | "thung" }) {
  const w = wholesaleOf(p);
  if (!w || mode !== "don-vi" || !p.minWholesale || qty >= p.minWholesale) return null;
  return (
    <div className="mt-2 rounded-lg bg-gold-100/70 px-2 py-1 text-[11px] text-gold-600">
      Lấy thêm {p.minWholesale - qty} {p.unit} để được giá sỉ {vnd(w)}/{p.unit}
    </div>
  );
}

function Done({ code, total, phone, onClose }: { code: string; total: number; phone: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="scroll-thin flex-1 overflow-y-auto px-6 py-8 text-center">
      <div className="relative mx-auto h-44 w-56">
        <MoneyBurst className="h-full w-full" />
        <span className="pop-in absolute right-6 bottom-1 grid h-10 w-10 place-items-center rounded-full bg-emerald-500 text-white ring-4 ring-paper">
          <CheckCircle2 size={24} />
        </span>
      </div>
      <h3 className="mt-5 font-display text-2xl font-extrabold text-lucky-800">Cảm ơn bạn! 🧧</h3>
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-sm font-bold text-gold-600">⏳ Đơn đang chờ shop xác nhận</p>
      <p className="mt-3 text-sm text-ink/75">Shop sẽ liên hệ số {phone} để xác nhận và báo phí ship.</p>
      <div className="mx-auto mt-6 max-w-xs rounded-2xl border-2 border-dashed border-gold-300 bg-gold-100/40 p-4">
        <div className="text-xs font-semibold tracking-wide text-muted uppercase">Mã đơn của bạn</div>
        <div className="num mt-1 font-mono text-2xl font-bold tracking-wider text-lucky-700">{code}</div>
        <button
          onClick={async () => {
            await navigator.clipboard?.writeText(code).catch(() => {});
            setCopied(true);
          }}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold-600 hover:text-lucky-700"
        >
          <Copy size={13} /> {copied ? "Đã copy" : "Copy mã"}
        </button>
        <div className="mt-3 border-t border-gold-200 pt-3 text-sm">
          Tạm tính <b className="num text-lucky-700">{vnd(total)}</b>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <div className="pop-bounce relative overflow-hidden rounded-3xl bg-gradient-to-br from-lucky-600 via-lucky-500 to-lucky-700 p-[3px] text-left shadow-xl shadow-lucky-600/30">
          <div className="relative overflow-hidden rounded-[21px] bg-gradient-to-br from-lucky-600 to-lucky-800 px-4 pt-4 pb-4 text-white ring-2 ring-gold-300/80 ring-inset">
            <span className="shine-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <span className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gold-300/20" />
            <div className="flex items-center gap-2.5">
              <span className="key-wiggle grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-gold-200 to-gold-400 text-lucky-800 shadow-md">
                <KeyRound size={20} />
              </span>
              <div>
                <div className="font-display text-lg leading-tight font-extrabold gold-text">Theo dõi hành trình đơn</div>
                <div className="text-xs text-white/80">Xem đơn đã xác nhận, đang soạn hay đang giao</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/20">
                <div className="text-[10px] font-semibold tracking-wider text-gold-200 uppercase">Số điện thoại</div>
                <div className="num truncate font-mono text-base font-bold">{phone}</div>
              </div>
              <div className="rounded-xl bg-gold-300 px-3 py-2 text-lucky-900 shadow-inner">
                <div className="text-[10px] font-semibold tracking-wider uppercase opacity-70">Mật khẩu</div>
                <div className="num font-mono text-base font-extrabold tracking-[.2em]">123456</div>
              </div>
            </div>
            <Link
              href={`/tai-khoan?phone=${encodeURIComponent(phone)}`}
              onClick={onClose}
              className="cta-pulse tap mt-3 flex h-12 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-gold-200 to-gold-400 font-extrabold text-lucky-800 shadow-md hover:from-gold-100"
            >
              Đăng nhập theo dõi đơn <ChevronRight size={18} />
            </Link>
          </div>
        </div>
        {SHOP.zalo && (
          <a href={zaloHref(SHOP.zalo)} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-xl bg-sky-600 font-semibold text-white hover:bg-sky-700">
            Nhắn Zalo cho shop
          </a>
        )}
        {SHOP.phone && (
          <a href={telHref(SHOP.phone)} className="text-sm font-semibold text-muted hover:text-lucky-700">
            Gọi {SHOP.phone}
          </a>
        )}
        <button onClick={onClose} className="mt-1 text-sm font-semibold text-muted hover:text-lucky-700">
          Tiếp tục mua sắm
        </button>
      </div>
    </div>
  );
}
