"use client";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { driveFallback } from "@/lib/image";
import { coverOf, swatch } from "@/lib/colors";

/** Ảnh sản phẩm, tự rơi về emoji danh mục nếu không có ảnh / ảnh lỗi */
export function ProductImage({
  p,
  src: srcOverride,
  className = "",
  emojiClass = "text-2xl",
  eager,
}: {
  p: Pick<Product, "image" | "category" | "name" | "colorImages">;
  src?: string;
  className?: string;
  emojiClass?: string;
  eager?: boolean;
}) {
  const want = srcOverride || coverOf(p);
  const [src, setSrc] = useState(want);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setSrc(want);
    setFailed(false);
  }, [want]);

  const base = `grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-gold-100 to-lucky-50 ring-1 ring-line ${className}`;
  if (!src || failed) {
    return <div className={`${base} ${emojiClass}`}>{CATEGORIES[p.category]?.emoji ?? "🎁"}</div>;
  }
  return (
    <div className={base}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={p.name}
        loading={eager ? "eager" : "lazy"}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
        onError={() => {
          const fb = src && driveFallback(src);
          if (fb && fb !== src) setSrc(fb);
          else setFailed(true);
        }}
      />
    </div>
  );
}

/** Dãy chấm màu; rê/bấm vào chấm để xem ảnh màu đó */
export function ColorDots({
  p,
  active,
  onActive,
  size = 18,
}: {
  p: Pick<Product, "colorImages">;
  active?: string;
  onActive?: (src: string | undefined, color: string | undefined) => void;
  size?: number;
}) {
  const list = (p.colorImages ?? []).filter((c) => c.image);
  if (list.length < 1) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" onMouseLeave={() => onActive?.(undefined, undefined)}>
      {list.map((c) => (
        <button
          key={c.color + c.image}
          type="button"
          title={c.color}
          onMouseEnter={() => onActive?.(c.image, c.color)}
          onClick={(e) => {
            e.stopPropagation();
            onActive?.(c.image, c.color);
          }}
          style={{ width: size, height: size, background: swatch(c.color) }}
          className={`rounded-full ring-2 ring-offset-1 transition ${active === c.image ? "ring-lucky-600" : "ring-black/10 hover:ring-lucky-300"}`}
        />
      ))}
    </div>
  );
}
