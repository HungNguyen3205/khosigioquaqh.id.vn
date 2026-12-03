"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Minus,
  Plus,
  Save,
  Search,
  ShoppingBasket,
  Trash2,
  User,
  Phone,
  MapPin,
  Wand2,
  X,
  TrendingUp,
  TrendingDown,
  PackageOpen,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { Category, OrderItem, Product } from "@/lib/types";
import { CATEGORIES, EXTRA_PRESETS, ORDER_STATUS } from "@/lib/constants";
import { itemPrice, itemTotals, orderTotals, short, stripVN, unitCost, vnd } from "@/lib/calc";
import { Button, Field, MoneyInput, PageHeader, ProfitText, toast } from "@/components/ui";
import type { OrderStatus } from "@/lib/types";
import { ColorDots, ProductImage } from "@/components/ProductImage";
import { splitColors, swatch } from "@/lib/colors";

export default function CreateOrderPage() {
  const router = useRouter();
  const s = useStore();
  const { products, draft } = s;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [hideUnpriced, setHideUnpriced] = useState(true);

  const list = useMemo(() => {
    const k = stripVN(q);
    return products
      .filter((p) => (cat === "all" || p.category === cat) && (!hideUnpriced || p.wholesalePrice || p.retailPrice))
      .filter((p) => !k || stripVN(`${p.code ?? ""} ${p.name} ${p.colors}`).includes(k))
      .sort((a, b) => (a.code ?? "zz").localeCompare(b.code ?? "zz") || a.name.localeCompare(b.name, "vi"));
  }, [products, q, cat, hideUnpriced]);

  const inCart = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of draft.items) m.set(it.productId, (m.get(it.productId) ?? 0) + itemTotals(it).units);
    return m;
  }, [draft.items]);

  const t = orderTotals(draft);

  const save = () => {
    const wasEditing = !!draft.editingId;
    const o = s.commitDraft();
    if (o) {
      toast(wasEditing ? `Đã cập nhật đơn ${o.code}` : `Đã tạo đơn ${o.code} 🎉`);
      router.push("/admin/don-hang");
    }
  };

  const copyQuote = async () => {
    const lines = draft.items.map((it, i) => {
      const tt = itemTotals(it);
      const qty = it.qtyMode === "thung" ? `${it.qty} thùng (${tt.units} ${it.unit})` : `${it.qty} ${it.unit}`;
      return `${i + 1}. ${it.name} – ${qty} × ${vnd(itemPrice(it))} = ${vnd(tt.revenue)}${it.colorNote ? ` (${it.colorNote})` : ""}`;
    });
    const txt = [
      "🧧 BÁO GIÁ – KHO SỈ GIỎ QUÀ ĐÀ NẴNG",
      draft.customerName && `Khách: ${draft.customerName}${draft.phone ? " – " + draft.phone : ""}`,
      "",
      ...lines,
      "",
      `Tiền hàng: ${vnd(t.goods)}`,
      draft.shipCharge ? `Phí ship: ${vnd(draft.shipCharge)}` : "",
      draft.discount ? `Giảm giá: -${vnd(draft.discount)}` : "",
      `👉 TỔNG: ${vnd(t.total)}`,
      draft.depositPercent ? `Cọc ${draft.depositPercent}%: ${vnd(t.depositSuggest)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    await navigator.clipboard.writeText(txt.replace(/\n\n\n+/g, "\n\n"));
    toast("Đã copy báo giá — dán vào Zalo nhé!");
  };

  return (
    <div>
      <PageHeader
        title={draft.editingId ? "Sửa đơn hàng" : "Tạo đơn mới"}
        subtitle="Chọn nhiều món quà, cộng thêm giá từng món và xem ngay lời / lỗ"
        actions={
          draft.editingId ? (
            <Button variant="outline" onClick={s.resetDraft}>
              <X size={16} /> Huỷ sửa
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_540px]">
        {/* ============ PRODUCT PICKER ============ */}
        <section className="min-w-0">
          <div className="card sticky top-[60px] z-10 mb-4 space-y-3 p-3 lg:top-3">
            <div className="relative">
              <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input className="input pl-9" placeholder="Tìm nhanh món quà..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="scroll-thin flex gap-2 overflow-x-auto pb-0.5">
              <CatBtn active={cat === "all"} onClick={() => setCat("all")}>
                ✨ Tất cả
              </CatBtn>
              {(Object.keys(CATEGORIES) as Category[]).map((c) => (
                <CatBtn key={c} active={cat === c} onClick={() => setCat(c)}>
                  {CATEGORIES[c].emoji} {CATEGORIES[c].label}
                </CatBtn>
              ))}
              <label className="ml-auto flex shrink-0 cursor-pointer items-center gap-2 pl-2 text-xs text-muted">
                <input type="checkbox" checked={hideUnpriced} onChange={(e) => setHideUnpriced(e.target.checked)} className="accent-lucky-600" />
                Ẩn món chưa có giá
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {list.map((p) => (
              <ProductTile key={p.id} p={p} tier={draft.tier} count={inCart.get(p.id) ?? 0} onAdd={(mode) => s.addToDraft(p, mode)} />
            ))}
            {list.length === 0 && <div className="col-span-full py-12 text-center text-muted">Không có món nào phù hợp</div>}
          </div>
        </section>

        {/* ============ ORDER PANEL ============ */}
        <section className="space-y-4 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:pr-1 scroll-thin">
          {/* Customer */}
          <div className="card p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <IconInput icon={<User size={16} />} placeholder="Tên khách hàng" value={draft.customerName} onChange={(v) => s.setDraft({ customerName: v })} />
              <IconInput icon={<Phone size={16} />} placeholder="Số điện thoại" value={draft.phone} onChange={(v) => s.setDraft({ phone: v })} />
              <IconInput icon={<MapPin size={16} />} placeholder="Địa chỉ giao" value={draft.address} onChange={(v) => s.setDraft({ address: v })} className="sm:col-span-2" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="flex rounded-xl bg-cream p-1 ring-1 ring-line">
                {(["si", "le"] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => s.setTier(tier)}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${draft.tier === tier ? "bg-lucky-600 text-white shadow" : "text-muted hover:text-ink"}`}
                  >
                    Giá {tier === "si" ? "sỉ" : "lẻ"}
                  </button>
                ))}
              </div>
              <select className="input w-auto" value={draft.status} onChange={(e) => s.setDraft({ status: e.target.value as OrderStatus })}>
                {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {ORDER_STATUS[k].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Items */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-gradient-to-r from-lucky-600 to-lucky-700 px-4 py-3 text-white">
              <div className="flex items-center gap-2 font-bold">
                <ShoppingBasket size={18} className="text-gold-200" />
                Giỏ đơn ({draft.items.length} món · {t.units} đv)
              </div>
              {draft.items.length > 0 && (
                <button onClick={s.resetDraft} className="text-xs text-white/80 hover:text-white hover:underline">
                  Xoá hết
                </button>
              )}
            </div>

            {draft.items.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-gold-100/50 px-4 py-2.5 text-xs">
                <Wand2 size={14} className="text-gold-600" />
                <span className="mr-1 font-semibold text-ink/80">Cộng thêm tất cả:</span>
                {[0, ...EXTRA_PRESETS].map((v) => (
                  <button key={v} onClick={() => s.applyExtraAll(v)} className="rounded-full bg-white px-2.5 py-1 font-semibold text-lucky-700 ring-1 ring-gold-300 hover:bg-gold-200">
                    {v ? "+" + short(v) : "0"}
                  </button>
                ))}
              </div>
            )}

            {draft.items.length === 0 ? (
              <div className="grid place-items-center gap-2 px-6 py-12 text-center">
                <PackageOpen size={44} className="text-lucky-200" />
                <div className="font-semibold">Chưa có món nào</div>
                <p className="text-sm text-muted">Bấm vào sản phẩm bên cạnh để thêm vào đơn</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {draft.items.map((it, i) => (
                  <LineItem key={i} it={it} p={products.find((x) => x.id === it.productId)} onChange={(patch) => s.updateItem(i, patch)} onRemove={() => s.removeItem(i)} />
                ))}
              </ul>
            )}
          </div>

          {/* Costs */}
          <div className="card grid gap-3 p-4 sm:grid-cols-2">
            <Field label="Phí ship thu khách">
              <MoneyInput value={draft.shipCharge} onChange={(n) => s.setDraft({ shipCharge: n })} />
            </Field>
            <Field label="Giảm giá cho khách">
              <MoneyInput value={draft.discount} onChange={(n) => s.setDraft({ discount: n })} />
            </Field>
            <Field label="Chi phí phát sinh (mình chịu)" hint="Ship trả, bao bì, chạy quảng cáo...">
              <MoneyInput value={draft.extraCost} onChange={(n) => s.setDraft({ extraCost: n })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Cọc %">
                <input className="input num" type="number" value={draft.depositPercent} onChange={(e) => s.setDraft({ depositPercent: parseFloat(e.target.value) || 0 })} />
              </Field>
              <Field label="Đã nhận cọc">
                <MoneyInput value={draft.depositPaid} onChange={(n) => s.setDraft({ depositPaid: n })} />
              </Field>
            </div>
            <Field label="Ghi chú đơn" className="sm:col-span-2">
              <textarea className="input min-h-[56px]" value={draft.note} onChange={(e) => s.setDraft({ note: e.target.value })} placeholder="VD: giao trước 25 tháng Chạp..." />
            </Field>
          </div>

          {/* Summary */}
          <Summary t={t} draft={draft} />

          <div className="flex gap-2">
            <Button variant="outline" size="lg" className="flex-1" disabled={!draft.items.length} onClick={copyQuote}>
              <Copy size={18} /> Copy báo giá
            </Button>
            <Button size="lg" className="flex-[1.4]" disabled={!draft.items.length} onClick={save}>
              <Save size={18} /> {draft.editingId ? "Cập nhật đơn" : "Lưu đơn hàng"}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function CatBtn({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition ${
        active ? "bg-lucky-600 text-white ring-lucky-600" : "bg-white text-ink ring-line hover:ring-lucky-200"
      }`}
    >
      {children}
    </button>
  );
}

function ProductTile({ p, tier, count, onAdd }: { p: Product; tier: "si" | "le"; count: number; onAdd: (mode: OrderItem["qtyMode"]) => void }) {
  const price = tier === "le" ? p.retailPrice || p.wholesalePrice : p.wholesalePrice || p.retailPrice;
  const cost = unitCost(p);
  const lai = price - cost;
  const [preview, setPreview] = useState<string | undefined>();
  return (
    <div
      className={`group relative flex flex-col rounded-2xl border bg-paper p-2.5 transition hover:-translate-y-0.5 hover:shadow-lift ${
        count ? "border-lucky-500 ring-2 ring-lucky-500/20" : "border-line shadow-soft"
      }`}
    >
      {count > 0 && (
        <span className="pop-in absolute -top-2 -right-2 z-10 grid h-7 min-w-7 place-items-center rounded-full bg-lucky-600 px-1.5 text-xs font-bold text-white shadow-md">
          {count}
        </span>
      )}
      <div className="relative">
        <button onClick={() => onAdd("don-vi")} className="tap block w-full" aria-label={`Thêm ${p.name}`}>
          <ProductImage p={p} src={preview} className="aspect-square w-full rounded-xl ring-0" emojiClass="text-5xl" />
        </button>
        {(p.colorImages?.length ?? 0) > 1 && (
          <div className="absolute inset-x-0 bottom-0 rounded-b-xl bg-gradient-to-t from-black/50 to-transparent px-2 pt-5 pb-2">
            <ColorDots p={p} active={preview} onActive={(src) => setPreview(src)} size={15} />
          </div>
        )}
      </div>
      <button onClick={() => onAdd("don-vi")} className="tap flex flex-1 flex-col pt-2 text-left">
        <div className="line-clamp-2 text-[13.5px] leading-snug font-semibold">
          {p.code && <span className="mr-1.5 inline-block rounded-md bg-lucky-600 px-1.5 py-px align-[1px] text-[10px] font-bold text-white">{p.code}</span>}
          {p.name}
        </div>
        <div className="mt-auto pt-2">
          <div className="num text-[17px] font-extrabold text-lucky-700">{price ? vnd(price) : "—"}</div>
          <div className="num mt-0.5 flex justify-between text-[11px] text-muted">
            <span>Vốn {cost ? short(cost) : "—"}</span>
            {price > 0 && cost > 0 && <span className={lai >= 0 ? "text-emerald-700" : "text-lucky-600"}>{lai >= 0 ? "+" : ""}{short(lai)}</span>}
          </div>
        </div>
      </button>
      <div className="mt-2.5 flex gap-1.5">
        <button onClick={() => onAdd("don-vi")} className="tap flex-1 rounded-lg bg-lucky-50 py-1.5 text-xs font-bold text-lucky-700 hover:bg-lucky-100">
          + 1 {p.unit}
        </button>
        {p.unitsPerCarton > 1 && (
          <button onClick={() => onAdd("thung")} className="tap flex-1 rounded-lg bg-gold-100 py-1.5 text-xs font-bold text-gold-600 hover:bg-gold-200" title={`1 thùng = ${p.unitsPerCarton} ${p.unit}`}>
            + 1 thùng
          </button>
        )}
      </div>
    </div>
  );
}

function LineItem({ it, p, onChange, onRemove }: { it: OrderItem; p?: Product; onChange: (p: Partial<OrderItem>) => void; onRemove: () => void }) {
  const tt = itemTotals(it);
  const picked = splitColors(it.colorNote).map((c) => c.toLowerCase());
  const toggleColor = (color: string) => {
    const parts = splitColors(it.colorNote);
    const has = parts.some((x) => x.toLowerCase() === color.toLowerCase());
    onChange({ colorNote: (has ? parts.filter((x) => x.toLowerCase() !== color.toLowerCase()) : [...parts, color]).join(", ") });
  };
  const [custom, setCustom] = useState(false);
  const isPreset = [0, ...EXTRA_PRESETS].includes(it.extra);
  return (
    <li className="pop-in px-4 py-3.5">
      <div className="flex items-start gap-2.5">
        {p && <ProductImage p={p} className="h-11 w-11 rounded-lg" emojiClass="text-lg" />}
        <div className="min-w-0 flex-1">
          <div className="font-semibold leading-snug">{it.name}</div>
          <div className="num mt-0.5 text-xs text-muted">
            Vốn {vnd(it.unitCost)}/{it.unit}
            {it.qtyMode === "thung" && <> · 1 thùng = {it.unitsPerCarton} {it.unit}</>}
          </div>
        </div>
        <button onClick={onRemove} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-600" aria-label="Xoá món">
          <Trash2 size={16} />
        </button>
      </div>

      {/* qty + mode */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-xl ring-1 ring-line">
          <button className="p-2 text-muted hover:text-lucky-700" onClick={() => onChange({ qty: Math.max(1, it.qty - 1) })} aria-label="Giảm">
            <Minus size={15} />
          </button>
          <input
            className="num w-12 bg-transparent text-center font-bold outline-none"
            type="number"
            value={it.qty}
            onChange={(e) => onChange({ qty: Math.max(0, parseInt(e.target.value) || 0) })}
          />
          <button className="p-2 text-muted hover:text-lucky-700" onClick={() => onChange({ qty: it.qty + 1 })} aria-label="Tăng">
            <Plus size={15} />
          </button>
        </div>
        {it.unitsPerCarton > 1 ? (
          <div className="flex rounded-xl bg-cream p-0.5 text-xs ring-1 ring-line">
            {(["don-vi", "thung"] as const).map((m) => (
              <button
                key={m}
                onClick={() => onChange({ qtyMode: m })}
                className={`rounded-lg px-2.5 py-1.5 font-semibold ${it.qtyMode === m ? "bg-white text-lucky-700 shadow-sm" : "text-muted"}`}
              >
                {m === "thung" ? "thùng" : it.unit}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-sm text-muted">{it.unit}</span>
        )}
        {it.qtyMode === "thung" && <span className="num text-xs text-muted">= {tt.units} {it.unit}</span>}
        <div className="ml-auto w-[120px]">
          <MoneyInput value={it.basePrice} onChange={(n) => onChange({ basePrice: n })} />
        </div>
      </div>

      {/* extra */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-xs font-semibold text-ink/70">Cộng thêm/{it.unit}:</span>
        {[0, ...EXTRA_PRESETS].map((v) => (
          <button
            key={v}
            onClick={() => {
              setCustom(false);
              onChange({ extra: v });
            }}
            className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 transition ${
              it.extra === v && !custom ? "bg-gold-300 text-lucky-900 ring-gold-400" : "bg-white text-muted ring-line hover:ring-gold-300"
            }`}
          >
            {v ? "+" + short(v) : "0"}
          </button>
        ))}
        {custom || !isPreset ? (
          <MoneyInput className="w-[96px]" value={it.extra} onChange={(n) => onChange({ extra: n })} autoFocus={custom} />
        ) : (
          <button onClick={() => setCustom(true)} className="rounded-full px-2.5 py-1 text-xs font-bold text-lucky-700 ring-1 ring-dashed ring-lucky-200 hover:bg-lucky-50">
            Khác…
          </button>
        )}
      </div>

      {p?.colorImages && p.colorImages.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {p.colorImages.map((c) => {
            const on = picked.includes(c.color.toLowerCase());
            return (
              <button
                key={c.color}
                type="button"
                onClick={() => toggleColor(c.color)}
                title={on ? `Bỏ màu ${c.color}` : `Chọn màu ${c.color}`}
                className={`flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-0.5 text-xs font-semibold ring-1 transition ${
                  on ? "bg-lucky-600 text-white ring-lucky-600" : "bg-white text-ink/80 ring-line hover:ring-lucky-200"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt={c.color} className="h-6 w-6 rounded-full object-cover" style={{ outline: `2px solid ${swatch(c.color)}` }} />
                {c.color}
              </button>
            );
          })}
        </div>
      )}
      <input
        className="mt-2.5 w-full rounded-lg border border-dashed border-line bg-transparent px-2.5 py-1.5 text-xs outline-none placeholder:text-muted/70 focus:border-lucky-200"
        placeholder="Ghi chú màu / mẫu (VD: 10 đỏ, 5 vàng)"
        value={it.colorNote}
        onChange={(e) => onChange({ colorNote: e.target.value })}
      />

      {/* line totals */}
      <div className="num mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-cream/80 px-3 py-2 text-xs">
        <div>
          <div className="text-muted">Giá chốt</div>
          <div className="font-bold text-ink">
            {vnd(itemPrice(it))}
            {it.extra !== 0 && <span className="ml-1 font-semibold text-gold-600">({it.extra > 0 ? "+" : ""}{short(it.extra)})</span>}
          </div>
        </div>
        <div>
          <div className="text-muted">Thành tiền</div>
          <div className="font-bold text-lucky-700">{vnd(tt.revenue)}</div>
        </div>
        <div className="text-right">
          <div className="text-muted">Lãi món</div>
          <ProfitText value={tt.profit} />
        </div>
      </div>
    </li>
  );
}

function Summary({ t, draft }: { t: ReturnType<typeof orderTotals>; draft: { shipCharge: number; discount: number; extraCost: number; depositPercent: number; depositPaid: number } }) {
  const pos = t.profit >= 0;
  const marginW = Math.max(0, Math.min(100, Math.abs(t.margin) * 2.5));
  return (
    <div className="overflow-hidden rounded-[1.25rem] shadow-lift">
      <div className="cloud-pattern space-y-2 p-5 text-white">
        <Row label="Tiền hàng (giá gốc)" value={vnd(t.baseGoods)} />
        {t.extraTotal !== 0 && <Row label="Cộng thêm" value={(t.extraTotal > 0 ? "+" : "") + vnd(t.extraTotal)} accent />}
        {draft.shipCharge > 0 && <Row label="Ship thu khách" value={"+" + vnd(draft.shipCharge)} />}
        {draft.discount > 0 && <Row label="Giảm giá" value={"−" + vnd(draft.discount)} />}
        <div className="my-2 border-t border-dashed border-white/25" />
        <div className="flex items-end justify-between">
          <span className="text-sm text-white/80">Khách trả</span>
          <span className="num font-display text-3xl font-extrabold gold-text">{vnd(t.total)}</span>
        </div>
        {draft.depositPercent > 0 && (
          <div className="num flex justify-between text-xs text-white/70">
            <span>
              Cọc {draft.depositPercent}% gợi ý: <b className="text-white">{vnd(t.depositSuggest)}</b>
            </span>
            {draft.depositPaid > 0 && (
              <span>
                Còn thu: <b className="text-gold-200">{vnd(t.remaining)}</b>
              </span>
            )}
          </div>
        )}
      </div>
      <div className={`p-5 ${pos ? "bg-emerald-50" : "bg-lucky-50"}`}>
        <div className="num space-y-1.5 text-sm">
          <div className="flex justify-between text-ink/70">
            <span>Vốn hàng</span>
            <span>{vnd(t.cost)}</span>
          </div>
          {draft.extraCost > 0 && (
            <div className="flex justify-between text-ink/70">
              <span>Chi phí phát sinh</span>
              <span>{vnd(draft.extraCost)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-ink/80">
            <span>Tổng chi phí</span>
            <span>{vnd(t.totalCost)}</span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`grid h-10 w-10 place-items-center rounded-full ${pos ? "bg-emerald-600" : "bg-lucky-600"} text-white`}>
              {pos ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
            </div>
            <div>
              <div className={`text-xs font-bold tracking-wider uppercase ${pos ? "text-emerald-700" : "text-lucky-700"}`}>{pos ? "Lời" : "Lỗ"}</div>
              <div className="text-xs text-muted">Biên lãi {t.margin.toFixed(1)}%</div>
            </div>
          </div>
          <ProfitText value={t.profit} className="font-display text-3xl" />
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
          <div className={`h-full rounded-full transition-all ${pos ? "bg-emerald-500" : "bg-lucky-500"}`} style={{ width: `${marginW}%` }} />
        </div>
        {t.extraTotal > 0 && (
          <div className="mt-2 text-xs text-ink/60">
            💡 Trong đó tiền cộng thêm mang về <b className="text-gold-600">{vnd(t.extraTotal)}</b>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="num flex justify-between text-sm">
      <span className="text-white/75">{label}</span>
      <span className={accent ? "font-semibold text-gold-200" : "font-semibold"}>{value}</span>
    </div>
  );
}

function IconInput({ icon, value, onChange, placeholder, className = "" }: { icon: React.ReactNode; value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <span className="absolute top-1/2 left-3 -translate-y-1/2 text-muted">{icon}</span>
      <input className="input pl-9" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
