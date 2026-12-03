"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, ShoppingBasket, Trash2, LayoutGrid, Rows3 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Category, Product, StockStatus } from "@/lib/types";
import { CATEGORIES, STOCK_STATUS } from "@/lib/constants";
import { stripVN, unitCost, vnd } from "@/lib/calc";
import { Badge, Button, Confirm, PageHeader, toast } from "@/components/ui";
import { ProductForm } from "@/components/ProductForm";
import { ColorDots, ProductImage } from "@/components/ProductImage";
import { deleteDriveFile } from "@/lib/sync";
import { allImageIds } from "@/lib/colors";

type SortKey = "name" | "cost" | "margin" | "stock";

export default function ProductsPage() {
  const router = useRouter();
  const { products, saveProduct, deleteProduct, addToDraft } = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [status, setStatus] = useState<StockStatus | "all">("all");
  const [supplier, setSupplier] = useState("all");
  const [sort, setSort] = useState<SortKey>("name");
  const [view, setView] = useState<"table" | "grid">("table");
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const suppliers = useMemo(() => Array.from(new Set(products.map((p) => p.supplier).filter(Boolean))).sort(), [products]);

  const filtered = useMemo(() => {
    const k = stripVN(q);
    const list = products.filter(
      (p) =>
        (cat === "all" || p.category === cat) &&
        (status === "all" || p.status === status) &&
        (supplier === "all" || p.supplier === supplier) &&
        (!k || stripVN(`${p.code ?? ""} ${p.name} ${p.supplier} ${p.colors}`).includes(k))
    );
    const m = (p: Product) => (p.wholesalePrice ? (p.wholesalePrice - unitCost(p)) / p.wholesalePrice : -1);
    return list.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "vi")
        : sort === "cost"
          ? unitCost(b) - unitCost(a)
          : sort === "margin"
            ? m(b) - m(a)
            : b.stock - a.stock
    );
  }, [products, q, cat, status, supplier, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: products.length };
    for (const p of products) c[p.category] = (c[p.category] ?? 0) + 1;
    return c;
  }, [products]);

  const stockValue = useMemo(() => products.reduce((s, p) => s + p.stock * unitCost(p), 0), [products]);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };
  const quickAdd = (p: Product) => {
    addToDraft(p);
    toast(`Đã thêm “${p.name}” vào đơn`);
  };

  return (
    <div>
      <PageHeader
        title="Sản phẩm"
        subtitle={
          <>
            {products.length} mặt hàng · Giá trị tồn kho (theo giá vốn): <b className="text-lucky-700">{vnd(stockValue)}</b>
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={() => router.push("/admin/tao-don")}>
              <ShoppingBasket size={17} /> Sang tạo đơn
            </Button>
            <Button onClick={openNew}>
              <Plus size={18} /> Thêm sản phẩm
            </Button>
          </>
        }
      />

      {/* Category chips */}
      <div className="scroll-thin -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={cat === "all"} onClick={() => setCat("all")} label="Tất cả" emoji="✨" count={counts.all} />
        {(Object.keys(CATEGORIES) as Category[]).map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)} label={CATEGORIES[c].label} emoji={CATEGORIES[c].emoji} count={counts[c] ?? 0} />
        ))}
      </div>

      {/* Filters */}
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Tìm tên, mã, kho, màu... (gõ không dấu cũng được)" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
          <option value="all">Mọi nguồn nhập</option>
          {suppliers.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value as StockStatus | "all")}>
          <option value="all">Mọi tình trạng</option>
          {(Object.keys(STOCK_STATUS) as StockStatus[]).map((s) => (
            <option key={s} value={s}>
              {STOCK_STATUS[s].label}
            </option>
          ))}
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="name">Sắp xếp: Tên A-Z</option>
          <option value="cost">Giá vốn cao → thấp</option>
          <option value="margin">% lãi sỉ cao → thấp</option>
          <option value="stock">Tồn kho nhiều → ít</option>
        </select>
        <div className="flex rounded-xl bg-cream p-1 ring-1 ring-line">
          <button onClick={() => setView("table")} className={`rounded-lg p-1.5 ${view === "table" ? "bg-white text-lucky-700 shadow" : "text-muted"}`} aria-label="Dạng bảng">
            <Rows3 size={18} />
          </button>
          <button onClick={() => setView("grid")} className={`rounded-lg p-1.5 ${view === "grid" ? "bg-white text-lucky-700 shadow" : "text-muted"}`} aria-label="Dạng thẻ">
            <LayoutGrid size={18} />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card grid place-items-center gap-3 py-16 text-center">
          <div className="text-5xl">🔍</div>
          <div className="font-semibold">Không tìm thấy sản phẩm nào</div>
          <Button variant="soft" onClick={openNew}>
            <Plus size={16} /> Thêm sản phẩm mới
          </Button>
        </div>
      ) : view === "table" ? (
        <div className="card overflow-hidden">
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-line bg-cream/70 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-3 py-3">Quy cách</th>
                  <th className="px-3 py-3 text-right">Giá nhập</th>
                  <th className="px-3 py-3 text-right">Ship/đv</th>
                  <th className="px-3 py-3 text-right">Giá vốn</th>
                  <th className="px-3 py-3 text-right">Giá sỉ</th>
                  <th className="px-3 py-3 text-right">Giá lẻ</th>
                  <th className="px-3 py-3 text-right">Lãi sỉ</th>
                  <th className="px-3 py-3 text-right">Tồn</th>
                  <th className="px-3 py-3">Tình trạng</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const c = unitCost(p);
                  const lai = p.wholesalePrice - c;
                  return (
                    <tr key={p.id} className="group border-b border-line/70 last:border-0 hover:bg-gold-100/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage p={p} className="h-12 w-12 rounded-xl" emojiClass="text-xl" />
                          <div className="min-w-0">
                            <div className="font-semibold text-ink">
                              {p.code && <span className="mr-1.5 rounded bg-lucky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{p.code}</span>}
                              {p.name}
                            </div>
                            <div className="truncate text-xs text-muted">
                              {p.supplier}
                              {p.colors && <> · 🎨 {p.colors}</>}
                              {p.segment && <> · {p.segment}</>}
                            </div>
                            {(p.colorImages?.length ?? 0) > 0 && (
                              <div className="mt-1">
                                <ColorDots p={p} size={12} />
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted">{p.unitsPerCarton > 1 ? `${p.unitsPerCarton} ${p.unit}/thùng` : p.unit}</td>
                      <td className="num px-3 py-3 text-right">{p.costPrice ? vnd(p.costPrice) : <span className="text-muted">—</span>}</td>
                      <td className="num px-3 py-3 text-right text-muted">{p.shipPerUnit ? vnd(p.shipPerUnit) : "—"}</td>
                      <td className="num px-3 py-3 text-right font-semibold">{c ? vnd(c) : "—"}</td>
                      <td className="num px-3 py-3 text-right font-semibold text-lucky-700">{p.wholesalePrice ? vnd(p.wholesalePrice) : <span className="text-amber-600">Chưa đặt</span>}</td>
                      <td className="num px-3 py-3 text-right">{p.retailPrice ? vnd(p.retailPrice) : "—"}</td>
                      <td className="num px-3 py-3 text-right">
                        {p.wholesalePrice && c ? (
                          <span className={`font-semibold ${lai >= 0 ? "text-emerald-700" : "text-lucky-600"}`}>
                            {lai >= 0 ? "+" : ""}
                            {vnd(lai)}
                            <span className="ml-1 text-[11px] font-normal text-muted">{((lai / p.wholesalePrice) * 100).toFixed(0)}%</span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="num px-3 py-3 text-right">{p.stock}</td>
                      <td className="px-3 py-3">
                        <Badge tone={STOCK_STATUS[p.status].tone} dot={STOCK_STATUS[p.status].dot}>
                          {STOCK_STATUS[p.status].label}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1 opacity-70 transition group-hover:opacity-100">
                          <IconBtn title="Thêm vào đơn" onClick={() => quickAdd(p)} className="text-emerald-700 hover:bg-emerald-50">
                            <ShoppingBasket size={16} />
                          </IconBtn>
                          <IconBtn title="Sửa" onClick={() => openEdit(p)}>
                            <Pencil size={16} />
                          </IconBtn>
                          <IconBtn title="Xoá" onClick={() => setToDelete(p)} className="text-lucky-600 hover:bg-lucky-50">
                            <Trash2 size={16} />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} p={p} onAdd={() => quickAdd(p)} onEdit={() => openEdit(p)} onDelete={() => setToDelete(p)} />
          ))}
        </div>
      )}

      <ProductForm
        open={formOpen}
        initial={editing}
        suppliers={suppliers}
        onClose={() => setFormOpen(false)}
        onSave={(p) => {
          saveProduct(p);
          setFormOpen(false);
          toast(editing ? "Đã lưu thay đổi" : "Đã thêm sản phẩm mới");
        }}
      />
      <Confirm
        open={!!toDelete}
        title="Xoá sản phẩm?"
        message={
          <>
            Bạn chắc chắn muốn xoá <b>{toDelete?.name}</b>? Các đơn hàng cũ vẫn giữ nguyên thông tin.
          </>
        }
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            deleteProduct(toDelete.id);
            allImageIds(toDelete).forEach((id) => void deleteDriveFile(id));
          }
          setToDelete(null);
          toast("Đã xoá sản phẩm");
        }}
      />
    </div>
  );
}

