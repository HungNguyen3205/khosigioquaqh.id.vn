"use client";
import { Logo } from "@/components/Logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, MapPin, Phone, Search, ShoppingBag, ReceiptText, MessageCircle, Truck, Mail, UserRound } from "lucide-react";
import { useCart, useCartReady } from "@/lib/cart";
import { SHOP, telHref, zaloHref } from "@/lib/shop";
import { useShopUI } from "./catalog";
import { LanternString } from "./TetDecor";

export function ShopHeader() {
  const ready = useCartReady();
  const count = useCart((s) => s.lines.length);
  const setOpen = useCart((s) => s.setOpen);
  const { q, set } = useShopUI();
  const path = usePathname();
  const router = useRouter();

  const onSearch = (v: string) => {
    set({ q: v, cat: "all" });
    if (path !== "/") router.push("/");
  };

  return (
    <header className="sticky top-0 z-40">
      <div className="cloud-pattern hidden text-[13px] text-white/90 sm:block">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-4 py-1.5 lg:px-6">
          <span className="flex items-center gap-1.5">
            <Truck size={14} className="text-gold-200" /> {SHOP.shipNote}
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <Clock size={14} className="text-gold-200" /> {SHOP.hours}
          </span>
          {SHOP.phone && (
            <a href={telHref(SHOP.phone)} className="flex items-center gap-1.5 font-semibold text-gold-100 hover:text-white">
              <Phone size={14} /> {SHOP.phone}
            </a>
          )}
          {SHOP.zalo && (
            <a href={zaloHref(SHOP.zalo)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-gold-100 hover:text-white">
              <MessageCircle size={14} /> Zalo
            </a>
          )}
        </div>
      </div>
      <div className="border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-6">
          <Link href="/" onClick={() => set({ q: "", cat: "all" })} className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-lucky-600 to-lucky-800 p-1.5 shadow-md shadow-lucky-600/30 sm:h-16 sm:w-16">
              <Logo className="h-full w-full" />
            </span>
            <span className="hidden text-[11px] leading-tight font-semibold tracking-[0.2em] text-gold-600 uppercase lg:block">
              Đà Nẵng
            </span>
          </Link>

          <label className="relative mx-auto flex w-full max-w-xl items-center">
            <Search size={17} className="pointer-events-none absolute left-3.5 text-muted" />
            <input
              value={q}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Tìm giỏ quà, bánh, yến, rượu…"
              className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-sm outline-none transition focus:border-lucky-300 focus:ring-4 focus:ring-lucky-100"
            />
          </label>

          <Link
            href="/tra-cuu"
            className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition md:flex ${path === "/tra-cuu" ? "bg-lucky-50 text-lucky-700" : "text-ink/80 hover:bg-lucky-50 hover:text-lucky-700"}`}
          >
            <ReceiptText size={17} /> Tra cứu đơn
          </Link>
          <Link
            href="/tai-khoan"
            aria-label="Tài khoản"
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition ${path === "/tai-khoan" ? "bg-lucky-50 text-lucky-700" : "text-ink/80 hover:bg-lucky-50 hover:text-lucky-700"}`}
          >
            <UserRound size={18} /> <span className="hidden lg:inline">Đơn của tôi</span>
          </Link>
          <button
            onClick={() => setOpen(true)}
            className="tap relative flex h-11 shrink-0 items-center gap-2 rounded-full bg-gradient-to-b from-lucky-500 to-lucky-600 px-4 text-sm font-semibold text-white shadow-md shadow-lucky-600/30"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag size={18} />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {ready && count > 0 && (
              <span key={count} className="pop-in grid h-5 min-w-5 place-items-center rounded-full bg-gold-300 px-1 text-[11px] font-bold text-lucky-900">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

export function ShopFooter() {
  return (
    <footer className="relative mt-16 cloud-pattern text-white/85">
      <LanternString count={2} className="pointer-events-none absolute top-0 right-[6%] hidden h-40 w-10 sm:block" />
      <LanternString count={1} delay={-2} className="pointer-events-none absolute top-0 right-[14%] hidden h-24 w-8 md:block" />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-6">
        <div className="lg:col-span-2">
          <Logo className="h-28 w-28" />
          <div className="mt-2 font-display text-xl font-extrabold gold-text">{SHOP.name}</div>
          <p className="mt-2 max-w-md text-sm text-white/75">{SHOP.slogan}. Nhận đóng giỏ quà Tết cho cá nhân, doanh nghiệp theo ngân sách — chọn màu hộp, chọn món theo ý.</p>
        </div>
        <div className="space-y-2 text-sm">
          <div className="font-bold text-gold-200">Liên hệ</div>
          {SHOP.phone && (
            <a href={telHref(SHOP.phone)} className="flex items-center gap-2 hover:text-white">
              <Phone size={15} /> {SHOP.phone}
            </a>
          )}
          {SHOP.zalo && (
            <a href={zaloHref(SHOP.zalo)} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white">
              <MessageCircle size={15} /> Zalo {SHOP.zalo}
            </a>
          )}
          {SHOP.email && (
            <a href={`mailto:${SHOP.email}`} className="flex items-center gap-2 break-all hover:text-white">
              <Mail size={15} className="shrink-0" /> {SHOP.email}
            </a>
          )}
          <div className="flex items-center gap-2">
            <MapPin size={15} /> {SHOP.address}
          </div>
          <div className="flex items-center gap-2">
            <Clock size={15} /> {SHOP.hours}
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="font-bold text-gold-200">Đặt hàng</div>
          <Link href="/" className="block hover:text-white">
            Xem sản phẩm
          </Link>
          <Link href="/tai-khoan" className="block hover:text-white">
            Đăng nhập xem đơn
          </Link>
          <Link href="/tra-cuu" className="block hover:text-white">
            Tra cứu đơn hàng
          </Link>
          <Link href="/admin" className="block text-white/40 hover:text-white/80">
            Quản trị
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {SHOP.name} · Chúc Mừng Năm Mới 🧧
      </div>
    </footer>
  );
}

/** Nút giỏ hàng nổi ở góc màn hình trên điện thoại */
export function FloatingCart() {
  const ready = useCartReady();
  const count = useCart((s) => s.lines.length);
  const setOpen = useCart((s) => s.setOpen);
  if (!ready || count === 0) return null;
  return (
    <button
      onClick={() => setOpen(true)}
      className="tap fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full bg-gradient-to-b from-lucky-500 to-lucky-600 px-5 py-3.5 font-semibold text-white shadow-lift sm:hidden"
    >
      <ShoppingBag size={19} /> Xem giỏ ({count})
    </button>
  );
}

/** Nút Zalo / gọi điện nổi ở góc trái */
export function ContactFab() {
  if (!SHOP.zalo && !SHOP.phone) return null;
  return (
    <div className="fixed bottom-4 left-4 z-30 flex flex-col gap-2.5">
      {SHOP.zalo && (
        <a
          href={zaloHref(SHOP.zalo)}
          target="_blank"
          rel="noreferrer"
          aria-label="Nhắn Zalo"
          className="tap relative grid h-12 w-12 place-items-center rounded-full bg-[#0068ff] text-[11px] font-extrabold text-white shadow-lift ring-4 ring-white"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-[#0068ff]/40" />
          <span className="relative">Zalo</span>
        </a>
      )}
      {SHOP.phone && (
        <a href={telHref(SHOP.phone)} aria-label={`Gọi ${SHOP.phone}`} className="tap grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white shadow-lift ring-4 ring-white">
          <Phone size={20} className="wiggle" />
        </a>
      )}
    </div>
  );
}
