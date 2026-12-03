// Ánh xạ dữ liệu app <-> các dòng trên Google Sheet (tab APP_SanPham, APP_DonHang).
// Cột đầu luôn là ID, cột cuối luôn là "Cập nhật" (dùng để so mới/cũ khi đồng bộ).
import type { Category, ColorImage, Order, OrderItem, OrderStatus, Product, StockStatus } from "./types";
import { CATEGORIES, ORDER_STATUS, STOCK_STATUS } from "./constants";
import { orderTotals, itemTotals, uid } from "./calc";

export const SHEET_PRODUCTS = "APP_SanPham";
export const SHEET_ORDERS = "APP_DonHang";

type Cell = string | number | boolean | null;

// Công thức không phụ thuộc số dòng nên dòng có bị sắp xếp lại vẫn đúng
const col = (letter: string) => `INDEX(${letter}:${letter},ROW())`;

export const PRODUCT_HEADERS = [
  "ID", // A
  "Mã", // B
  "Tên sản phẩm", // C
  "Danh mục", // D
  "Nguồn nhập", // E
  "Đơn vị", // F
  "SL/thùng", // G
  "Giá nhập", // H
  "Ship/đv", // I
  "Giá vốn", // J (công thức)
  "Giá sỉ", // K
  "Giá lẻ", // L
  "Lãi sỉ", // M (công thức)
  "Màu", // N
  "Tồn kho", // O
  "Tình trạng", // P
  "Phân khúc", // Q
  "SL tối thiểu sỉ", // R
  "Ghi chú", // S
  "Ảnh (link)", // T
  "Ảnh ID", // U
  "Xem ảnh", // V (công thức)
  "Ảnh theo màu", // W  — dạng: Đỏ=link | Vàng=link
  "Ẩn trên web", // X  — ghi "x" để ẩn khỏi trang khách
  "Cập nhật", // Y
];

export const ORDER_HEADERS = [
  "ID", // A
  "Mã đơn", // B
  "Ngày tạo", // C
  "Khách hàng", // D
  "SĐT", // E
  "Địa chỉ", // F
  "Trạng thái", // G
  "Loại giá", // H
  "Các món", // I (chỉ để xem)
  "Tiền hàng", // J
  "Ship thu khách", // K
  "Giảm giá", // L
  "Chi phí phát sinh", // M
  "Tổng khách trả", // N (công thức)
  "Vốn hàng", // O
  "Lãi", // P (công thức)
  "Cọc %", // Q
  "Đã cọc", // R
  "Còn phải thu", // S (công thức)
  "Ghi chú", // T
  "Chi tiết món (JSON - không sửa tay)", // U
  "Nguồn", // V  — Web / Admin
  "Ngày cần giao", // W
  "Cập nhật", // X
];

export const PRODUCT_TABLE = {
  name: SHEET_PRODUCTS,
  headers: PRODUCT_HEADERS,
  textCols: [0, 1, 20],
  dateCols: [24],
  moneyCols: [7, 8, 9, 10, 11, 12],
};
export const ORDER_TABLE = {
  name: SHEET_ORDERS,
  headers: ORDER_HEADERS,
  textCols: [0, 1, 4, 20, 22],
  dateCols: [2, 23],
  moneyCols: [9, 10, 11, 12, 13, 14, 15, 17, 18],
};

export function productToRow(p: Product): Cell[] {
  const img = p.image && !p.image.startsWith("data:") ? p.image : "";
  const colorImgs = (p.colorImages ?? [])
    .filter((c) => c.image && !c.image.startsWith("data:"))
    .map((c) => `${c.color}=${c.image}${c.imageId ? "#" + c.imageId : ""}`)
    .join(" | ");
  return [
    p.id,
    p.code ?? "",
    p.name,
    CATEGORIES[p.category]?.label ?? "",
    p.supplier,
    p.unit,
    p.unitsPerCarton,
    p.costPrice,
    p.shipPerUnit,
    `=${col("H")}+${col("I")}`,
    p.wholesalePrice,
    p.retailPrice,
    `=IF(${col("K")}=0,"",${col("K")}-${col("J")})`,
    p.colors,
    p.stock,
    STOCK_STATUS[p.status]?.label ?? "",
    p.segment ?? "",
    p.minWholesale ?? "",
    p.note ?? "",
    img,
    p.imageId ?? "",
    `=IF(LEFT(${col("T")},4)="http",IMAGE(${col("T")}),"")`,
    colorImgs,
    p.hidden ? "x" : "",
    p.updatedAt,
  ];
}

