import type { Metadata } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import "./globals.css";

const sans = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
});
const display = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800"],
  variable: "--font-display-serif",
});

export const metadata: Metadata = {
  title: "Kho Sỉ Giỏ Quà QH — Giỏ quà Tết & bánh kẹo Đà Nẵng",
  description: "Đặt giỏ quà Tết, bánh kẹo, yến, rượu giá sỉ tại Đà Nẵng. Chọn màu, thêm vào giỏ và gửi đơn trong 1 phút.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${sans.variable} ${display.variable}`}>
      <body className="font-sans min-h-screen">
        {children}
      </body>
    </html>
  );
}
