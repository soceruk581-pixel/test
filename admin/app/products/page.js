"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { toman } from "@/lib/format";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await api("/api/products");
      setProducts(data.products);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api("/api/products")
      .then((data) => {
        if (!cancelled) setProducts(data.products);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function remove(id) {
    if (!window.confirm("این محصول حذف شود؟")) return;
    await api(`/api/products/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <AuthGuard>
      <AppShell
        title="محصولات"
        action={
          <Link href="/products/new" className="rounded-xl bg-cyan px-4 py-2 font-bold text-bg">
            محصول جدید
          </Link>
        }
      >
        {error ? <p className="text-danger">{error}</p> : null}
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-right text-sm">
            <thead className="bg-elev text-muted">
              <tr>
                <th className="p-3">محصول</th>
                <th className="p-3">دسته</th>
                <th className="p-3">شروع قیمت</th>
                <th className="p-3">وضعیت</th>
                <th className="p-3">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t border-line">
                  <td className="p-3 font-bold">{product.icon} {product.name}</td>
                  <td className="p-3 text-muted">{product.category}</td>
                  <td className="p-3 text-gold">{toman(product.plans[0]?.price || 0)}</td>
                  <td className="p-3">{product.active ? "فعال" : "غیرفعال"}</td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <Link href={`/products/${product.id}`} className="rounded-lg border border-line px-3 py-1">ویرایش</Link>
                      <button type="button" onClick={() => remove(product.id)} className="rounded-lg border border-danger px-3 py-1 text-danger">حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
