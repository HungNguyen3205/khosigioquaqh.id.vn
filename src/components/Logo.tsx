// Logo "Kho Sỉ Giỏ Quà QH" — ảnh gốc của shop (public/logo.png, chữ màu kem nền trong suốt), đặt trên nền đỏ.
export function Logo({ className = "", title = "Kho Sỉ Giỏ Quà QH" }: { className?: string; title?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt={title} width={480} height={397} draggable={false} className={`object-contain ${className}`} />;
}
