// Thông tin cửa hàng hiển thị trên trang khách — sửa tại đây.
// Để trống ("") mục nào thì mục đó tự ẩn.
export const SHOP = {
  name: "Kho Sỉ Giỏ Quà QH",
  slogan: "Giỏ quà Tết · Bánh kẹo · Yến · Rượu — giá sỉ tận kho",
  phone: "0368 624 514", // hiện ở đầu trang, chân trang, sau khi đặt hàng
  zalo: "0368624514", // số Zalo
  email: "Vunhuquynh.work26@gmail.com",
  facebook: "", // VD: "https://facebook.com/..."
  address: "Đà Nẵng",
  hours: "7:00 – 21:00 mỗi ngày",
  shipNote: "Giao nội thành Đà Nẵng, nhận đơn đi tỉnh. Phí ship báo khi xác nhận đơn.",
};

export const telHref = (s: string) => "tel:" + s.replace(/\D/g, "");
export const zaloHref = (s: string) => "https://zalo.me/" + s.replace(/\D/g, "");
