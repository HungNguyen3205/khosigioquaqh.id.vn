import type { Metadata } from "next";
import { Account } from "@/components/shop/Account";

export const metadata: Metadata = { title: "Tài khoản của tôi — Kho Sỉ Giỏ Quà QH" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const { phone } = await searchParams;
  return <Account initialPhone={phone ?? ""} />;
}
