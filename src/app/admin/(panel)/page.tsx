"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, Boxes, HandCoins, PiggyBank, ReceiptText, ShoppingBasket, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { ORDER_STATUS } from "@/lib/constants";
import type { OrderStatus } from "@/lib/types";
import { itemTotals, orderTotals, short, unitCost, vnd } from "@/lib/calc";
import { Badge, Button, ProfitText } from "@/components/ui";

export default function Dashboard() {
  const { orders, products } = useStore();

  const data = useMemo(() => {
    const active = orders.filter((o) => o.status !== "huy");
    let revenue = 0,
      profit = 0,
      debt = 0,
      extra = 0;
    const byProduct = new Map<string, { name: string; revenue: number; cost: number; profit: number; units: number; unit: string }>();
    for (const o of active) {
      const t = orderTotals(o);
      revenue += t.total;
      profit += t.profit;
      extra += t.extraTotal;
      debt += Math.max(0, t.remaining);
      for (const it of o.items) {
        const tt = itemTotals(it);
        const cur = byProduct.get(it.productId) ?? { name: it.name, revenue: 0, cost: 0, profit: 0, units: 0, unit: it.unit };
        cur.revenue += tt.revenue;
        cur.cost += tt.cost;
        cur.profit += tt.profit;
        cur.units += tt.units;
        byProduct.set(it.productId, cur);
      }
    }
    const top = [...byProduct.values()].sort((a, b) => b.profit - a.profit).slice(0, 8);
    const stockValue = products.reduce((s, p) => s + p.stock * unitCost(p), 0);
    const statusCount = (Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => ({ k, n: orders.filter((o) => o.status === k).length }));
    const warnings = products.filter((p) => (p.wholesalePrice > 0 && unitCost(p) > p.wholesalePrice) || (!p.wholesalePrice && p.status !== "chua-nhap"));
    return { revenue, profit, debt, extra, top, stockValue, statusCount, active: active.length, warnings };
  }, [orders, products]);

  const recent = [...orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const maxProfit = Math.max(1, ...data.top.map((x) => Math.abs(x.profit)));
  const margin = data.revenue ? (data.profit / data.revenue) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="cloud-pattern relative overflow-hidden rounded-[1.75rem] p-6 text-white shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -top-6 right-6 hidden sm:block text-[120px] leading-none opacity-90 select-none sm:right-14 sm:text-[150px]">🏮</div>
        <div className="pointer-events-none absolute right-40 bottom-[-20px] hidden text-[90px] opacity-80 select-none md:block">🌸</div>
        <div className="relative max-w-xl">
          <div className="text-sm font-semibold tracking-[0.2em] text-gold-200/90 uppercase">Kho sỉ giỏ quà Đà Nẵng</div>
          <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold sm:text-4xl">
            <span className="gold-text">Vạn sự như ý</span>, đơn về như nước 🧧
          </h1>
          <p className="mt-3 text-white/80">
            Đang có <b className="text-gold-200">{data.active}</b> đơn hoạt động với tổng lãi dự kiến{" "}
            <b className="text-gold-200">{vnd(data.profit)}</b>.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/admin/tao-don">
              <Button variant="gold" size="lg">
                <ShoppingBasket size={19} /> Tạo đơn ngay
              </Button>
            </Link>
            <Link href="/admin/san-pham">
              <Button variant="ghost" size="lg" className="text-white ring-1 ring-white/30 hover:bg-white/10">
                Quản lý sản phẩm
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi icon={<Banknote />} label="Doanh thu" value={vnd(data.revenue)} sub={`${data.active} đơn (trừ đơn huỷ)`} />
        <Kpi icon={<PiggyBank />} label="Lợi nhuận" value={<ProfitText value={data.profit} />} sub={`Biên lãi ${margin.toFixed(1)}% · cộng thêm ${short(data.extra)}`} highlight />
        <Kpi icon={<HandCoins />} label="Còn phải thu" value={<span className="text-amber-700">{vnd(data.debt)}</span>} sub="Tổng đơn − tiền cọc" />
        <Kpi icon={<Boxes />} label="Giá trị tồn kho" value={vnd(data.stockValue)} sub={`${products.length} mặt hàng`} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        {/* Top products */}
        <div className="card p-5 sm:p-6">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-lucky-800">Món mang lãi nhiều nhất</h2>
            <span className="text-xs text-muted">Lãi (đ) · rê chuột xem chi tiết</span>
          </div>
          <p className="mb-5 text-sm text-muted">Tính trên các đơn chưa huỷ</p>
          {data.top.length === 0 ? (
            <div className="py-10 text-center text-muted">Chưa có dữ liệu đơn hàng</div>
          ) : (
            <ul className="space-y-3.5">
              {data.top.map((x) => (
                <TopRow key={x.name} x={x} max={maxProfit} />
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          {/* Status */}
          <div className="card p-5 sm:p-6">
            <h2 className="mb-4 font-display text-xl font-bold text-lucky-800">Trạng thái đơn</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
              {data.statusCount.map(({ k, n }) => (
                <Link key={k} href="/admin/don-hang" className="rounded-xl bg-cream/70 px-3.5 py-3 ring-1 ring-line transition hover:ring-lucky-200">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <span className={`h-2 w-2 rounded-full ${ORDER_STATUS[k].dot}`} />
                    {ORDER_STATUS[k].label}
                  </div>
                  <div className="num mt-1 text-2xl font-extrabold">{n}</div>
                </Link>
              ))}
            </div>
          </div>

          {/* Warnings */}
          {data.warnings.length > 0 && (
            <div className="card border-amber-200 bg-amber-50/60 p-5">
              <div className="mb-2 flex items-center gap-2 font-bold text-amber-800">
                <AlertTriangle size={18} /> Cần kiểm tra giá ({data.warnings.length})
              </div>
              <ul className="space-y-1 text-sm">
                {data.warnings.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span className="truncate">{p.name}</span>
                    <span className="shrink-0 text-xs text-amber-700">{p.wholesalePrice ? "Giá sỉ thấp hơn vốn" : "Chưa đặt giá bán"}</span>
                  </li>
                ))}
              </ul>
              <Link href="/admin/san-pham" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-amber-800 hover:underline">
                Sửa giá <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Recent orders */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-lucky-800">Đơn gần đây</h2>
          <Link href="/admin/don-hang" className="inline-flex items-center gap-1 text-sm font-semibold text-lucky-700 hover:underline">
            Xem tất cả <ArrowRight size={15} />
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="py-8 text-center text-muted">Chưa có đơn</div>
        ) : (
          <div className="divide-y divide-line">
            {recent.map((o) => {
              const t = orderTotals(o);
              return (
                <div key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-lucky-50 text-lucky-600">
                    <ReceiptText size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      {o.customerName} <span className="text-xs font-normal text-muted">· {o.code}</span>
                    </div>
                    <div className="text-xs text-muted">{o.items.length} món · {new Date(o.createdAt).toLocaleDateString("vi-VN")}</div>
                  </div>
                  <Badge tone={ORDER_STATUS[o.status].tone} dot={ORDER_STATUS[o.status].dot}>
                    {ORDER_STATUS[o.status].label}
                  </Badge>
                  <div className="num w-32 text-right">
                    <div className="font-bold">{vnd(t.total)}</div>
                    <ProfitText value={t.profit} className="text-xs" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({ icon, label, value, sub, highlight }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub: string; highlight?: boolean }) {
  return (
    <div className={`card relative overflow-hidden p-4 sm:p-5 ${highlight ? "ring-2 ring-gold-300" : ""}`}>
      <div className="flex items-center gap-2 text-sm font-semibold text-muted">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-lucky-50 text-lucky-600 [&>svg]:h-[18px] [&>svg]:w-[18px]">{icon}</span>
        {label}
      </div>
      <div className="num mt-3 text-xl font-extrabold sm:text-2xl">{value}</div>
      <div className="mt-1 text-xs text-muted">{sub}</div>
    </div>
  );
}

function TopRow({ x, max }: { x: { name: string; revenue: number; cost: number; profit: number; units: number; unit: string }; max: number }) {
  const [hover, setHover] = useState(false);
  const w = (Math.abs(x.profit) / max) * 100;
  const pos = x.profit >= 0;
  return (
    <li className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="mb-1 flex justify-between gap-3 text-sm">
        <span className="truncate font-medium">{x.name}</span>
        <span className="num shrink-0 font-semibold text-ink">{pos ? "+" : "−"}{vnd(Math.abs(x.profit))}</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-cream">
        <div className={`h-full rounded-r-[4px] rounded-l-sm transition-all ${pos ? "bg-emerald-600" : "bg-lucky-500"}`} style={{ width: `${Math.max(w, 1.5)}%` }} />
      </div>
      {hover && (
        <div className="num pointer-events-none absolute top-full right-0 z-10 mt-1.5 w-56 rounded-xl bg-ink p-3 text-xs text-white shadow-lift">
          <div className="mb-1.5 font-semibold">{x.name}</div>
          <div className="flex justify-between text-white/70"><span>Số lượng</span><span className="text-white">{x.units} {x.unit}</span></div>
          <div className="flex justify-between text-white/70"><span>Doanh thu</span><span className="text-white">{vnd(x.revenue)}</span></div>
          <div className="flex justify-between text-white/70"><span>Vốn</span><span className="text-white">{vnd(x.cost)}</span></div>
          <div className="flex justify-between text-white/70"><span>Lãi</span><span className="font-bold text-gold-200">{vnd(x.profit)}</span></div>
        </div>
      )}
    </li>
  );
}
