"use client";
import { useEffect, useMemo, useState } from "react";
import { syncNow, useSync } from "@/lib/sync";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CopyPlus, Eye, Pencil, Plus, Search, Trash2, Copy, CheckCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { ORDER_STATUS } from "@/lib/constants";
import { itemPrice, itemTotals, orderTotals, short, stripVN, vnd } from "@/lib/calc";
import { Badge, Button, Confirm, Modal, PageHeader, ProfitText, toast } from "@/components/ui";

const fmtDate = (t: number) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "2-digit" });

export default function OrdersPage() {
  const router = useRouter();
  const { orders, updateOrder, deleteOrder, loadOrderToDraft, duplicateOrder } = useStore();
  const [q, setQ] = useState("");
  const [st, setSt] = useState<OrderStatus | "all">("all");
  const [view, setView] = useState<Order | null>(null);
  const [del, setDel] = useState<Order | null>(null);
  const syncState = useSync((x) => x.status);
  const syncError = useSync((x) => x.error);
  // Mở trang đơn hàng là lấy đơn mới nhất từ máy chủ ngay
  useEffect(() => {
    syncNow().catch(() => {});
  }, []);

  const rows = useMemo(() => {
    const k = stripVN(q);
    return orders
      .filter((o) => (st === "all" || o.status === st) && (!k || stripVN(`${o.code} ${o.customerName} ${o.phone} ${o.items.map((i) => i.name).join(" ")}`).includes(k)))
      .sort((a, b) => Number(b.status === "moi") - Number(a.status === "moi") || b.createdAt - a.createdAt)
      .map((o) => ({ o, t: orderTotals(o) }));
  }, [orders, q, st]);

  const sum = rows.filter((r) => r.o.status !== "huy").reduce(
    (a, { o, t }) => ({ total: a.total + t.total, profit: a.profit + t.profit, debt: a.debt + Math.max(0, t.total - (o.depositPaid || 0)) }),
    { total: 0, profit: 0, debt: 0 }
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);

  const edit = (o: Order) => {
    loadOrderToDraft(o.id);
    router.push("/admin/tao-don");
  };
  const dup = (o: Order) => {
    duplicateOrder(o.id);
    toast(`Đã nhân bản đơn ${o.code} sang trang tạo đơn`);
    router.push("/admin/tao-don");
  };

  return (
    <div>
      <PageHeader
        title="Đơn hàng"
        subtitle={`${orders.length} đơn · theo dõi trạng thái, cọc và lời lỗ từng đơn`}
        actions={
          <Link href="/admin/tao-don">
            <Button>
              <Plus size={18} /> Tạo đơn mới
            </Button>
          </Link>
        }
      />

      {syncState === "error" && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-lucky-50 px-4 py-3 text-sm text-lucky-800 ring-1 ring-lucky-200">
          <span className="flex-1">⚠ Chưa lấy được đơn mới từ máy chủ: {syncError}</span>
          <Button size="sm" onClick={() => syncNow().catch(() => {})}>
            Thử lại
          </Button>
        </div>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MiniStat label="Doanh thu (lọc hiện tại)" value={vnd(sum.total)} />
        <MiniStat label="Lãi dự kiến" value={<ProfitText value={sum.profit} />} />
        <MiniStat label="Còn phải thu" value={<span className="text-amber-700">{vnd(sum.debt)}</span>} />
      </div>

      <div className="card mb-5 space-y-3 p-3">
        <div className="relative">
          <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Tìm mã đơn, tên khách, SĐT, tên món..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="scroll-thin flex gap-2 overflow-x-auto">
          <Tab active={st === "all"} onClick={() => setSt("all")} label="Tất cả" count={counts.all} />
          {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => (
            <Tab key={k} active={st === k} onClick={() => setSt(k)} label={ORDER_STATUS[k].label} count={counts[k] ?? 0} dot={ORDER_STATUS[k].dot} />
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card grid place-items-center gap-3 py-16 text-center">
          <div className="text-5xl">🧾</div>
          <div className="font-semibold">Chưa có đơn nào</div>
          <Link href="/admin/tao-don">
            <Button variant="soft">
              <Plus size={16} /> Tạo đơn đầu tiên
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ o, t }) => (
            <div key={o.id} className={`card group p-4 transition hover:shadow-lift ${o.status === "huy" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <button onClick={() => setView(o)} className="flex min-w-[220px] flex-1 items-center gap-3 text-left">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lucky-500 to-lucky-700 text-lg font-bold text-gold-200 shadow-md">
                    {(o.customerName || "K").trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-bold">{o.customerName}</span>
                      <span className="rounded-md bg-cream px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-muted ring-1 ring-line">{o.code}</span>
                      {o.source === "web" && <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 ring-1 ring-sky-200">🌐 Web</span>}
                    </div>
                    {(o.phone || o.deliveryDate) && (
                      <div className="text-xs text-ink/70">
                        {o.phone}
                        {o.deliveryDate && <span className="ml-2 font-semibold text-amber-700">📅 Giao {new Date(o.deliveryDate).toLocaleDateString("vi-VN")}</span>}
                      </div>
                    )}
                    <div className="truncate text-xs text-muted">
                      {fmtDate(o.createdAt)} · {o.items.length} món · {o.items.slice(0, 3).map((i) => i.name).join(", ")}
                      {o.items.length > 3 && "…"}
                    </div>
                  </div>
                </button>

                <div className="num grid grid-cols-3 gap-5 text-right text-sm">
                  <div>
                    <div className="text-[11px] text-muted">Tổng đơn</div>
                    <div className="font-bold text-lucky-700">{vnd(t.total)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">Lãi</div>
                    <ProfitText value={t.profit} />
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">Đã cọc / còn</div>
                    <div className="font-semibold">
                      {short(o.depositPaid)} / <span className="text-amber-700">{short(Math.max(0, t.remaining))}</span>
                    </div>
                  </div>
                </div>

                <select
                  value={o.status}
                  onChange={(e) => {
                    updateOrder(o.id, { status: e.target.value as OrderStatus });
                    toast(`${o.code}: ${ORDER_STATUS[e.target.value as OrderStatus].label}`);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset outline-none ${ORDER_STATUS[o.status].tone}`}
                >
                  {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {ORDER_STATUS[k].label}
                    </option>
                  ))}
                </select>

                {o.status === "moi" && (
                  <Button
                    size="sm"
                    onClick={() => {
                      updateOrder(o.id, { status: "doi-don" });
                      toast(`Đã xác nhận đơn ${o.code}`);
                    }}
                  >
                    <CheckCheck size={15} /> Xác nhận
                  </Button>
                )}

                <div className="flex gap-1">
                  <Icon title="Xem chi tiết" onClick={() => setView(o)}>
                    <Eye size={17} />
                  </Icon>
                  <Icon title="Sửa đơn" onClick={() => edit(o)}>
                    <Pencil size={17} />
                  </Icon>
                  <Icon title="Nhân bản đơn" onClick={() => dup(o)}>
                    <CopyPlus size={17} />
                  </Icon>
                  <Icon title="Xoá" onClick={() => setDel(o)} className="hover:bg-lucky-50 hover:text-lucky-600">
                    <Trash2 size={17} />
                  </Icon>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <OrderDetail order={view} onClose={() => setView(null)} onEdit={(o) => edit(o)} />
      <Confirm
        open={!!del}
        title="Xoá đơn hàng?"
        message={
          <>
            Xoá đơn <b>{del?.code}</b> của <b>{del?.customerName}</b>? Không thể hoàn tác.
          </>
        }
        onCancel={() => setDel(null)}
        onConfirm={() => {
          if (del) deleteOrder(del.id);
          setDel(null);
          toast("Đã xoá đơn");
        }}
      />
    </div>
  );
}

