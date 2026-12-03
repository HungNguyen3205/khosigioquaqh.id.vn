import type { Order, OrderItem, Product } from "./types";

export const vnd = (n: number) =>
  (Math.round(n) || 0).toLocaleString("vi-VN") + "đ";

/** 15000 -> "15k", 1250000 -> "1tr25" (gọn, kiểu dân buôn) */
export const short = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? "-" : "";
  if (a >= 1_000_000) {
    const tr = Math.floor(a / 1_000_000);
    const rest = Math.round((a % 1_000_000) / 1000);
    return `${s}${tr}tr${rest ? String(rest).padStart(3, "0").replace(/0+$/, "") : ""}`;
  }
  if (a >= 1000) return `${s}${(a / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}k`;
  return `${s}${a}đ`;
};

export const unitCost = (p: Pick<Product, "costPrice" | "shipPerUnit">) =>
  (p.costPrice || 0) + (p.shipPerUnit || 0);

export const itemUnits = (it: OrderItem) =>
  it.qtyMode === "thung" ? it.qty * Math.max(1, it.unitsPerCarton) : it.qty;

export const itemPrice = (it: OrderItem) => it.basePrice + it.extra;

export function itemTotals(it: OrderItem) {
  const units = itemUnits(it);
  const revenue = units * itemPrice(it);
  const cost = units * it.unitCost;
  const extraTotal = units * it.extra;
  return { units, revenue, cost, profit: revenue - cost, extraTotal };
}

export function orderTotals(o: Pick<Order, "items" | "shipCharge" | "discount" | "extraCost" | "depositPercent" | "depositPaid">) {
  let goods = 0,
    cost = 0,
    extraTotal = 0,
    units = 0,
    baseGoods = 0;
  for (const it of o.items) {
    const t = itemTotals(it);
    goods += t.revenue;
    cost += t.cost;
    extraTotal += t.extraTotal;
    units += t.units;
    baseGoods += t.units * it.basePrice;
  }
  const total = goods + (o.shipCharge || 0) - (o.discount || 0);
  const totalCost = cost + (o.extraCost || 0);
  const profit = total - totalCost;
  const margin = total > 0 ? (profit / total) * 100 : 0;
  const depositSuggest = Math.round((total * (o.depositPercent || 0)) / 100 / 1000) * 1000;
  const remaining = total - (o.depositPaid || 0);
  return { goods, baseGoods, extraTotal, cost, totalCost, total, profit, margin, units, depositSuggest, remaining };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const stripVN = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
