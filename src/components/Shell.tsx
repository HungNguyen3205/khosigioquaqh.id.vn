"use client";
import { Logo } from "./Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ShoppingBasket, ReceiptText, Settings, Users, Store, LogOut } from "lucide-react";
import { useStore, useHydrated } from "@/lib/store";
import { ToastHost } from "./ui";
import { SyncBadge, SyncEngine } from "./SyncEngine";

const NAV = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/don-hang", label: "Đơn hàng", icon: ReceiptText, orders: true },
  { href: "/admin/tao-don", label: "Tạo đơn", icon: ShoppingBasket, cta: true },
  { href: "/admin/san-pham", label: "Sản phẩm", icon: Package },
  { href: "/admin/khach-hang", label: "Khách hàng", icon: Users },
  { href: "/admin/cai-dat", label: "Cài đặt", icon: Settings },
];

async function logout() {
  await fetch("/api/admin/logout", { method: "POST" });
  window.location.href = "/admin/login";
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const draftCount = useStore((s) => s.draft.items.length);
  const newOrders = useStore((s) => s.orders.filter((o) => o.status === "moi").length);
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const badge = (cta?: boolean, orders?: boolean) => (!hydrated ? 0 : cta ? draftCount : orders ? newOrders : 0);

  return (
    <div className="min-h-screen lg:pl-[260px]">
      {/* Sidebar */}
      <aside className="no-print cloud-pattern fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col text-white lg:flex">
        <div className="px-6 pt-7 pb-6">
          <div className="flex items-center gap-3">
            <Logo className="h-20 w-20 shrink-0 drop-shadow-lg" />
            <div className="leading-tight">
              <div className="text-[11px] font-semibold tracking-[0.2em] text-gold-200/80 uppercase">Quản trị</div>
              <div className="font-display text-lg font-extrabold gold-text">Giỏ Quà QH</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ href, label, icon: Icon, cta, orders }) => {
            const active = isActive(href);
            const n = badge(cta, orders);
            return (
              <Link
                key={href}
                href={href}
                className={`group flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] font-medium transition ${
                  active ? "bg-white text-lucky-700 shadow-lg shadow-black/15" : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} strokeWidth={2.2} className={active ? "text-lucky-600" : "text-gold-200"} />
                <span className="flex-1">{label}</span>
                {n > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${orders ? "animate-pulse bg-white text-lucky-700 ring-2 ring-gold-300" : "bg-gold-300 text-lucky-800"}`}>{n}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1.5 px-4">
          {hydrated && <SyncBadge />}
          <div className="grid grid-cols-2 gap-1.5">
            <Link href="/" target="_blank" className="flex items-center justify-center gap-1.5 rounded-xl bg-black/15 px-2 py-2 text-[13px] whitespace-nowrap text-white/85 hover:bg-black/25">
              <Store size={15} className="text-gold-200" /> Cửa hàng
            </Link>
            <button onClick={logout} className="flex items-center justify-center gap-1.5 rounded-xl bg-black/15 px-2 py-2 text-[13px] whitespace-nowrap text-white/85 hover:bg-black/25">
              <LogOut size={15} className="text-gold-200" /> Đăng xuất
            </button>
          </div>
        </div>
        <div className="m-4 mt-3 rounded-2xl border border-gold-200/20 bg-black/15 p-4 text-sm">
          <div className="font-display text-lg font-bold gold-text">Xuân Đinh Mùi 2027</div>
          <p className="mt-1 text-white/70 text-[13px] leading-relaxed">Chúc mùa Tết buôn may bán đắt, đơn về như nước! 🌸</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="no-print cloud-pattern sticky top-0 z-30 flex items-center gap-3 px-4 py-3 text-white lg:hidden">
        <Logo className="h-11 w-auto shrink-0 drop-shadow" />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[10px] font-semibold tracking-[0.2em] text-gold-200/80 uppercase">Quản trị</div>
          <div className="truncate font-display text-base font-extrabold whitespace-nowrap gold-text">Kho Sỉ Giỏ Quà QH</div>
        </div>
        {hydrated && <SyncBadge compact />}
      </header>

      <main className="mx-auto max-w-[1500px] px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
        {hydrated ? children : <LoadingSkeleton />}
      </main>

      {/* Mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
        {NAV.map(({ href, label, icon: Icon, cta, orders }) => {
          const active = isActive(href);
          const n = badge(cta, orders);
          return (
            <Link key={href} href={href} className="relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium">
              <Icon size={20} className={active ? "text-lucky-600" : "text-muted"} />
              <span className={active ? "text-lucky-700" : "text-muted"}>{label}</span>
              {n > 0 && <span className="absolute top-1 right-[18%] rounded-full bg-lucky-600 px-1.5 text-[10px] font-bold text-white">{n}</span>}
            </Link>
          );
        })}
      </nav>
      <ToastHost />
      {hydrated && <SyncEngine />}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-line" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-line/70" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-line/60" />
    </div>
  );
}
