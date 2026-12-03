import type { Category, OrderStatus, StockStatus } from "./types";

export const CATEGORIES: Record<Category, { label: string; emoji: string; tone: string }> = {
  "banh-keo": { label: "Bánh kẹo", emoji: "🍪", tone: "bg-amber-100 text-amber-800 ring-amber-200" },
  yen: { label: "Yến", emoji: "🪺", tone: "bg-orange-100 text-orange-800 ring-orange-200" },
  ruou: { label: "Rượu", emoji: "🍷", tone: "bg-rose-100 text-rose-800 ring-rose-200" },
  "gio-qua": { label: "Giỏ quà / Set", emoji: "🎁", tone: "bg-red-100 text-red-800 ring-red-200" },
  "phu-kien": { label: "Phụ kiện", emoji: "🎀", tone: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
};

export const STOCK_STATUS: Record<StockStatus, { label: string; tone: string; dot: string }> = {
  "da-nhap": { label: "Đã nhập", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  "hang-ve": { label: "Hàng về", tone: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500" },
  "chua-nhap": { label: "Chưa nhập", tone: "bg-stone-100 text-stone-600 ring-stone-200", dot: "bg-stone-400" },
  "doi-hang": { label: "Đợi thêm hàng", tone: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string; dot: string }> = {
  moi: { label: "Đơn mới (web)", tone: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
  "doi-don": { label: "Đợi đơn", tone: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  "da-soan": { label: "Đã soạn", tone: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500" },
  "da-di-don": { label: "Đã đi đơn", tone: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
  "da-giao": { label: "Đã giao", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  huy: { label: "Đã huỷ", tone: "bg-stone-100 text-stone-500 ring-stone-200", dot: "bg-stone-400" },
};

export const EXTRA_PRESETS = [500, 1000, 2000, 3000, 5000];
