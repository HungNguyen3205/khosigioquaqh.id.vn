"use client";
// Trang nhập / sửa sản phẩm (dùng cho /admin/san-pham/moi và /admin/san-pham/[id])
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, X, Palette, Save } from "lucide-react";
import type { Category, ColorImage, Product, StockStatus } from "@/lib/types";
import { CATEGORIES, STOCK_STATUS } from "@/lib/constants";
import { uid, unitCost, vnd } from "@/lib/calc";
import { Button, Field, MoneyInput } from "./ui";
import { ImagePicker } from "./ImagePicker";
import { deleteDriveFile } from "@/lib/sync";
import { allImageIds, splitColors, swatch } from "@/lib/colors";

export const blankProduct = (): Product => ({
  id: uid(),
  name: "",
  category: "banh-keo",
  supplier: "",
  unit: "hộp",
  unitsPerCarton: 1,
  costPrice: 0,
  shipPerUnit: 0,
  wholesalePrice: 0,
  retailPrice: 0,
  colors: "",
  stock: 0,
  status: "da-nhap",
  note: "",
  updatedAt: Date.now(),
});

export function ProductForm({
  initial,
  suppliers,
  onCancel,
  onSave,
}: {
  initial: Product | null;
  suppliers: string[];
  onCancel: () => void;
  /** again = true: lưu xong nhập tiếp món khác */
  onSave: (p: Product, again: boolean) => void;
}) {
  const [p, setP] = useState<Product>(initial ?? blankProduct());
  // Ship nhập theo hộp hoặc theo cả thùng (tự chia ra mỗi hộp)
  const [shipByCarton, setShipByCarton] = useState(false);
  const [shipCarton, setShipCarton] = useState(0);
  const uploaded = useRef<string[]>([]); // ảnh đã tải lên trong lần mở trang này

  // Dọn ảnh thừa: ảnh tải lên nhưng không dùng, và ảnh cũ đã bị thay/xoá
  const cleanup = (final: Product) => {
    const keep = new Set(allImageIds(final));
    const old = initial ? allImageIds(initial) : [];
    for (const id of [...uploaded.current, ...old]) if (!keep.has(id)) void deleteDriveFile(id);
    uploaded.current = [];
  };
  const cancel = () => {
    for (const id of uploaded.current) void deleteDriveFile(id);
    uploaded.current = [];
    onCancel();
  };

  const up = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const unit = p.unit || "hộp";

  // ---- ảnh theo màu ----
  const ci = p.colorImages ?? [];
  const setCI = (list: ColorImage[]) =>
    setP((x) => {
      const colors = splitColors(x.colors);
      const missing = list.map((c) => c.color.trim()).filter((c) => c && !colors.some((k) => k.toLowerCase() === c.toLowerCase()));
      return { ...x, colorImages: list, colors: missing.length ? [...colors, ...missing].join(", ") : x.colors };
    });
  const colorsWithoutImage = splitColors(p.colors).filter((c) => !ci.some((x) => x.color.toLowerCase() === c.toLowerCase()));

  // ---- công thức (giống Sheet) ----
  const cost = unitCost(p); // Giá vốn = Giá nhập + Ship
  const loiSi = p.wholesalePrice - cost; // Lời = Giá bán − Giá vốn
  const loiLe = p.retailPrice - cost;
  const setShipCartonValue = (n: number) => {
    setShipCarton(n);
    up("shipPerUnit", Math.round(n / Math.max(1, p.unitsPerCarton)));
  };

  const canSave = p.name.trim().length > 0;
  const save = (again: boolean) => {
    if (!canSave) return;
    const final = { ...p, name: p.name.trim(), colorImages: ci.filter((c) => c.color.trim() && c.image) };
    cleanup(final);
    onSave(final, again);
    if (again) {
      setP({ ...blankProduct(), category: p.category, supplier: p.supplier, unit: p.unit, unitsPerCarton: p.unitsPerCarton });
      setShipByCarton(false);
      setShipCarton(0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="pb-28">
      {/* Tiêu đề */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/admin/san-pham" className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-ink ring-1 ring-line hover:ring-lucky-200" aria-label="Quay lại">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-lucky-800 sm:text-4xl">{initial ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h1>
      </div>

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          {/* 1. Thông tin */}
          <Section n={1} title="Thông tin sản phẩm">
            <div className="grid gap-4 sm:grid-cols-6">
              <Field label="Tên sản phẩm *" className="sm:col-span-4">
                <input className="input" autoFocus value={p.name} onChange={(e) => up("name", e.target.value)} placeholder="VD: Goody Jamy 120g" />
              </Field>
              <Field label="Mã (nếu có)" className="sm:col-span-2">
                <input className="input" value={p.code ?? ""} onChange={(e) => up("code", e.target.value)} placeholder="VD: M01" />
              </Field>

              <div className="sm:col-span-6">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">Loại hàng</span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(CATEGORIES) as Category[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => up("category", c)}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${
                        p.category === c ? "bg-lucky-600 text-white ring-lucky-600" : "bg-white text-ink ring-line hover:ring-lucky-200"
                      }`}
                    >
                      {CATEGORIES[c].emoji} {CATEGORIES[c].label}
                    </button>
                  ))}
                </div>
              </div>

              <Field label="Nhập ở đâu" className="sm:col-span-2">
                <input className="input" list="suppliers" value={p.supplier} onChange={(e) => up("supplier", e.target.value)} placeholder="VD: Kho HCM, CAVA" />
                <datalist id="suppliers">
                  {suppliers.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label="Đơn vị" className="sm:col-span-2">
                <input className="input" list="units" value={p.unit} onChange={(e) => up("unit", e.target.value)} />
                <datalist id="units">
                  {["hộp", "hũ", "chai", "set", "xách", "cái", "lon", "túi", "kg"].map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label={`Số ${unit} / thùng`} className="sm:col-span-2">
                <input
                  className="input num"
                  type="number"
                  min={1}
                  value={p.unitsPerCarton}
                  onChange={(e) => {
                    const n = Math.max(1, parseInt(e.target.value) || 1);
                    setP((x) => ({ ...x, unitsPerCarton: n, shipPerUnit: shipByCarton ? Math.round(shipCarton / n) : x.shipPerUnit }));
                  }}
                />
              </Field>
            </div>
          </Section>

          {/* 2. Giá — giống bảng Sheet */}
          <Section n={2} title={`Giá (tính cho 1 ${unit})`}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-5">
              <Col label="Giá nhập">
                <MoneyInput value={p.costPrice} onChange={(n) => up("costPrice", n)} />
              </Col>
              <Col
                label={shipByCarton ? "Ship cả thùng" : "Ship"}
                hint={
                  <button
                    type="button"
                    className="font-medium text-lucky-700 hover:underline"
                    onClick={() => {
                      setShipCarton(shipByCarton ? 0 : p.shipPerUnit * p.unitsPerCarton);
                      setShipByCarton(!shipByCarton);
                    }}
                  >
                    {shipByCarton ? `÷ ${p.unitsPerCarton} = ${vnd(p.shipPerUnit)}/${unit}` : "Tính theo thùng"}
                  </button>
                }
              >
                {shipByCarton ? (
                  <MoneyInput value={shipCarton} onChange={setShipCartonValue} />
                ) : (
                  <MoneyInput value={p.shipPerUnit} onChange={(n) => up("shipPerUnit", n)} />
                )}
              </Col>
              <Col label="= Giá vốn" hint="Giá nhập + Ship">
                <input readOnly tabIndex={-1} value={vnd(cost)} className="input num cursor-default bg-cream pr-3 text-right font-extrabold text-lucky-800" />
              </Col>
              <Col label="Giá sỉ" hint={<Loi value={loiSi} price={p.wholesalePrice} cost={cost} />}>
                <MoneyInput value={p.wholesalePrice} onChange={(n) => up("wholesalePrice", n)} />
              </Col>
              <Col label="Giá lẻ" hint={<Loi value={loiLe} price={p.retailPrice} cost={cost} />}>
                <MoneyInput value={p.retailPrice} onChange={(n) => up("retailPrice", n)} />
              </Col>
            </div>
            <p className="mt-3 text-xs text-muted">
              <b className="text-ink/70">Lời</b> = Giá bán − Giá vốn · Gõ nhanh <code>15k</code> = 15.000, <code>1tr2</code> = 1.200.000
            </p>
          </Section>

          {/* 3. Kho & hiển thị */}
          <Section n={3} title="Kho & hiển thị">
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Màu có sẵn" className="sm:col-span-2">
                <input className="input" value={p.colors} onChange={(e) => up("colors", e.target.value)} placeholder="Đỏ, Vàng, Xanh" />
              </Field>
              <Field label={`Tồn kho (${unit})`}>
                <input className="input num" type="number" value={p.stock} onChange={(e) => up("stock", parseInt(e.target.value) || 0)} />
              </Field>
              <Field label="Tình trạng">
                <select className="input" value={p.status} onChange={(e) => up("status", e.target.value as StockStatus)}>
                  {(Object.keys(STOCK_STATUS) as StockStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STOCK_STATUS[s].label}
                    </option>
                  ))}
                </select>
              </Field>

              {p.category === "gio-qua" && (
                <>
                  <Field label="Phân khúc" className="sm:col-span-2">
                    <input className="input" value={p.segment ?? ""} onChange={(e) => up("segment", e.target.value)} placeholder="Set tiết kiệm / chỉn chu / cao cấp" />
                  </Field>
                  <Field label="Giá sỉ khi lấy từ (set)" className="sm:col-span-2">
                    <input className="input num" type="number" value={p.minWholesale ?? ""} onChange={(e) => up("minWholesale", parseInt(e.target.value) || undefined)} />
                  </Field>
                </>
              )}

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream px-4 py-3 ring-1 ring-line sm:col-span-4">
                <input type="checkbox" className="h-4 w-4 accent-lucky-600" checked={!p.hidden} onChange={(e) => up("hidden", !e.target.checked)} />
                <span className="text-sm">
                  <b>Hiện trên trang khách</b>
                  <span className="block text-xs text-muted">
                    {p.retailPrice > 0 || p.wholesalePrice > 0 ? "Bỏ chọn để ẩn món này khỏi web bán hàng (vẫn dùng được khi tạo đơn)." : "Chưa có giá bán nên khách chưa thấy món này."}
                  </span>
                </span>
              </label>

              <Field label="Ghi chú (chỉ mình bạn thấy)" className="sm:col-span-4">
                <textarea className="input min-h-[70px]" value={p.note ?? ""} onChange={(e) => up("note", e.target.value)} />
              </Field>
            </div>
          </Section>
        </div>

        {/* 4. Ảnh */}
        <Section n={4} title="Ảnh" className="2xl:sticky 2xl:top-6">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">
            Ảnh chính <span className="font-normal text-muted">(trống thì lấy ảnh màu đầu tiên)</span>
          </span>
          <ImagePicker
            image={p.image}
            name={p.name}
            category={p.category}
            onChange={(image, imageId) => setP((x) => ({ ...x, image, imageId }))}
            onUploaded={(id) => uploaded.current.push(id)}
          />

          <div className="mt-5 border-t border-line pt-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Palette size={16} className="text-lucky-700" />
              <span className="text-sm font-bold text-lucky-800">Ảnh theo màu</span>
              <button
                type="button"
                onClick={() => setCI([...ci, { color: "", image: "" }])}
                className="ml-auto inline-flex items-center gap-1 rounded-full bg-lucky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-lucky-700"
              >
                <Plus size={13} /> Thêm màu
              </button>
            </div>
            {colorsWithoutImage.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {colorsWithoutImage.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCI([...ci, { color: c, image: "" }])}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:ring-lucky-200"
                  >
                    <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: swatch(c) }} />+ {c}
                  </button>
                ))}
              </div>
            )}
            {ci.length === 0 ? (
              <p className="text-sm text-muted">Chưa có. Mỗi màu 1 ảnh để khách xem.</p>
            ) : (
              <div className="space-y-3">
                {ci.map((c, i) => (
                  <div key={i} className="rounded-xl bg-cream/50 p-3 ring-1 ring-line">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="h-5 w-5 shrink-0 rounded-full ring-2 ring-black/10" style={{ background: swatch(c.color) }} />
                      <input
                        className="input py-1.5"
                        placeholder="Tên màu (VD: Đỏ)"
                        value={c.color}
                        onChange={(e) => setCI(ci.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)))}
                      />
                      <button type="button" aria-label="Bỏ màu này" onClick={() => setCI(ci.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-600">
                        <X size={16} />
                      </button>
                    </div>
                    <ImagePicker
                      compact
                      image={c.image || undefined}
                      name={`${p.name} ${c.color}`}
                      category={p.category}
                      onChange={(image, imageId) => setCI(ci.map((x, j) => (j === i ? { ...x, image: image ?? "", imageId } : x)))}
                      onUploaded={(id) => uploaded.current.push(id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Section>
      </div>

      {/* Thanh lưu cố định */}
      <div className="no-print fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-[260px]">
        <div className="mx-auto flex max-w-375 flex-wrap items-center justify-end gap-2 sm:px-2 lg:px-4">
          {!canSave && <span className="mr-auto text-sm text-muted">Nhập tên sản phẩm để lưu</span>}
          <Button variant="outline" onClick={cancel}>
            Huỷ
          </Button>
          {!initial && (
            <Button variant="soft" disabled={!canSave} onClick={() => save(true)}>
              <Plus size={16} /> Lưu & nhập món khác
            </Button>
          )}
          <Button disabled={!canSave} onClick={() => save(false)}>
            <Save size={16} /> {initial ? "Lưu thay đổi" : "Lưu sản phẩm"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Một cột trong hàng giá: nhãn 1 dòng, ô nhập, dòng ghi chú nhỏ — các cột luôn thẳng hàng */
function Col({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 truncate text-[13px] font-semibold whitespace-nowrap text-ink/80">{label}</div>
      {children}
      <div className="mt-1 min-h-4 truncate text-xs text-muted">{hint}</div>
    </div>
  );
}

function Section({ n, title, children, className = "" }: { n: number; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <h2 className="mb-4 flex items-center gap-2.5 text-lg font-bold text-lucky-800">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-lucky-600 text-sm text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Lời mỗi đơn vị, đỏ khi bán dưới giá vốn */
function Loi({ value, price, cost }: { value: number; price: number; cost: number }) {
  if (!price || !cost) return <span>Lời: —</span>;
  return (
    <span>
      Lời: <b className={value >= 0 ? "text-emerald-700" : "text-lucky-600"}>{vnd(value)}</b>
      {value < 0 && <b className="ml-1 text-lucky-600">· đang lỗ</b>}
    </span>
  );
}
