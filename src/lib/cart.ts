"use client";
// Giỏ hàng của khách (lưu trong trình duyệt). Giá luôn tính lại từ danh mục mới nhất và được máy chủ kiểm tra khi gửi đơn.
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { QtyMode } from "./pricing";

export interface CartLine {
  key: string;
  productId: string;
  color: string;
  qtyMode: QtyMode;
  qty: number;
}

export interface Customer {
  customerName: string;
  phone: string;
  address: string;
  deliveryDate: string;
  note: string;
}

export interface PlacedOrder {
  code: string;
  phone: string;
  at: number;
  total: number;
}

interface CartState {
  lines: CartLine[];
  open: boolean;
  customer: Customer;
  placed: PlacedOrder[];
  add: (l: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setCustomer: (c: Partial<Customer>) => void;
  addPlaced: (o: PlacedOrder) => void;
}

const keyOf = (l: Pick<CartLine, "productId" | "color" | "qtyMode">) => `${l.productId}|${l.color}|${l.qtyMode}`;
const clampQty = (n: number) => Math.max(1, Math.min(5000, Math.floor(n) || 1));

const storage = createJSONStorage(() =>
  typeof window === "undefined"
    ? { getItem: () => null, setItem: () => {}, removeItem: () => {} }
    : window.localStorage
);

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      customer: { customerName: "", phone: "", address: "", deliveryDate: "", note: "" },
      placed: [],
      add: (l) =>
        set((s) => {
          const key = keyOf(l);
          const ex = s.lines.find((x) => x.key === key);
          return {
            lines: ex ? s.lines.map((x) => (x.key === key ? { ...x, qty: clampQty(x.qty + l.qty) } : x)) : [...s.lines, { ...l, qty: clampQty(l.qty), key }],
          };
        }),
      setQty: (key, qty) => set((s) => ({ lines: s.lines.map((x) => (x.key === key ? { ...x, qty: clampQty(qty) } : x)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      setCustomer: (c) => set((s) => ({ customer: { ...s.customer, ...c } })),
      addPlaced: (o) => set((s) => ({ placed: [o, ...s.placed].slice(0, 10) })),
    }),
    {
      name: "kgq-cart",
      storage,
      partialize: (s) => ({ lines: s.lines, customer: s.customer, placed: s.placed }),
    }
  )
);

/** true sau khi giỏ hàng đã nạp từ localStorage (tránh lệch hiển thị lúc render máy chủ) */
export function useCartReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (useCart.persist.hasHydrated()) setReady(true);
    return useCart.persist.onFinishHydration(() => setReady(true));
  }, []);
  return ready;
}
