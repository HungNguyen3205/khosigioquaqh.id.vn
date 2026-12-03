"use client";
import { createContext, useContext } from "react";
import { create } from "zustand";
import type { PublicProduct } from "@/lib/server/catalog";
import type { Category } from "@/lib/types";
import { priceFor, unitsOf } from "@/lib/pricing";
import type { CartLine } from "@/lib/cart";

export type { PublicProduct };

const Ctx = createContext<{ products: PublicProduct[]; error?: string }>({ products: [] });

export function CatalogProvider({ products, error, children }: { products: PublicProduct[]; error?: string; children: React.ReactNode }) {
  return <Ctx.Provider value={{ products, error }}>{children}</Ctx.Provider>;
}
export const useCatalog = () => useContext(Ctx);

/** Trạng thái giao diện cửa hàng dùng chung giữa header và trang */
export const useShopUI = create<{
  q: string;
  cat: Category | "all";
  detail: string | null;
  set: (p: Partial<{ q: string; cat: Category | "all"; detail: string | null }>) => void;
}>((set) => ({ q: "", cat: "all", detail: null, set: (p) => set(p) }));

export const retailOf = (p: PublicProduct) => p.retailPrice || p.wholesalePrice;
export const wholesaleOf = (p: PublicProduct) => {
  const w = p.wholesalePrice || p.retailPrice;
  return w > 0 && w < retailOf(p) ? w : 0;
};

/** Dòng gợi ý giá sỉ cho khách */
export function wholesaleHint(p: PublicProduct): string {
  const w = wholesaleOf(p);
  if (!w) return "";
  const s = w.toLocaleString("vi-VN") + "đ";
  if (p.unitsPerCarton > 1) return `Sỉ ${s}/${p.unit} khi lấy nguyên thùng ${p.unitsPerCarton}`;
  if (p.minWholesale) return `Sỉ ${s}/${p.unit} khi lấy từ ${p.minWholesale} ${p.unit}`;
  return "";
}

export function linePrice(p: PublicProduct | undefined, l: Pick<CartLine, "qtyMode" | "qty">) {
  if (!p) return { unitPrice: 0, wholesale: false, units: 0, total: 0 };
  const { unitPrice, wholesale } = priceFor(p, l.qtyMode, l.qty);
  const units = unitsOf(p, l.qtyMode, l.qty);
  return { unitPrice, wholesale, units, total: unitPrice * units };
}

/** Danh sách màu: màu có ảnh trước, rồi các màu chỉ ghi trong cột Màu */
export function colorOptions(p: PublicProduct): { color: string; image?: string }[] {
  const out: { color: string; image?: string }[] = [];
  const seen = new Set<string>();
  for (const c of p.colorImages ?? []) {
    const k = c.color.trim().toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({ color: c.color.trim(), image: c.image });
  }
  for (const raw of (p.colors || "").split(/[,;/]/)) {
    const c = raw.trim();
    const k = c.toLowerCase();
    if (!c || seen.has(k) || /^(nhiều|nhieu|mix|các màu)/i.test(c)) continue;
    seen.add(k);
    out.push({ color: c[0].toUpperCase() + c.slice(1) });
  }
  return out;
}
