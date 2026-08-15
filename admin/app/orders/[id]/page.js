"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { faDate, toman } from "@/lib/format";

export default function OrderDetailPage() {
  const params = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/orders/${params.id}`)
      .then((data) => setOrder(data.order))
      .catch((err) => setError(err.message));
  }, [params.id]);

  return (
    <AuthGuard>
      <AppShell title="جزئیات سفارش">
        {error ? <p className="text-danger">{error}</p> : null}
        {!order ? <p className="text-muted">در حال بارگذاری...</p> : (
          <div className="grid gap-6">
            <div className="rounded-2xl border border-line bg-elev p-5">
              <div className="font-bold">{order.buyerName}</div>
              <div className="mt-1 text-sm text-muted">{order.buyerEmail} • {order.buyerPhone}</div>
              <div className="mt-3 text-gold">{toman(order.total)}</div>
              <div className="text-sm text-muted">{faDate(order.createdAt)}</div>
            </div>
            <div className="rounded-2xl border border-line bg-elev p-5">
              <h2 className="mb-3 font-bold">آیتم‌ها</h2>
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between border-t border-line py-3 first:border-0">
                  <span>{item.productName} / {item.planLabel} × {item.qty}</span>
                  <span>{toman(item.unitPrice * item.qty)}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-line bg-elev p-5">
              <h2 className="mb-3 font-bold">کلیدهای صادرشده</h2>
              {order.licenses.map((license) => (
                <div key={license.id} className="border-t border-line py-3 font-mono text-sm first:border-0" dir="ltr">
                  {license.key} — {license.status}
                </div>
              ))}
            </div>
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
