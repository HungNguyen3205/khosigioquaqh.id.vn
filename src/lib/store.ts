"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useEffect, useState } from "react";
import type { Order, OrderItem, Product } from "./types";
import { seedOrders, seedProducts } from "./seed";
import { SEED_IMAGES } from "./seedImages";
import { uid, unitCost } from "./calc";

export type Draft = Omit<Order, "id" | "code" | "createdAt" | "updatedAt"> & { editingId?: string };

export const emptyDraft = (): Draft => ({
  customerName: "",
  phone: "",
  address: "",
  tier: "si",
  items: [],
  shipCharge: 0,
  discount: 0,
  extraCost: 0,
  depositPercent: 40,
  depositPaid: 0,
  status: "doi-don",
  note: "",
});

export interface Tombstone {
  t: "products" | "orders";
  id: string;
  at: number;
}

interface State {
  products: Product[];
  orders: Order[];
  draft: Draft;
  orderSeq: number;
  tombstones: Tombstone[]; // các mục đã xoá, chờ đồng bộ lên Sheet
  replaceNext: boolean; // lần đồng bộ tới sẽ ghi đè toàn bộ Sheet
  applySync: (products: Product[], orders: Order[], clearTombstonesBefore: number) => void;
  // products
  saveProduct: (p: Product) => void;
  deleteProduct: (id: string) => void;
  // draft
  setDraft: (patch: Partial<Draft>) => void;
  addToDraft: (p: Product, qtyMode?: OrderItem["qtyMode"]) => void;
  updateItem: (idx: number, patch: Partial<OrderItem>) => void;
  removeItem: (idx: number) => void;
  applyExtraAll: (extra: number) => void;
  setTier: (tier: Draft["tier"]) => void;
  resetDraft: () => void;
  loadOrderToDraft: (id: string) => void;
  commitDraft: () => Order | null;
  // orders
  updateOrder: (id: string, patch: Partial<Order>) => void;
  deleteOrder: (id: string) => void;
  duplicateOrder: (id: string) => void;
  // data
  importData: (data: { products: Product[]; orders: Order[] }) => void;
  resetSample: () => void;
  clearAll: () => void;
}

const priceFor = (p: Product, tier: Draft["tier"]) =>
  tier === "le" ? p.retailPrice || p.wholesalePrice : p.wholesalePrice || p.retailPrice;

const maxSeq = (orders: Order[]) => orders.reduce((m, o) => Math.max(m, parseInt(o.code.replace(/\D/g, "")) || 0), 0);
const stamp = <T extends { updatedAt: number }>(list: T[]) => list.map((x) => ({ ...x, updatedAt: Date.now() }));

let quotaWarned = false;
const safeStorage = {
  getItem: (k: string) => (typeof window === "undefined" ? null : localStorage.getItem(k)),
  removeItem: (k: string) => {
    if (typeof window !== "undefined") localStorage.removeItem(k);
  },
  setItem: (k: string, v: string) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(k, v);
    } catch {
      if (!quotaWarned) {
        quotaWarned = true;
        alert("Bộ nhớ trình duyệt đã đầy (thường do ảnh). Hãy kết nối Google Sheet để ảnh được lưu lên Google Drive.");
      }
    }
  },
};

