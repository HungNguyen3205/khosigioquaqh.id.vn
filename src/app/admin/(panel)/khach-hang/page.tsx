"use client";
import { useMemo, useState } from "react";
import { ChevronDown, Download, Phone, Search, Users, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { ORDER_STATUS } from "@/lib/constants";
import { orderTotals, stripVN, vnd } from "@/lib/calc";
import { Badge, Button, PageHeader, ProfitText, toast } from "@/components/ui";

interface Customer {
  key: string;
  name: string;
  phone: string;
  address: string;
  orders: Order[];
  spent: number;
  profit: number;
  debt: number;
  last: number;
  web: boolean;
}

const digits = (s: string) => s.replace(/\D/g, "");

export default function CustomersPage() {
  const orders = useStore((s) => s.orders);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"last" | "spent" | "count">("last");
  const [open, setOpen] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<string, Customer>();
    for (const o of [...orders].sort((a, b) => b.createdAt - a.createdAt)) {
      const ph = digits(o.phone || "").slice(-9);
      const key = ph.length >= 9 ? "p" + ph : "n" + stripVN(o.customerName || "khach");
      let c = map.get(key);
      if (!c) {
        c = { key, name: o.customerName, phone: o.phone, address: o.address, orders: [], spent: 0, profit: 0, debt: 0, last: o.createdAt, web: false };
        map.set(key, c);
      }
      c.orders.push(o);
      if (!c.address && o.address) c.address = o.address;
      if (o.source === "web") c.web = true;
      if (o.status !== "huy") {
        const t = orderTotals(o);
        c.spent += t.total;
        c.profit += t.profit;
        c.debt += Math.max(0, t.remaining);
      }
    }
    return [...map.values()];
  }, [orders]);

  const rows = useMemo(() => {
    const k = stripVN(q);
    const list = customers.filter((c) => !k || stripVN(`${c.name} ${c.phone} ${c.address}`).includes(k) || digits(c.phone).includes(digits(q) || "x"));
    return list.sort((a, b) => (sort === "spent" ? b.spent - a.spent : sort === "count" ? b.orders.length - a.orders.length : b.last - a.last));
  }, [customers, q, sort]);

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Tên khách", "SĐT", "Địa chỉ", "Số đơn", "Tổng mua", "Lãi", "Còn nợ", "Đơn gần nhất", "Đặt qua web"];
    const lines = rows.map((c) =>
      [c.name, c.phone, c.address, c.orders.length, Math.round(c.spent), Math.round(c.profit), Math.round(c.debt), new Date(c.last).toLocaleDateString("vi-VN"), c.web ? "Có" : ""].map(esc).join(",")
    );
    const url = URL.createObjectURL(new Blob(["﻿" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `khach-hang-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Đã xuất danh sách khách hàng");
  };

  const total = customers.reduce((s, c) => s + c.spent, 0);

  return (
    <div>
      <PageHeader
        title="Khách hàng"
        subtitle={`${customers.length} khách · gộp theo số điện thoại từ tất cả đơn hàng`}
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
            <Download size={16} /> Xuất CSV
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Tổng khách" value={customers.length} />
        <Stat label="Khách đặt qua web" value={customers.filter((c) => c.web).length} />
        <Stat label="Tổng doanh thu" value={vnd(total)} />
      </div>

      <div className="card mb-5 flex flex-wrap gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Tìm tên, SĐT, địa chỉ…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="last">Mới đặt gần đây</option>
          <option value="spent">Mua nhiều tiền nhất</option>
          <option value="count">Nhiều đơn nhất</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="card grid place-items-center gap-2 py-16 text-center">
          <Users size={40} className="text-lucky-200" />
          <div className="font-semibold">Chưa có khách hàng</div>
          <p className="text-sm text-muted">Khách sẽ tự xuất hiện khi có đơn hàng.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((c) => {
            const isOpen = open === c.key;
            return (
              <div key={c.key} className="card overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : c.key)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-3 p-4 text-left hover:bg-cream/50">
                  <div className="flex min-w-[220px] flex-1 items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-gold-200 to-gold-400 text-lg font-bold text-lucky-800">
                      {(c.name || "K").trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-bold">
                        {c.name || "Khách lẻ"}
                        {c.web && <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200">🌐 Web</span>}
                      </div>
                      <div className="flex flex-wrap gap-x-3 text-xs text-muted">
                        {c.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone size={12} /> {c.phone}
                          </span>
                        )}
                        {c.address && (
                          <span className="inline-flex max-w-[320px] items-center gap-1 truncate">
                            <MapPin size={12} /> {c.address}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="num grid grid-cols-4 gap-5 text-right text-sm">
                    <Cell k="Số đơn" v={c.orders.length} />
                    <Cell k="Tổng mua" v={<span className="font-bold text-lucky-700">{vnd(c.spent)}</span>} />
                    <Cell k="Lãi" v={<ProfitText value={c.profit} />} />
                    <Cell k="Còn nợ" v={<span className="text-amber-700">{vnd(c.debt)}</span>} />
                  </div>
                  <ChevronDown size={18} className={`text-muted transition ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-line bg-cream/40 px-4 py-3">
                    <div className="mb-2 flex flex-wrap gap-2">
                      {c.phone && (
                        <a href={`tel:${digits(c.phone)}`} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-lucky-700 ring-1 ring-line">
                          📞 Gọi
                        </a>
                      )}
                      {c.phone && (
                        <a href={`https://zalo.me/${digits(c.phone)}`} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-line">
                          💬 Zalo
                        </a>
                      )}
                    </div>
                    <ul className="divide-y divide-line">
                      {c.orders.map((o) => {
                        const t = orderTotals(o);
                        return (
                          <li key={o.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                            <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-line">{o.code}</span>
                            <span className="text-muted">{new Date(o.createdAt).toLocaleDateString("vi-VN")}</span>
                            <span className="min-w-0 flex-1 truncate text-ink/80">{o.items.map((i) => i.name).join(", ")}</span>
                            <Badge tone={ORDER_STATUS[o.status].tone} dot={ORDER_STATUS[o.status].dot}>
                              {ORDER_STATUS[o.status].label}
                            </Badge>
                            <span className="num w-28 text-right font-semibold">{vnd(t.total)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}

function Cell({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-muted">{k}</div>
      <div className="font-semibold">{v}</div>
    </div>
  );
}
