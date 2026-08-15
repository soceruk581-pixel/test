"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import ProductForm from "@/components/ProductForm";
import { api } from "@/lib/api";

export default function EditProductPage() {
  const params = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/products/${params.id}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err.message));
  }, [params.id]);

  return (
    <AuthGuard>
      <AppShell title="ویرایش محصول">
        {error ? <p className="text-danger">{error}</p> : null}
        {product ? <ProductForm mode="edit" initial={product} /> : <p className="text-muted">در حال بارگذاری...</p>}
      </AppShell>
    </AuthGuard>
  );
}
