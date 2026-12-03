import { randomInt } from "crypto";
import type { Order, OrderItem } from "../types";
import { priceFor, isSellable, unitsOf, type QtyMode } from "../pricing";
import { orderTotals, uid, unitCost } from "../calc";
import { ORDER_STATUS } from "../constants";
import { getDriver } from "./db";
import { getProductsFull } from "./catalog";

export interface CartLineIn {
  productId: string;
  color?: string;
  qtyMode: QtyMode;
  qty: number;
}
export interface PlaceOrderIn {
  customerName: string;
  phone: string;
  address: string;
  deliveryDate?: string;
  note?: string;
  items: CartLineIn[];
}

export class OrderError extends Error {}

const digits = (s: string) => s.replace(/\D/g, "");
const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function newCode() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 4; i++) r += abc[randomInt(abc.length)];
  return `W${ymd}-${r}`;
}

/** Tạo đơn từ giỏ hàng của khách. Giá được tính lại trên máy chủ, không tin giá từ trình duyệt. */
export async function placeOrder(input: PlaceOrderIn): Promise<Order> {
  const customerName = clean(input.customerName, 80);
  const phone = clean(input.phone, 20);
  const address = clean(input.address, 250);
  const note = clean(input.note, 600);
  const deliveryDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input.deliveryDate ?? "")) ? String(input.deliveryDate) : undefined;

  if (customerName.length < 2) throw new OrderError("Vui lòng nhập họ tên");
  // Số VN: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx
  if (!/^0\d{9,10}$/.test(digits(phone).replace(/^84(?=\d{9,10}$)/, "0"))) throw new OrderError("Số điện thoại chưa đúng (VD: 0905 123 456)");
  if (address.length < 5) throw new OrderError("Vui lòng nhập địa chỉ giao hàng");
  if (!Array.isArray(input.items) || input.items.length === 0) throw new OrderError("Giỏ hàng đang trống");
  if (input.items.length > 60) throw new OrderError("Đơn quá nhiều dòng — vui lòng liên hệ trực tiếp");

  const products = await getProductsFull(true);
  const items: OrderItem[] = [];
  for (const line of input.items) {
    const p = products.find((x) => x.id === String(line.productId));
    if (!p || !isSellable(p)) throw new OrderError("Có sản phẩm không còn bán — vui lòng tải lại trang");
    const qty = Math.floor(Number(line.qty));
    if (!(qty >= 1 && qty <= 5000)) throw new OrderError(`Số lượng “${p.name}” không hợp lệ`);
    const qtyMode: QtyMode = line.qtyMode === "thung" && p.unitsPerCarton > 1 ? "thung" : "don-vi";
    const { unitPrice } = priceFor(p, qtyMode, qty);
    items.push({
      productId: p.id,
      name: p.code ? `${p.code} · ${p.name}` : p.name,
      unit: p.unit,
      unitsPerCarton: p.unitsPerCarton,
      qtyMode,
      qty,
      basePrice: unitPrice,
      extra: 0,
      unitCost: unitCost(p),
      colorNote: clean(line.color, 40),
    });
  }

  const now = Date.now();
  const order: Order = {
    id: uid(),
    code: newCode(),
    customerName,
    phone,
    address,
    tier: "le",
    items,
    shipCharge: 0,
    discount: 0,
    extraCost: 0,
    depositPercent: 0,
    depositPaid: 0,
    status: "moi",
    note,
    source: "web",
    deliveryDate,
    createdAt: now,
    updatedAt: now,
  };
  const d = await getDriver();
  await d.sync({ orders: { upserts: [order], deletes: [] } });
  return order;
}

/** Trạng thái hiển thị cho khách */
export const CUSTOMER_STATUS: Record<string, string> = {
  moi: "Đang chờ xác nhận",
  "doi-don": "Đã xác nhận",
  "da-soan": "Đang soạn quà",
  "da-di-don": "Đang giao hàng",
  "da-giao": "Đã giao",
  huy: "Đã huỷ",
};

export const phoneKey = (phone: string) => digits(phone).slice(-9);

/** Thông tin đơn cho khách xem — không có giá vốn, lãi, ghi chú nội bộ */
export function publicOrder(o: Order) {
  const t = orderTotals(o);
  return {
    code: o.code,
    status: o.status,
    statusLabel: CUSTOMER_STATUS[o.status] ?? ORDER_STATUS[o.status]?.label ?? o.status,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    deliveryDate: o.deliveryDate,
    customerName: o.customerName,
    address: o.address,
    items: o.items.map((it) => ({
      name: it.name,
      color: it.colorNote,
      qtyText: it.qtyMode === "thung" ? `${it.qty} thùng (${unitsOf(it, "thung", it.qty)} ${it.unit})` : `${it.qty} ${it.unit}`,
      total: unitsOf(it, it.qtyMode, it.qty) * (it.basePrice + it.extra),
    })),
    shipCharge: o.shipCharge,
    discount: o.discount,
    total: t.total,
    depositPaid: o.depositPaid,
  };
}
export type PublicOrder = ReturnType<typeof publicOrder>;

async function allOrders() {
  const d = await getDriver();
  const { orders = [] } = await d.sync({ orders: { upserts: [], deletes: [] } });
  return orders;
}

/** Khách tra cứu đơn bằng mã đơn + số điện thoại */
export async function trackOrder(code: string, phone: string) {
  const c = code.trim().toUpperCase();
  const ph = phoneKey(phone);
  if (ph.length < 9) return null;
  const o = (await allOrders()).find((x) => x.code.toUpperCase() === c && phoneKey(x.phone) === ph);
  return o ? publicOrder(o) : null;
}

/** Tất cả đơn của 1 số điện thoại, mới nhất trước */
export async function ordersOfPhone(ph: string) {
  return (await allOrders())
    .filter((o) => phoneKey(o.phone || "") === ph)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(publicOrder);
}
