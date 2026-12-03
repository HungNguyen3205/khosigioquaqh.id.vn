"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { ProductForm } from "@/components/ProductForm";
import { Button, toast } from "@/components/ui";

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { products, saveProduct } = useStore();
  const product = products.find((p) => p.id === decodeURIComponent(id));
  const suppliers = useMemo(() => Array.from(new Set(products.map((p) => p.supplier).filter(Boolean))).sort(), [products]);

  if (!product) {
    return (
      <div className="card grid place-items-center gap-3 py-16 text-center">
        <div className="text-5xl">🔍</div>
        <div className="font-semibold">Không tìm thấy sản phẩm này (có thể đã bị xoá hoặc đang tải dữ liệu)</div>
        <Link href="/admin/san-pham">
          <Button variant="soft">Về danh sách sản phẩm</Button>
        </Link>
      </div>
    );
  }

  return (
    <ProductForm
      key={product.id}
      initial={product}
      suppliers={suppliers}
      onCancel={() => router.push("/admin/san-pham")}
      onSave={(p) => {
        saveProduct(p);
        toast("Đã lưu thay đổi");
        router.push("/admin/san-pham");
      }}
    />
  );
}
