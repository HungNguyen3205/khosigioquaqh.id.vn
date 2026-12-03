"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Gift, Palette, PackageCheck, ShoppingBag, Sparkles, Truck, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { stripVN, vnd } from "@/lib/calc";
import { CATEGORIES } from "@/lib/constants";
import { swatch } from "@/lib/colors";
import type { Category } from "@/lib/types";
import type { QtyMode } from "@/lib/pricing";
import { ProductImage, ColorDots } from "@/components/ProductImage";
import { toast } from "@/components/ui";
import { colorOptions, linePrice, retailOf, useCatalog, useShopUI, wholesaleHint, wholesaleOf, type PublicProduct } from "./catalog";
import { Stepper } from "./CartDrawer";
import { PhucLocTho } from "./PhucLocTho";
import { Blossom, Firecrackers, LanternString, Sparkle, SwimmingKoi } from "./TetDecor";

const CAT_ORDER: Category[] = ["gio-qua", "banh-keo", "yen", "ruou", "phu-kien"];

export function Storefront() {
  const { products, error } = useCatalog();
  const { q, cat, set } = useShopUI();

  const counts = useMemo(() => {
    const c: Partial<Record<Category, number>> = {};
    for (const p of products) c[p.category] = (c[p.category] ?? 0) + 1;
    return c;
  }, [products]);

  const list = useMemo(() => {
    const words = stripVN(q).split(/\s+/).filter(Boolean);
    return products
      .filter((p) => cat === "all" || p.category === cat)
      .filter((p) => {
        if (!words.length) return true;
        const hay = stripVN(`${p.code ?? ""} ${p.name} ${p.colors} ${p.segment ?? ""} ${CATEGORIES[p.category].label}`);
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category));
  }, [products, q, cat]);

  const featured = useMemo(() => products.filter((p) => p.category === "gio-qua" && (p.image || p.colorImages?.length)).slice(0, 8), [products]);
  const browsing = !q && cat === "all";

  return (
    <>
      {browsing && <Hero featured={featured} />}
      {browsing && <PhucLocTho />}

      {error && (
        <div className="mx-auto mt-6 max-w-7xl px-4 lg:px-6">
          <div className="rounded-2xl bg-lucky-50 p-4 text-sm text-lucky-800 ring-1 ring-lucky-200">⚠ {error}</div>
        </div>
      )}

      <section id="san-pham" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-8 lg:px-6">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
          <Chip active={cat === "all"} onClick={() => set({ cat: "all" })}>
            ✨ Tất cả <span className="opacity-60">{products.length}</span>
          </Chip>
          {CAT_ORDER.filter((c) => counts[c]).map((c) => (
            <Chip key={c} active={cat === c} onClick={() => set({ cat: c })}>
              {CATEGORIES[c].emoji} {CATEGORIES[c].label} <span className="opacity-60">{counts[c]}</span>
            </Chip>
          ))}
        </div>

        <div className="mt-4 mb-5 flex items-end justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold text-lucky-800 sm:text-3xl">
            <Blossom color="mai" className="spin-slow h-7 w-7 shrink-0" />
            {q ? `Kết quả cho “${q}”` : cat === "all" ? "Tất cả sản phẩm" : CATEGORIES[cat].label}
          </h2>
          <span className="shrink-0 text-sm text-muted">{list.length} sản phẩm</span>
        </div>

        {list.length === 0 ? (
          <div className="card grid place-items-center px-6 py-16 text-center">
            <div className="text-5xl">🔍</div>
            <div className="mt-3 font-semibold">Không tìm thấy sản phẩm phù hợp</div>
            <button onClick={() => set({ q: "", cat: "all" })} className="mt-3 text-sm font-semibold text-lucky-700 hover:underline">
              Xem tất cả
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>

      {browsing && <HowTo />}
      <ProductModal />
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`tap shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
        active ? "bg-lucky-600 text-white shadow-md shadow-lucky-600/25" : "bg-white text-ink/80 ring-1 ring-line hover:text-lucky-700 hover:ring-lucky-200"
      }`}
    >
      {children}
    </button>
  );
}

/* ---------------- Hero ---------------- */
function Hero({ featured }: { featured: PublicProduct[] }) {
  const set = useShopUI((s) => s.set);
  const pics = featured.slice(0, 3);
  return (
    <section className="cloud-pattern relative overflow-hidden text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold-300/20 blur-3xl" />
      {/* Đồ trang trí */}
      <LanternString count={2} className="pointer-events-none absolute top-0 left-[2%] hidden h-40 w-10 md:block" />
      <LanternString count={3} delay={-1.6} className="pointer-events-none absolute top-0 left-[46%] hidden h-52 w-12 lg:block" />
      <Firecrackers className="pointer-events-none absolute top-0 right-[1.5%] hidden h-56 w-16 xl:block" />
      <Sparkle className="pointer-events-none absolute top-[18%] left-[38%] h-4 w-4 text-gold-200" />
      <Sparkle className="pointer-events-none absolute top-[62%] left-[6%] h-3 w-3 text-lucky-100" style={{ animationDelay: "0.8s" }} />
      <Sparkle className="pointer-events-none absolute top-[12%] right-[30%] h-3.5 w-3.5 text-lucky-100" style={{ animationDelay: "1.4s" }} />
      <Sparkle className="pointer-events-none absolute bottom-[30%] right-[44%] h-5 w-5 text-gold-200" style={{ animationDelay: "0.4s" }} />
      <SwimmingKoi className="right-[4%] bottom-10 z-20 h-24 w-36 sm:h-28 sm:w-44 lg:h-32 lg:w-48" />
      <svg viewBox="0 0 1440 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-8 w-full text-cream" aria-hidden>
        <path d="M0 40 V22 C120 4 240 4 360 18 C480 32 600 34 720 20 C840 6 960 4 1080 18 C1200 32 1320 30 1440 16 V40 Z" fill="currentColor" />
      </svg>
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-36 sm:pt-16 sm:pb-40 lg:grid-cols-[1.1fr_1fr] lg:px-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-gold-100 ring-1 ring-gold-200/30">
            <Sparkles size={13} /> Xuân Đinh Mùi 2027 · Giá sỉ tận kho
          </span>
          <h1 className="mt-4 font-display text-4xl leading-[1.1] font-extrabold sm:text-5xl lg:text-6xl">
            <span className="gold-text">Trao lộc đầu xuân</span>
            <br />
            giỏ quà Tết trọn vẹn
          </h1>
          <p className="mt-4 max-w-lg text-base text-white/80 sm:text-lg">
            Giỏ quà, hộp quà, bánh kẹo, yến, rượu — chọn màu hộp yêu thích, thêm vào giỏ và gửi đơn chỉ trong 1 phút. Lấy nhiều có giá sỉ.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#san-pham"
              onClick={() => set({ cat: "gio-qua" })}
              className="tap inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-b from-gold-200 to-gold-400 px-6 font-bold text-lucky-900 shadow-lg shadow-black/20"
            >
              <Gift size={18} /> Xem giỏ quà Tết
            </a>
            <a href="#san-pham" onClick={() => set({ cat: "banh-keo" })} className="tap inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-6 font-semibold ring-1 ring-white/25 hover:bg-white/15">
              Bánh kẹo lẻ <ArrowRight size={17} />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
            <span className="flex items-center gap-1.5">
              <Palette size={16} className="text-gold-200" /> Chọn màu hộp
            </span>
            <span className="flex items-center gap-1.5">
              <PackageCheck size={16} className="text-gold-200" /> Lấy thùng giá sỉ
            </span>
            <span className="flex items-center gap-1.5">
              <Truck size={16} className="text-gold-200" /> Giao tận nơi Đà Nẵng
            </span>
          </div>
        </div>

        {pics.length > 0 && (
          <div className="relative mx-auto hidden h-[380px] w-full max-w-md sm:block">
            {pics.map((p, i) => {
              const pos = ["left-0 top-6 w-56 rotate-[-6deg] z-10", "right-0 top-0 w-60 rotate-[5deg] z-20", "left-1/2 bottom-0 w-52 -translate-x-1/2 rotate-[-2deg] z-30"][i];
              return (
                <button
                  key={p.id}
                  onClick={() => set({ detail: p.id })}
                  className={`absolute ${pos} rounded-3xl bg-white p-2 shadow-2xl shadow-black/30 transition hover:z-40 hover:scale-105`}
                >
                  <ProductImage p={p} eager className="aspect-square w-full rounded-2xl" emojiClass="text-6xl" />
                  <div className="truncate px-1 pt-1.5 text-left text-xs font-semibold text-ink">{p.name}</div>
                </button>
              );
            })}
            <Blossom color="mai" className="spin-slow absolute -top-4 right-6 z-40 h-14 w-14 drop-shadow-lg" />
            <Blossom color="dao" className="spin-slow absolute top-1/2 -right-5 z-40 h-10 w-10 drop-shadow-lg" />
          </div>
        )}
      </div>
    </section>
  );
}

function HowTo() {
  const steps = [
    { icon: "🎁", t: "Chọn quà", d: "Chọn giỏ quà, bánh kẹo, chọn màu hộp yêu thích." },
    { icon: "🛒", t: "Thêm vào giỏ", d: "Lấy nguyên thùng hoặc đủ số lượng để được giá sỉ." },
    { icon: "📝", t: "Gửi đơn", d: "Điền tên, SĐT, địa chỉ — shop gọi xác nhận & báo ship." },
    { icon: "🚚", t: "Nhận hàng", d: "Giao tận nơi, tra cứu đơn bằng mã đơn + SĐT." },
  ];
  return (
    <section className="mx-auto mt-16 max-w-7xl px-4 lg:px-6">
      <h2 className="flex items-center justify-center gap-3 text-center font-display text-2xl font-extrabold text-lucky-800 sm:text-3xl">
        <Blossom color="mai" className="spin-slow h-8 w-8" /> Đặt quà Tết chỉ 4 bước <Blossom color="dao" className="spin-slow h-8 w-8" />
      </h2>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <div key={s.t} className="card relative p-5">
            <span className="absolute top-4 right-4 font-display text-4xl font-extrabold text-lucky-50">{i + 1}</span>
            <div className="text-3xl">{s.icon}</div>
            <div className="mt-2 font-bold">{s.t}</div>
            <p className="mt-1 text-sm text-muted">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Thẻ sản phẩm ---------------- */
function StatusTag({ p }: { p: PublicProduct }) {
  if (p.status === "da-nhap") return null;
  const t = p.status === "hang-ve" ? "Hàng mới về" : "Đặt trước";
  const c = p.status === "hang-ve" ? "bg-sky-600" : "bg-amber-500";
  return <span className={`absolute top-2 left-2 z-10 rounded-full ${c} px-2 py-0.5 text-[11px] font-bold text-white shadow`}>{t}</span>;
}

function ProductCard({ p }: { p: PublicProduct }) {
  const set = useShopUI((s) => s.set);
  const add = useCart((s) => s.add);
  const [hover, setHover] = useState<string>();
  const opts = colorOptions(p);
  const ws = wholesaleOf(p);
  const quick = opts.length === 0 && p.unitsPerCarton <= 1;

  return (
    <div className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
      <button onClick={() => set({ detail: p.id })} className="relative block" aria-label={`Xem ${p.name}`}>
        <StatusTag p={p} />
        {ws > 0 && <span className="absolute top-2 right-2 z-10 rounded-full bg-gold-300 px-2 py-0.5 text-[11px] font-bold text-lucky-900 shadow">Có giá sỉ</span>}
        <ProductImage p={p} src={hover} className="aspect-square w-full transition duration-300 group-hover:scale-[1.03]" emojiClass="text-6xl" />
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <ColorDots p={p} active={hover} onActive={(src) => setHover(src)} size={16} />
        <button onClick={() => set({ detail: p.id })} className={`text-left text-sm leading-snug font-semibold hover:text-lucky-700 ${p.colorImages?.length ? "mt-2" : ""}`}>
          {p.code && <span className="mr-1 rounded bg-lucky-50 px-1 py-px align-[1px] text-[11px] font-bold text-lucky-700">{p.code}</span>}
          {p.name}
        </button>
        {p.segment && <div className="mt-0.5 text-xs text-muted">{p.segment}</div>}
        <div className="mt-auto pt-3">
          <div className="num font-display text-xl font-extrabold text-lucky-700">
            {vnd(retailOf(p))}
            <span className="ml-0.5 font-sans text-xs font-medium text-muted">/{p.unit}</span>
          </div>
          {ws > 0 && <div className="mt-0.5 text-[11px] leading-snug text-emerald-700">{wholesaleHint(p)}</div>}
          <button
            onClick={() => {
              if (!quick) return set({ detail: p.id });
              add({ productId: p.id, color: "", qtyMode: "don-vi", qty: 1 });
              toast(`Đã thêm “${p.name}” vào giỏ`);
            }}
            className="tap mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-lucky-50 text-sm font-semibold text-lucky-700 transition hover:bg-lucky-600 hover:text-white"
          >
            <ShoppingBag size={15} /> {quick ? "Thêm vào giỏ" : "Chọn mua"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Chi tiết sản phẩm ---------------- */
function ProductModal() {
  const { products } = useCatalog();
  const { detail, set } = useShopUI();
  const p = products.find((x) => x.id === detail);
  const close = () => set({ detail: null });

  useEffect(() => {
    if (!p) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  if (!p) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-lucky-900/40 pt-14 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={close}>
      {/* Chiều cao theo phần màn hình nhìn thấy (dvh) để không bị thanh địa chỉ điện thoại che; nút ✕ đứng yên khi cuộn */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="pop-in relative flex max-h-[calc(100dvh-3.5rem)] w-full flex-col overflow-hidden rounded-t-3xl bg-paper shadow-lift sm:max-h-[92dvh] sm:max-w-4xl sm:rounded-3xl"
      >
        <button onClick={close} className="absolute top-3 right-3 z-10 rounded-full bg-white/90 p-2 text-muted shadow hover:text-lucky-700" aria-label="Đóng">
          <X size={20} />
        </button>
        <div className="overflow-y-auto overscroll-contain">
          <Detail key={p.id} p={p} onDone={close} />
        </div>
      </div>
    </div>
  );
}

function Detail({ p, onDone }: { p: PublicProduct; onDone: () => void }) {
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const opts = colorOptions(p);
  const [color, setColor] = useState(opts[0]?.color ?? "");
  const canCarton = p.unitsPerCarton > 1;
  const [mode, setMode] = useState<QtyMode>("don-vi");
  const [qty, setQty] = useState(1);
  const img = opts.find((o) => o.color === color)?.image;
  const pr = linePrice(p, { qtyMode: mode, qty });
  const ws = wholesaleOf(p);

  const doAdd = (thenOpen: boolean) => {
    add({ productId: p.id, color, qtyMode: mode, qty });
    toast(`Đã thêm ${qty} ${mode === "thung" ? "thùng" : p.unit} “${p.name}”`);
    onDone();
    if (thenOpen) setOpen(true);
  };

  return (
    <div className="grid sm:grid-cols-2">
      <div className="bg-cream p-4 sm:p-6">
        <ProductImage p={p} src={img} className="aspect-square w-full rounded-2xl" emojiClass="text-8xl" />
        {opts.filter((o) => o.image).length > 1 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            {opts
              .filter((o) => o.image)
              .map((o) => (
                <button key={o.color} onClick={() => setColor(o.color)} className={`shrink-0 rounded-xl p-0.5 ring-2 ${o.color === color ? "ring-lucky-500" : "ring-transparent"}`}>
                  <ProductImage p={p} src={o.image} className="h-16 w-16 rounded-lg" />
                </button>
              ))}
          </div>
        )}
      </div>
      <div className="flex flex-col p-5 sm:p-7">
        <div className="text-xs font-semibold tracking-wide text-gold-600 uppercase">
          {CATEGORIES[p.category].emoji} {CATEGORIES[p.category].label}
          {p.segment && ` · ${p.segment}`}
        </div>
        <h2 className="mt-1 pr-8 font-display text-2xl leading-tight font-extrabold text-ink sm:text-3xl">
          {p.code && <span className="mr-2 rounded-lg bg-lucky-50 px-1.5 py-0.5 align-middle font-sans text-sm font-bold text-lucky-700">{p.code}</span>}
          {p.name}
        </h2>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="num font-display text-3xl font-extrabold text-lucky-700">{vnd(retailOf(p))}</span>
          <span className="text-sm text-muted">/{p.unit}</span>
        </div>
        {ws > 0 && <div className="mt-1 text-sm font-semibold text-emerald-700">{wholesaleHint(p)}</div>}

        {opts.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-sm font-semibold">
              Màu: <span className="text-lucky-700">{color || "—"}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {opts.map((o) => (
                <button
                  key={o.color}
                  onClick={() => setColor(o.color)}
                  className={`tap inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm font-semibold ring-2 transition ${
                    o.color === color ? "bg-lucky-50 text-lucky-800 ring-lucky-500" : "bg-white text-ink/80 ring-line hover:ring-lucky-200"
                  }`}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full ring-1 ring-black/10" style={{ background: swatch(o.color) }}>
                    {o.color === color && <Check size={13} className={/tr[aắ]ng|kem|v[aà]ng/i.test(o.color) ? "text-ink" : "text-white"} />}
                  </span>
                  {o.color}
                </button>
              ))}
            </div>
          </div>
        )}

        {canCarton && (
          <div className="mt-5">
            <div className="mb-2 text-sm font-semibold">Cách mua</div>
            <div className="grid grid-cols-2 gap-2">
              {(["don-vi", "thung"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setQty(1);
                  }}
                  className={`rounded-2xl p-3 text-left ring-2 transition ${mode === m ? "bg-lucky-50 ring-lucky-500" : "bg-white ring-line hover:ring-lucky-200"}`}
                >
                  <div className="text-sm font-bold">{m === "don-vi" ? `Mua lẻ theo ${p.unit}` : `Nguyên thùng`}</div>
                  <div className="num mt-0.5 text-xs text-muted">
                    {m === "don-vi" ? `${vnd(retailOf(p))}/${p.unit}` : `${p.unitsPerCarton} ${p.unit} · ${vnd((ws || retailOf(p)) * p.unitsPerCarton)}/thùng`}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <div>
            <div className="mb-2 text-sm font-semibold">Số lượng</div>
            <Stepper big value={qty} onChange={setQty} suffix={mode === "thung" ? `thùng (${pr.units} ${p.unit})` : p.unit} />
          </div>
          <div className="text-right">
            <div className="text-xs text-muted">Thành tiền</div>
            <div className="num font-display text-2xl font-extrabold text-lucky-700">{vnd(pr.total)}</div>
            {pr.wholesale && <div className="text-xs font-semibold text-emerald-700">Đã áp giá sỉ {vnd(pr.unitPrice)}/{p.unit}</div>}
          </div>
        </div>
        {!pr.wholesale && ws > 0 && p.minWholesale && mode === "don-vi" && (
          <div className="mt-3 rounded-xl bg-gold-100/70 px-3 py-2 text-xs text-gold-600">
            Lấy từ {p.minWholesale} {p.unit} trở lên được giá sỉ {vnd(ws)}/{p.unit}
            <button onClick={() => setQty(p.minWholesale!)} className="ml-2 font-bold underline">
              Lấy {p.minWholesale}
            </button>
          </div>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
          <button onClick={() => doAdd(false)} className="tap flex h-12 items-center justify-center gap-2 rounded-xl bg-lucky-50 font-semibold text-lucky-700 hover:bg-lucky-100">
            <ShoppingBag size={18} /> Thêm vào giỏ
          </button>
          <button
            onClick={() => doAdd(true)}
            className="tap flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 font-semibold text-white shadow-md shadow-lucky-600/30"
          >
            Mua ngay <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