function OrderDetail({ order, onClose, onEdit }: { order: Order | null; onClose: () => void; onEdit: (o: Order) => void }) {
  if (!order) return null;
  const t = orderTotals(order);
  const copy = async () => {
    const txt = [
      `🧧 ĐƠN ${order.code} – KHO SỈ GIỎ QUÀ QH`,
      `Khách: ${order.customerName}${order.phone ? " – " + order.phone : ""}`,
      order.address && `Địa chỉ: ${order.address}`,
      "",
      ...order.items.map((it, i) => {
        const tt = itemTotals(it);
        return `${i + 1}. ${it.name} – ${tt.units} ${it.unit} × ${vnd(itemPrice(it))} = ${vnd(tt.revenue)}${it.colorNote ? ` (${it.colorNote})` : ""}`;
      }),
      "",
      order.shipCharge ? `Ship: ${vnd(order.shipCharge)}` : "",
      order.discount ? `Giảm: -${vnd(order.discount)}` : "",
      `👉 TỔNG: ${vnd(t.total)}`,
      order.depositPaid ? `Đã cọc: ${vnd(order.depositPaid)} · Còn lại: ${vnd(t.remaining)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    await navigator.clipboard.writeText(txt);
    toast("Đã copy nội dung đơn");
  };
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={
        <span className="flex items-center gap-3">
          Đơn {order.code}
          <Badge tone={ORDER_STATUS[order.status].tone} dot={ORDER_STATUS[order.status].dot}>
            {ORDER_STATUS[order.status].label}
          </Badge>
        </span>
      }
      footer={
        <>
          <Button variant="outline" onClick={copy}>
            <Copy size={16} /> Copy gửi khách
          </Button>
          <Button
            onClick={() => {
              onClose();
              onEdit(order);
            }}
          >
            <Pencil size={16} /> Sửa đơn
          </Button>
        </>
      }
    >
      <div className="mb-4 grid gap-1 text-sm">
        <div>
          <b>{order.customerName}</b> {order.phone && <>· {order.phone}</>}
        </div>
        {order.address && <div className="text-muted">📍 {order.address}</div>}
        {order.deliveryDate && <div className="font-semibold text-amber-700">📅 Cần giao: {new Date(order.deliveryDate).toLocaleDateString("vi-VN")}</div>}
        {order.source === "web" && <div className="text-sky-700">🌐 Khách tự đặt trên web</div>}
        <div className="text-muted">
          Tạo lúc {new Date(order.createdAt).toLocaleString("vi-VN")} · Giá {order.tier === "si" ? "sỉ" : "lẻ"}
        </div>
        {order.note && <div className="mt-1 rounded-lg bg-gold-100/60 px-3 py-2 text-ink/80">📝 {order.note}</div>}
      </div>
      <div className="scroll-thin overflow-x-auto rounded-xl ring-1 ring-line">
        <table className="num w-full min-w-[620px] text-sm">
          <thead className="bg-cream text-left text-xs text-muted uppercase">
            <tr>
              <th className="px-3 py-2">Món</th>
              <th className="px-3 py-2 text-right">SL</th>
              <th className="px-3 py-2 text-right">Giá gốc</th>
              <th className="px-3 py-2 text-right">+Thêm</th>
              <th className="px-3 py-2 text-right">Thành tiền</th>
              <th className="px-3 py-2 text-right">Vốn</th>
              <th className="px-3 py-2 text-right">Lãi</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((it, i) => {
              const tt = itemTotals(it);
              return (
                <tr key={i} className="border-t border-line">
                  <td className="px-3 py-2">
                    <div className="font-medium">{it.name}</div>
                    {it.colorNote && <div className="text-xs text-muted">🎨 {it.colorNote}</div>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {it.qtyMode === "thung" ? `${it.qty} thùng` : `${it.qty} ${it.unit}`}
                    {it.qtyMode === "thung" && <div className="text-xs text-muted">{tt.units} {it.unit}</div>}
                  </td>
                  <td className="px-3 py-2 text-right">{vnd(it.basePrice)}</td>
                  <td className="px-3 py-2 text-right text-gold-600">{it.extra ? "+" + short(it.extra) : "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold">{vnd(tt.revenue)}</td>
                  <td className="px-3 py-2 text-right text-muted">{vnd(tt.cost)}</td>
                  <td className="px-3 py-2 text-right">
                    <ProfitText value={tt.profit} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="num mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 rounded-xl bg-cream p-4 text-sm">
          <Line l="Tiền hàng" v={vnd(t.goods)} />
          {order.shipCharge > 0 && <Line l="Ship thu khách" v={"+" + vnd(order.shipCharge)} />}
          {order.discount > 0 && <Line l="Giảm giá" v={"−" + vnd(order.discount)} />}
          <Line l="Khách trả" v={<b className="text-lg text-lucky-700">{vnd(t.total)}</b>} />
          <Line l="Đã cọc" v={vnd(order.depositPaid)} />
          <Line l="Còn phải thu" v={<b className="text-amber-700">{vnd(t.remaining)}</b>} />
        </div>
        <div className={`space-y-1.5 rounded-xl p-4 text-sm ${t.profit >= 0 ? "bg-emerald-50" : "bg-lucky-50"}`}>
          <Line l="Vốn hàng" v={vnd(t.cost)} />
          <Line l="Chi phí phát sinh" v={vnd(order.extraCost)} />
          <Line l="Tiền cộng thêm" v={<span className="text-gold-600">{vnd(t.extraTotal)}</span>} />
          <Line l={t.profit >= 0 ? "LỜI" : "LỖ"} v={<ProfitText value={t.profit} className="text-lg" />} />
          <Line l="Biên lãi" v={t.margin.toFixed(1) + "%"} />
        </div>
      </div>
    </Modal>
  );
}

const Line = ({ l, v }: { l: string; v: React.ReactNode }) => (
  <div className="flex items-center justify-between">
    <span className="text-ink/70">{l}</span>
    <span>{v}</span>
  </div>
);

function MiniStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card px-5 py-4">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="num mt-1 text-xl font-extrabold">{value}</div>
    </div>
  );
}

function Tab({ active, onClick, label, count, dot }: { active: boolean; onClick: () => void; label: string; count: number; dot?: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition ${
        active ? "bg-lucky-600 text-white ring-lucky-600" : "bg-white ring-line hover:ring-lucky-200"
      }`}
    >
      {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
      {label}
      <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-cream text-muted"}`}>{count}</span>
    </button>
  );
}

function Icon({ className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`rounded-lg p-2 text-muted transition hover:bg-cream hover:text-ink ${className}`} {...rest} />;
}
