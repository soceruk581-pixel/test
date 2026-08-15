"use client";

import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import ProductForm from "@/components/ProductForm";

export default function NewProductPage() {
  return (
    <AuthGuard>
      <AppShell title="محصول جدید">
        <ProductForm mode="create" />
      </AppShell>
    </AuthGuard>
  );
}
