"use client";
import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, MapPin, PackageSearch, Search } from "lucide-react";
import { vnd } from "@/lib/calc";
import { useCart, useCartReady } from "@/lib/cart";
import { SHOP, telHref, zaloHref } from "@/lib/shop";

export type Tracked = {
  code: string;
  status: string;
  statusLabel: string;
  createdAt: number;
  deliveryDate?: string;
  customerName: string;
  address: string;
  items: { name: string; color: string; qtyText: string; total: number }[];
  shipCharge: number;
  discount: number;
  total: number;
  depositPaid: number;
};

export const FLOW = [
  { key: "moi", label: "Chờ xác nhận" },
  { key: "doi-don", label: "Đã xác nhận" },
  { key: "da-soan", label: "Đang soạn quà" },
  { key: "da-di-don", label: "Đang giao" },
  { key: "da-giao", label: "Đã giao" },
];

export function TrackOrder({ initialCode }: { initialCode: string }) {
  const ready = useCartReady();
  const placed = useCart((s) => s.placed);
  const savedPhone = useCart((s) => s.customer.phone);
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [order, setOrder] = useState<Tracked | null>(null);

  const lookup = async (c = code, ph = phone) => {
    if (!c.trim() || !ph.trim()) return;
    setBusy(true);
    setErr("");
    setOrder(null);
    try {
      const r = await fetch(`/api/orders/track?code=${encodeURIComponent(c.trim())}&phone=${encodeURIComponent(ph.trim())}`).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      setOrder(r.order);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tra cứu được");
    } finally {
      setBusy(false);
    }
  };

  // Tự điền SĐT đã đặt trên máy này và tra luôn nếu có mã đơn trên link
  useEffect(() => {
    if (!ready) return;
    const known = placed.find((p) => p.code === initialCode);
    const ph = known?.phone || savedPhone;
    if (ph && !phone) {
      setPhone(ph);
      if (initialCode) void lookup(initialCode, ph);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);


  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-6">
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lucky-50 text-lucky-600">
          <PackageSearch size={28} />
        </div>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-lucky-800">Tra cứu đơn hàng</h1>
        <p className="mt-1 text-sm text-muted">Nhập mã đơn (VD: W270115-AB12) và số điện thoại đã dùng khi đặt.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup();
        }}
        className="card mt-6 grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto]"
      >
        <input className="input uppercase" placeholder="Mã đơn" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Mã đơn" />
        <input className="input" type="tel" inputMode="tel" placeholder="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Số điện thoại" />
        <button
          disabled={busy || !code.trim() || !phone.trim()}
          className="tap flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 px-5 font-semibold text-white disabled:opacity-50"
        >
          {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Search size={17} />} Tra cứu
        </button>
      </form>

      {ready && placed.length > 0 && !order && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Đơn đã đặt trên máy này:</span>
          {placed.map((p) => (
            <button
              key={p.code}
              onClick={() => {
                setCode(p.code);
                setPhone(p.phone);
                void lookup(p.code, p.phone);
              }}
              className="rounded-full bg-white px-3 py-1 font-mono text-xs font-semibold text-lucky-700 ring-1 ring-line hover:ring-lucky-200"
            >
              {p.code}
            </button>
          ))}
        </div>
      )}

      {err && <p className="mt-4 rounded-xl bg-lucky-50 px-4 py-3 text-sm font-semibold text-lucky-700">⚠ {err}</p>}

      {order && <OrderCard order={order} className="mt-6" />}

      {(SHOP.phone || SHOP.zalo) && (
        <p className="mt-8 text-center text-sm text-muted">
          Cần hỗ trợ?{" "}
          {SHOP.phone && (
            <a href={telHref(SHOP.phone)} className="font-semibold text-lucky-700">
              Gọi {SHOP.phone}
            </a>
          )}
          {SHOP.phone && SHOP.zalo && " hoặc "}
          {SHOP.zalo && (
            <a href={zaloHref(SHOP.zalo)} target="_blank" rel="noreferrer" className="font-semibold text-lucky-700">
              nhắn Zalo
            </a>
          )}
        </p>
      )}
    </div>
  );
}

export function OrderCard({ order, className = "" }: { order: Tracked; className?: string }) {
  const step = FLOW.findIndex((f) => f.key === order.status);
  const cancelled = order.status === "huy";
  return (
    <div className={`card pop-in overflow-hidden ${className}`}>
          <div className="cloud-pattern px-6 py-5 text-white">
            <div className="text-xs tracking-wide text-white/70 uppercase">Mã đơn</div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-2xl font-bold text-gold-100">{order.code}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${order.status === "moi" ? "bg-gold-300 text-lucky-900" : order.status === "huy" ? "bg-white/20 text-white" : "bg-emerald-400 text-emerald-950"}`}>
                {order.status === "moi" ? "⏳ " : order.status === "huy" ? "" : "✓ "}
                {order.statusLabel}
              </span>
            </div>
            <div className="mt-1 text-sm text-white/80">Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}</div>
          </div>

          <div className="p-6">
            {cancelled ? (
              <div className="rounded-xl bg-stone-100 px-4 py-3 text-center font-semibold text-stone-600">Đơn hàng đã huỷ</div>
            ) : (
              <ol className="grid grid-cols-5 gap-1">
                {FLOW.map((f, i) => {
                  const on = i <= step;
                  return (
                    <li key={f.key} className="relative text-center">
                      {i > 0 && <span className={`absolute top-4 right-1/2 h-1 w-full -translate-y-1/2 ${i <= step ? "bg-lucky-500" : "bg-line"}`} />}
                      <span
                        className={`relative z-10 mx-auto grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${on ? "bg-lucky-600 text-white" : "bg-white text-muted ring-2 ring-line"} ${i === step ? "ring-4 ring-lucky-100" : ""}`}
                      >
                        {i + 1}
                      </span>
                      <span className={`mt-1.5 block text-[11px] leading-tight sm:text-xs ${on ? "font-semibold text-ink" : "text-muted"}`}>{f.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2 text-ink/80">
                <MapPin size={16} className="mt-0.5 shrink-0 text-lucky-500" /> {order.customerName} — {order.address}
              </div>
              {order.deliveryDate && (
                <div className="flex items-center gap-2 text-ink/80">
                  <CalendarDays size={16} className="text-lucky-500" /> Cần giao: {new Date(order.deliveryDate).toLocaleDateString("vi-VN")}
                </div>
              )}
            </div>

            <ul className="mt-5 divide-y divide-line rounded-2xl ring-1 ring-line">
              {order.items.map((it, i) => (
                <li key={i} className="flex gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{it.name}</div>
                    <div className="text-xs text-muted">
                      {it.qtyText}
                      {it.color && ` · màu ${it.color}`}
                    </div>
                  </div>
                  <div className="num font-semibold">{vnd(it.total)}</div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-1 text-sm">
              {order.shipCharge > 0 && <Row k="Phí ship" v={vnd(order.shipCharge)} />}
              {order.discount > 0 && <Row k="Giảm giá" v={"-" + vnd(order.discount)} />}
              <Row k="Tổng cộng" v={vnd(order.total)} strong />
              {order.depositPaid > 0 && <Row k="Đã cọc" v={vnd(order.depositPaid)} />}
              {order.depositPaid > 0 && <Row k="Còn lại" v={vnd(Math.max(0, order.total - order.depositPaid))} strong />}
            </div>
          </div>
        </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "text-base font-bold" : "text-ink/80"}`}>
      <span>{k}</span>
      <span className={`num ${strong ? "text-lucky-700" : ""}`}>{v}</span>
    </div>
  );
}
