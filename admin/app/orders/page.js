"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { faDate, toman } from "@/lib/format";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/orders")
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AuthGuard>
      <AppShell title="سفارش‌ها">
        {error ? <p className="text-danger">{error}</p> : null}
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-right text-sm">
            <thead className="bg-elev text-muted">
              <tr>
                <th className="p-3">مشتری</th>
                <th className="p-3">ایمیل</th>
                <th className="p-3">مبلغ</th>
                <th className="p-3">تاریخ</th>
                <th className="p-3">جزئیات</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-line">
                  <td className="p-3 font-bold">{order.buyerName}</td>
                  <td className="p-3 text-muted">{order.buyerEmail}</td>
                  <td className="p-3 text-gold">{toman(order.total)}</td>
                  <td className="p-3">{faDate(order.createdAt)}</td>
                  <td className="p-3">
                    <Link href={`/orders/${order.id}`} className="rounded-lg border border-line px-3 py-1">مشاهده</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length ? <p className="p-6 text-sm text-muted">سفارشی ثبت نشده است.</p> : null}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
