"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { GALLERY } from "@/lib/seedImages";
import { useStore } from "@/lib/store";
import { stripVN } from "@/lib/calc";
import { Modal } from "./ui";

/** Thư viện ảnh: ảnh lấy từ Sheet + ảnh đã gắn cho các sản phẩm */
export function GalleryPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (src: string) => void }) {
  const products = useStore((s) => s.products);
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of GALLERY) map.set(g.src, g.label);
    for (const p of products) {
      if (p.image && !p.image.startsWith("data:") && !map.has(p.image)) map.set(p.image, p.name);
      for (const c of p.colorImages ?? []) if (c.image && !c.image.startsWith("data:") && !map.has(c.image)) map.set(c.image, `${p.name} · ${c.color}`);
    }
    const k = stripVN(q);
    return [...map.entries()].filter(([, label]) => !k || stripVN(label).includes(k));
  }, [products, q]);

  return (
    <Modal open={open} onClose={onClose} wide title="Chọn ảnh từ thư viện">
      <div className="relative mb-4">
        <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input className="input pl-9" placeholder="Tìm ảnh (VD: malkist, M05, khay)..." value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {items.map(([src, label]) => (
          <button
            key={src}
            type="button"
            onClick={() => {
              onPick(src);
              onClose();
            }}
            className="group overflow-hidden rounded-xl text-left ring-1 ring-line transition hover:ring-2 hover:ring-lucky-500"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={label} loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full bg-cream object-cover transition group-hover:scale-105" />
            <div className="truncate px-2 py-1.5 text-[11px] font-medium text-ink/80">{label}</div>
          </button>
        ))}
        {items.length === 0 && <div className="col-span-full py-10 text-center text-muted">Không có ảnh phù hợp</div>}
      </div>
    </Modal>
  );
}
