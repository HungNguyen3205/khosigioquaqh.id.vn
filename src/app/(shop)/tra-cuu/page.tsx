import type { Metadata } from "next";
import { TrackOrder } from "@/components/shop/TrackOrder";

export const metadata: Metadata = { title: "Tra cứu đơn hàng — Kho Sỉ Giỏ Quà QH" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return <TrackOrder initialCode={code ?? ""} />;
}
