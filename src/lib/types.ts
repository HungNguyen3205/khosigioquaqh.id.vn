export type Category = "banh-keo" | "yen" | "ruou" | "gio-qua" | "phu-kien";

export interface ColorImage {
  color: string; // tên màu: Đỏ, Vàng, Xanh...
  image: string; // URL ảnh (/products/..., Drive) hoặc data URL chờ tải lên
  imageId?: string; // ID file Drive (nếu tải lên Drive)
}

export type StockStatus = "da-nhap" | "hang-ve" | "chua-nhap" | "doi-hang";

export interface Product {
  id: string;
  code?: string;
  name: string;
  category: Category;
  supplier: string; // Kho/nguồn nhập: HCM, ĐN, CAVA, TH Việt...
  unit: string; // hộp, hũ, chai, set, cái...
  unitsPerCarton: number; // số đơn vị / thùng (1 nếu không bán theo thùng)
  costPrice: number; // giá nhập / đơn vị
  shipPerUnit: number; // phí ship phân bổ / đơn vị
  wholesalePrice: number; // giá sỉ
  retailPrice: number; // giá lẻ
  colors: string; // màu: đỏ, vàng, xanh...
  stock: number; // tồn kho (đơn vị)
  status: StockStatus;
  segment?: string; // phân khúc (cho giỏ quà)
  minWholesale?: number; // SL tối thiểu lấy sỉ
  note?: string;
  emoji?: string;
  image?: string; // URL ảnh (Drive / link ngoài) hoặc data URL chờ tải lên
  imageId?: string; // ID file trên Google Drive
  colorImages?: ColorImage[]; // mỗi màu 1 ảnh
  hidden?: boolean; // ẩn khỏi trang khách
  updatedAt: number;
}

export type PriceTier = "si" | "le";

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  unitsPerCarton: number;
  qtyMode: "don-vi" | "thung";
  qty: number; // số lượng theo qtyMode
  basePrice: number; // giá bán gốc / đơn vị
  extra: number; // cộng thêm / đơn vị (vd mix màu +1k)
  unitCost: number; // giá vốn / đơn vị (nhập + ship)
  colorNote: string;
}

export type OrderStatus = "moi" | "doi-don" | "da-soan" | "da-di-don" | "da-giao" | "huy";

export interface Order {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  address: string;
  tier: PriceTier;
  items: OrderItem[];
  shipCharge: number; // ship thu của khách
  discount: number; // giảm giá cho khách
  extraCost: number; // chi phí phát sinh mình chịu (ship trả, bao bì, quảng cáo...)
  depositPercent: number;
  depositPaid: number; // tiền cọc đã nhận
  status: OrderStatus;
  note: string;
  source?: "web" | "admin"; // đơn khách tự đặt trên web hay admin tạo
  deliveryDate?: string; // ngày khách muốn nhận (yyyy-mm-dd)
  createdAt: number;
  updatedAt: number;
}