function ProductCard({ p, onAdd, onEdit, onDelete }: { p: Product; onAdd: () => void; onEdit: () => void; onDelete: () => void }) {
  const [preview, setPreview] = useState<string | undefined>();
  const [color, setColor] = useState<string | undefined>();
  const c = unitCost(p);
  const lai = p.wholesalePrice - c;
  return (
    <div className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative">
        <ProductImage p={p} src={preview} className="aspect-[4/3] w-full rounded-none ring-0" emojiClass="text-6xl" />
        <div className="absolute top-3 left-3">
          <Badge tone={STOCK_STATUS[p.status].tone} dot={STOCK_STATUS[p.status].dot}>
            {STOCK_STATUS[p.status].label}
          </Badge>
        </div>
        {p.code && <span className="absolute top-3 right-3 rounded-lg bg-lucky-600 px-2 py-0.5 text-xs font-bold text-white shadow">{p.code}</span>}
        {(p.colorImages?.length ?? 0) > 0 && (
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/55 to-transparent px-3 pt-6 pb-2.5">
            <ColorDots
              p={p}
              active={preview}
              onActive={(src, col) => {
                setPreview(src);
                setColor(col);
              }}
            />
            {color && <span className="text-xs font-semibold text-white drop-shadow">{color}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="font-bold leading-snug">{p.name}</div>
        <div className="mt-0.5 text-xs text-muted">
          {p.supplier} · {p.unitsPerCarton > 1 ? `${p.unitsPerCarton} ${p.unit}/thùng` : p.unit} · Tồn {p.stock}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-cream/80 p-2.5 text-center">
          <Mini label="Vốn" value={c ? vnd(c) : "—"} />
          <Mini label="Sỉ" value={p.wholesalePrice ? vnd(p.wholesalePrice) : "—"} strong />
          <Mini label="Lãi" value={p.wholesalePrice && c ? vnd(lai) : "—"} tone={lai >= 0 ? "text-emerald-700" : "text-lucky-600"} />
        </div>
        <div className="mt-auto flex gap-2 pt-3">
          <Button size="sm" variant="soft" className="flex-1" onClick={onAdd}>
            <ShoppingBasket size={15} /> Thêm vào đơn
          </Button>
          <Button size="sm" variant="outline" onClick={onEdit} aria-label="Sửa">
            <Pencil size={15} />
          </Button>
          <Button size="sm" variant="danger" onClick={onDelete} aria-label="Xoá">
            <Trash2 size={15} />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, label, emoji, count }: { active: boolean; onClick: () => void; label: string; emoji: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
        active ? "bg-lucky-600 text-white shadow-md shadow-lucky-600/25 ring-lucky-600" : "bg-paper text-ink ring-line hover:ring-lucky-200"
      }`}
    >
      <span>{emoji}</span>
      {label}
      <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-cream text-muted"}`}>{count}</span>
    </button>
  );
}

function IconBtn({ className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`rounded-lg p-2 text-muted transition hover:bg-cream hover:text-ink ${className}`} {...rest} />;
}

function Mini({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <div>
      <div className="text-[11px] text-muted">{label}</div>
      <div className={`num text-[13px] ${strong ? "font-bold text-lucky-700" : "font-semibold"} ${tone ?? ""}`}>{value}</div>
    </div>
  );
}