export function orderToRow(o: Order): Cell[] {
  const t = orderTotals(o);
  const summary = o.items
    .map((it) => `${it.name} x${itemTotals(it).units}${it.colorNote ? ` (${it.colorNote})` : ""}`)
    .join("; ");
  return [
    o.id,
    o.code,
    o.createdAt,
    o.customerName,
    o.phone,
    o.address,
    ORDER_STATUS[o.status]?.label ?? "",
    o.tier === "le" ? "Lẻ" : "Sỉ",
    summary,
    t.goods,
    o.shipCharge,
    o.discount,
    o.extraCost,
    `=${col("J")}+${col("K")}-${col("L")}`,
    t.cost,
    `=${col("N")}-${col("O")}-${col("M")}`,
    o.depositPercent,
    o.depositPaid,
    `=${col("N")}-${col("R")}`,
    o.note,
    JSON.stringify(o.items),
    o.source === "web" ? "Web" : "Admin",
    o.deliveryDate ?? "",
    o.updatedAt,
  ];
}

/* ---------- đọc ngược từ Sheet ---------- */

const str = (v: Cell | undefined) => (v === null || v === undefined ? "" : String(v).trim());
const num = (v: Cell | undefined) => {
  if (typeof v === "number") return v;
  const s = str(v).replace(/[^\d,.-]/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".");
  return parseFloat(s) || 0;
};
const byLabel = <K extends string>(map: Record<K, { label: string }>, label: string, fallback: K): K => {
  const l = label.toLowerCase();
  return ((Object.keys(map) as K[]).find((k) => map[k].label.toLowerCase() === l || k === l) ?? fallback) as K;
};

export function rowToProduct(r: Cell[]): Product | null {
  const name = str(r[2]);
  if (!str(r[0]) || !name) return null;
  const image = str(r[19]);
  return {
    id: str(r[0]),
    code: str(r[1]) || undefined,
    name,
    category: byLabel<Category>(CATEGORIES, str(r[3]), "banh-keo"),
    supplier: str(r[4]),
    unit: str(r[5]) || "hộp",
    unitsPerCarton: Math.max(1, num(r[6]) || 1),
    costPrice: num(r[7]),
    shipPerUnit: num(r[8]),
    wholesalePrice: num(r[10]),
    retailPrice: num(r[11]),
    colors: str(r[13]),
    stock: num(r[14]),
    status: byLabel<StockStatus>(STOCK_STATUS, str(r[15]), "da-nhap"),
    segment: str(r[16]) || undefined,
    minWholesale: num(r[17]) || undefined,
    note: str(r[18]) || undefined,
    image: image || undefined,
    imageId: str(r[20]) || undefined,
    colorImages: parseColorImages(str(r[22])),
    hidden: str(r[23]) !== "" || undefined,
    updatedAt: num(r[24]) || Date.now(),
  };
}

function parseColorImages(s: string): ColorImage[] | undefined {
  if (!s) return undefined;
  const list = s
    .split("|")
    .map((part) => {
      const i = part.indexOf("=");
      if (i < 0) return null;
      const color = part.slice(0, i).trim();
      const [image, imageId] = part.slice(i + 1).trim().split("#");
      return color && image ? { color, image, imageId: imageId || undefined } : null;
    })
    .filter(Boolean) as ColorImage[];
  return list.length ? list : undefined;
}

export function rowToOrder(r: Cell[]): Order | null {
  if (!str(r[0])) return null;
  let items: OrderItem[] = [];
  try {
    items = JSON.parse(str(r[20]) || "[]");
  } catch {
    items = [];
  }
  return {
    id: str(r[0]),
    code: str(r[1]) || "DH-" + uid().slice(0, 4).toUpperCase(),
    createdAt: num(r[2]) || Date.now(),
    customerName: str(r[3]) || "Khách lẻ",
    phone: str(r[4]),
    address: str(r[5]),
    status: byLabel<OrderStatus>(ORDER_STATUS, str(r[6]), "doi-don"),
    tier: str(r[7]).toLowerCase().startsWith("l") ? "le" : "si",
    items,
    shipCharge: num(r[10]),
    discount: num(r[11]),
    extraCost: num(r[12]),
    depositPercent: num(r[16]),
    depositPaid: num(r[17]),
    note: str(r[19]),
    source: str(r[21]).toLowerCase() === "web" ? "web" : "admin",
    deliveryDate: str(r[22]) || undefined,
    updatedAt: num(r[23]) || Date.now(),
  };
}
