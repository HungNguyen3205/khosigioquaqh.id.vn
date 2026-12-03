import { stripVN } from "./calc";
import type { ColorImage, Product } from "./types";

const SWATCH: [RegExp, string][] = [
  [/xanh (dam|navy)|navy/, "#1e3a8a"],
  [/xanh la|xanh luc/, "#16a34a"],
  [/xanh/, "#2563eb"],
  [/do|red/, "#d92d20"],
  [/vang cam|cam/, "#f97316"],
  [/vang|gold/, "#f5b301"],
  [/hong/, "#ec4899"],
  [/tim/, "#8b5cf6"],
  [/trang/, "#ffffff"],
  [/kem/, "#f3e5c0"],
  [/den/, "#1f1f1f"],
  [/go/, "#c8a165"],
  [/bac/, "#c0c4cc"],
];

/** Tên màu tiếng Việt -> mã màu để vẽ chấm màu */
export function swatch(color: string): string {
  const c = stripVN(color);
  return SWATCH.find(([re]) => re.test(c))?.[1] ?? "#b8a89a";
}

export const splitColors = (s: string) =>
  s
    .split(/[,;/]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Ảnh đại diện: ảnh chính, nếu không có thì ảnh màu đầu tiên */
export const coverOf = (p: Pick<Product, "image" | "colorImages">) => p.image || p.colorImages?.find((c) => c.image)?.image;

export const allImageIds = (p: Pick<Product, "imageId" | "colorImages">) =>
  [p.imageId, ...(p.colorImages ?? []).map((c: ColorImage) => c.imageId)].filter(Boolean) as string[];
