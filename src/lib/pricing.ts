import type { Product } from "./types";

/**
 * Giá bán cho khách trên web (dùng chung cho trang khách và máy chủ):
 * - Lấy nguyên thùng  -> giá sỉ
 * - Giỏ quà đủ số lượng tối thiểu lấy sỉ -> giá sỉ
 * - Còn lại -> giá lẻ
 */
export type QtyMode = "don-vi" | "thung";

export function priceFor(p: Pick<Product, "retailPrice" | "wholesalePrice" | "unitsPerCarton" | "minWholesale">, mode: QtyMode, qty: number) {
  const retail = p.retailPrice || p.wholesalePrice;
  const whole = p.wholesalePrice || p.retailPrice;
  const byCarton = mode === "thung" && p.unitsPerCarton > 1;
  const bySetQty = !!p.minWholesale && mode === "don-vi" && qty >= p.minWholesale;
  const isWholesale = (byCarton || bySetQty) && whole > 0 && whole < retail;
  return { unitPrice: isWholesale ? whole : retail, wholesale: isWholesale };
}

export const unitsOf = (p: Pick<Product, "unitsPerCarton">, mode: QtyMode, qty: number) =>
  mode === "thung" ? qty * Math.max(1, p.unitsPerCarton) : qty;

export const isSellable = (p: Pick<Product, "hidden" | "retailPrice" | "wholesalePrice">) => !p.hidden && (p.retailPrice > 0 || p.wholesalePrice > 0);
