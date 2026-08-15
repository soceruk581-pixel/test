"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { faDate, toman } from "@/lib/format";

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/customers")
      .then((data) => setCustomers(data.customers))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AuthGuard>
      <AppShell title="مشتریان">
        {error ? <p className="text-danger">{error}</p> : null}
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-right text-sm">
            <thead className="bg-elev text-muted">
              <tr>
                <th className="p-3">نام</th>
                <th className="p-3">ایمیل</th>
                <th className="p-3">موبایل</th>
                <th className="p-3">سفارش‌ها</th>
                <th className="p-3">مجموع خرید</th>
                <th className="p-3">آخرین سفارش</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.email} className="border-t border-line">
                  <td className="p-3 font-bold">{customer.name}</td>
                  <td className="p-3">{customer.email}</td>
                  <td className="p-3">{customer.phone}</td>
                  <td className="p-3">{customer.orderCount}</td>
                  <td className="p-3 text-gold">{toman(customer.spent)}</td>
                  <td className="p-3">{faDate(customer.lastOrderAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!customers.length ? <p className="p-6 text-sm text-muted">مشتری‌ای ثبت نشده است.</p> : null}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
