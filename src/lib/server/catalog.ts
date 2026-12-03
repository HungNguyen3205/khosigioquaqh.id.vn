import type { Product } from "../types";
import { isSellable } from "../pricing";
import { getDriver } from "./db";

/** Thông tin sản phẩm được phép cho khách xem — KHÔNG có giá nhập, ship, tồn kho, ghi chú nội bộ */
export type PublicProduct = Pick<
  Product,
  "id" | "code" | "name" | "category" | "unit" | "unitsPerCarton" | "retailPrice" | "wholesalePrice" | "minWholesale" | "colors" | "image" | "colorImages" | "status" | "segment"
>;

export function toPublic(p: Product): PublicProduct {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    category: p.category,
    unit: p.unit,
    unitsPerCarton: p.unitsPerCarton,
    retailPrice: p.retailPrice,
    wholesalePrice: p.wholesalePrice,
    minWholesale: p.minWholesale,
    colors: p.colors,
    image: p.image?.startsWith("data:") ? undefined : p.image,
    colorImages: p.colorImages?.filter((c) => !c.image.startsWith("data:")).map(({ color, image }) => ({ color, image })),
    status: p.status,
    segment: p.segment,
  };
}

let cache: { at: number; products: Product[] } | null = null;
const TTL = 30_000;

/** Toàn bộ sản phẩm (dùng nội bộ máy chủ, có giá vốn) — đệm 30 giây */
export async function getProductsFull(force = false): Promise<Product[]> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.products;
  const d = await getDriver();
  const out = await d.sync({ products: { upserts: [], deletes: [] } });
  cache = { at: Date.now(), products: out.products ?? [] };
  return cache.products;
}

export const setProductsCache = (products: Product[]) => {
  cache = { at: Date.now(), products };
};

export const invalidateCatalog = () => {
  cache = null;
};

export async function getCatalog(): Promise<PublicProduct[]> {
  const all = await getProductsFull();
  return all.filter(isSellable).map(toPublic);
}
