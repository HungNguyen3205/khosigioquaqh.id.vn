import { getCatalog, type PublicProduct } from "@/lib/server/catalog";
import { CatalogProvider } from "@/components/shop/catalog";
import { ShopFooter, ShopHeader, FloatingCart, ContactFab } from "@/components/shop/ShopChrome";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ToastHost } from "@/components/ui";
import { FallingBlossoms } from "@/components/shop/TetDecor";
import { ThanTaiChat } from "@/components/shop/ThanTaiChat";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  let products: PublicProduct[] = [];
  let error: string | undefined;
  try {
    products = await getCatalog();
  } catch (e) {
    console.error("getCatalog", e);
    error = "Không tải được danh sách sản phẩm, vui lòng tải lại trang sau ít phút.";
  }
  return (
    <CatalogProvider products={products} error={error}>
      <ShopHeader />
      <main className="min-h-[60vh]">{children}</main>
      <ShopFooter />
      <FloatingCart />
      <ContactFab />
      <ThanTaiChat />
      <CartDrawer />
      <ToastHost />
      <FallingBlossoms />
    </CatalogProvider>
  );
}