function normalize(st: State | undefined): Partial<State> {
  if (!st || typeof st !== "object") return {};
  const d = st.draft && typeof st.draft === "object" && Array.isArray(st.draft.items) ? st.draft : emptyDraft();
  return {
    ...st,
    products: Array.isArray(st.products) ? st.products.filter((p) => p && p.id) : [],
    orders: Array.isArray(st.orders) ? st.orders.filter((o) => o && o.id && Array.isArray(o.items)) : [],
    tombstones: Array.isArray(st.tombstones) ? st.tombstones : [],
    draft: d,
    orderSeq: Number(st.orderSeq) || 0,
    replaceNext: !!st.replaceNext,
  };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      products: seedProducts,
      orders: seedOrders,
      draft: emptyDraft(),
      orderSeq: seedOrders.length,
      tombstones: [],
      replaceNext: false,

      saveProduct: (p) =>
        set((s) => {
          const item = { ...p, updatedAt: Date.now() };
          const exists = s.products.some((x) => x.id === p.id);
          return { products: exists ? s.products.map((x) => (x.id === p.id ? item : x)) : [item, ...s.products] };
        }),
      deleteProduct: (id) =>
        set((s) => ({
          products: s.products.filter((x) => x.id !== id),
          tombstones: [...s.tombstones, { t: "products", id, at: Date.now() }],
        })),

      setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
      addToDraft: (p, qtyMode) =>
        set((s) => {
          const mode = qtyMode ?? "don-vi";
          const idx = s.draft.items.findIndex((it) => it.productId === p.id && it.qtyMode === mode);
          if (idx >= 0) {
            const items = s.draft.items.slice();
            items[idx] = { ...items[idx], qty: items[idx].qty + 1 };
            return { draft: { ...s.draft, items } };
          }
          const item: OrderItem = {
            productId: p.id,
            name: p.code ? `${p.code} · ${p.name}` : p.name,
            unit: p.unit,
            unitsPerCarton: p.unitsPerCarton,
            qtyMode: mode,
            qty: 1,
            basePrice: priceFor(p, s.draft.tier),
            extra: 0,
            unitCost: unitCost(p),
            colorNote: "",
          };
          return { draft: { ...s.draft, items: [...s.draft.items, item] } };
        }),
      updateItem: (idx, patch) =>
        set((s) => {
          const items = s.draft.items.slice();
          items[idx] = { ...items[idx], ...patch };
          return { draft: { ...s.draft, items } };
        }),
      removeItem: (idx) => set((s) => ({ draft: { ...s.draft, items: s.draft.items.filter((_, i) => i !== idx) } })),
      applyExtraAll: (extra) =>
        set((s) => ({ draft: { ...s.draft, items: s.draft.items.map((it) => ({ ...it, extra })) } })),
      setTier: (tier) =>
        set((s) => {
          const items = s.draft.items.map((it) => {
            const p = s.products.find((x) => x.id === it.productId);
            return p ? { ...it, basePrice: priceFor(p, tier) } : it;
          });
          return { draft: { ...s.draft, tier, items } };
        }),
      resetDraft: () => set({ draft: emptyDraft() }),
      loadOrderToDraft: (id) => {
        const o = get().orders.find((x) => x.id === id);
        if (!o) return;
        const { id: _id, code: _c, createdAt: _a, updatedAt: _u, ...rest } = o;
        set({ draft: { ...rest, items: o.items.map((i) => ({ ...i })), editingId: o.id } });
      },
      commitDraft: () => {
        const s = get();
        const d = s.draft;
        if (!d.items.length) return null;
        const { editingId, ...data } = d;
        const now = Date.now();
        if (editingId) {
          const prev = s.orders.find((o) => o.id === editingId);
          if (prev) {
            const updated: Order = { ...prev, ...data, updatedAt: now };
            set({ orders: s.orders.map((o) => (o.id === editingId ? updated : o)), draft: emptyDraft() });
            return updated;
          }
        }
        const seq = s.orderSeq + 1;
        const order: Order = {
          ...data,
          customerName: data.customerName.trim() || "Khách lẻ",
          id: uid(),
          code: "DH" + String(seq).padStart(4, "0"),
          createdAt: now,
          updatedAt: now,
        };
        set({ orders: [order, ...s.orders], orderSeq: seq, draft: emptyDraft() });
        return order;
      },

      updateOrder: (id, patch) =>
        set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: Date.now() } : o)) })),
      deleteOrder: (id) =>
        set((s) => ({
          orders: s.orders.filter((o) => o.id !== id),
          tombstones: [...s.tombstones, { t: "orders", id, at: Date.now() }],
        })),
      duplicateOrder: (id) => {
        const o = get().orders.find((x) => x.id === id);
        if (!o) return;
        const { id: _i, code: _c, createdAt: _a, updatedAt: _u, ...rest } = o;
        set({ draft: { ...rest, items: o.items.map((i) => ({ ...i })), status: "doi-don", depositPaid: 0 } });
      },

      importData: (data) =>
        set({
          products: data.products ?? [],
          orders: data.orders ?? [],
          orderSeq: maxSeq(data.orders ?? []),
          tombstones: [],
          replaceNext: true,
        }),
      resetSample: () =>
        set({ products: stamp(seedProducts), orders: stamp(seedOrders), orderSeq: seedOrders.length, draft: emptyDraft(), tombstones: [], replaceNext: true }),
      clearAll: () => set({ products: [], orders: [], orderSeq: 0, draft: emptyDraft(), tombstones: [], replaceNext: true }),
      applySync: (products, orders, before) =>
        set((s) => {
          const tomb = s.tombstones.filter((t) => t.at > before);
          const gone = new Set(tomb.map((t) => t.t + ":" + t.id));
          // Giữ các thay đổi trên máy phát sinh trong lúc đang đồng bộ
          const keepP = s.products.filter((p) => p.updatedAt > before);
          const keepO = s.orders.filter((o) => o.updatedAt > before);
          const kp = new Set(keepP.map((p) => p.id));
          const ko = new Set(keepO.map((o) => o.id));
          const P = [...keepP, ...products.filter((p) => !kp.has(p.id))].filter((p) => !gone.has("products:" + p.id));
          const O = [...keepO, ...orders.filter((o) => !ko.has(o.id))].filter((o) => !gone.has("orders:" + o.id));
          return { products: P, orders: O, tombstones: tomb, replaceNext: false, orderSeq: Math.max(maxSeq(O), s.orderSeq) };
        }),
    }),
    {
      name: "kho-si-gio-qua-dn",
      version: 3,
      // v2: gắn ảnh lấy từ Sheet (mỗi màu 1 ảnh) + thêm các set M19–M27, mẫu hộp sóng
      migrate: (persisted, version) => {
        const st = persisted as State;
        if (version < 2 && st?.products) {
          const now = Date.now();
          const ids = new Set(st.products.map((p) => p.id));
          st.products = st.products.map((p) => {
            const im = SEED_IMAGES[p.id];
            if (!im || p.image || p.colorImages?.length) return p;
            const seed = seedProducts.find((x) => x.id === p.id);
            return { ...p, image: im.image, colorImages: im.colorImages.map((c) => ({ ...c })), colors: seed?.colors || p.colors, updatedAt: now };
          });
          const added = seedProducts.filter((p) => !ids.has(p.id) && SEED_IMAGES[p.id]).map((p) => ({ ...p, updatedAt: now }));
          st.products = [...st.products, ...added];
        }
        // v3: chuyển sang lưu trên máy chủ — bỏ cờ "ghi đè" cũ còn sót, tránh xoá dữ liệu/đơn web trên máy chủ
        if (version < 3 && st) st.replaceNext = false;
        return normalize(st);
      },
      storage: createJSONStorage(() => safeStorage),
      // Dữ liệu cũ/hỏng trong trình duyệt không được làm sập trang admin
      merge: (persisted, current) => ({ ...current, ...normalize(persisted as State) }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.error("Không nạp được dữ liệu đã lưu:", error);
      },
    }
  )
);

/** Tránh lệch hydration giữa server và localStorage */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
