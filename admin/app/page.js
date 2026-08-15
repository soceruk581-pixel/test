"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { faDate, toman } from "@/lib/format";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/stats").then(setStats).catch((err) => setError(err.message));
  }, []);

  return (
    <AuthGuard>
      <AppShell title="داشبورد">
        {error ? <p className="text-danger">{error}</p> : null}
        {!stats ? <p className="text-muted">در حال بارگذاری...</p> : (
          <>
            <section className="grid gap-4 md:grid-cols-3">
              <Stat label="محصولات" value={stats.products} />
              <Stat label="سفارش‌ها" value={stats.orders} />
              <Stat label="درآمد" value={toman(stats.revenue)} />
              <Stat label="لایسنس فعال" value={stats.activeLicenses} />
              <Stat label="کل لایسنس‌ها" value={stats.licenses} />
              <Stat label="مشتریان" value={stats.customers} />
            </section>
            <section className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-line bg-elev p-5">
                <h2 className="mb-4 font-bold">آخرین سفارش‌ها</h2>
                <div className="grid gap-3">
                  {stats.recentOrders.length ? stats.recentOrders.map((order) => (
                    <Link key={order.id} href={`/orders/${order.id}`} className="rounded-xl border border-line p-3 hover:bg-white/5">
                      <div className="font-bold">{order.buyerName}</div>
                      <div className="text-sm text-muted">{toman(order.total)} • {faDate(order.createdAt)}</div>
                    </Link>
                  )) : <p className="text-sm text-muted">هنوز سفارشی ثبت نشده.</p>}
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-elev p-5">
                <h2 className="mb-4 font-bold">پرفروش‌ترین محصولات</h2>
                <div className="grid gap-3">
                  {stats.topProducts.length ? stats.topProducts.map((item) => (
                    <div key={item.name} className="flex items-center justify-between rounded-xl border border-line p-3">
                      <span>{item.name}</span>
                      <span className="text-gold">{toman(item.revenue)}</span>
                    </div>
                  )) : <p className="text-sm text-muted">داده‌ای برای نمایش نیست.</p>}
                </div>
              </div>
            </section>
          </>
        )}
      </AppShell>
    </AuthGuard>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-line bg-elev p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-2 text-2xl font-extrabold">{value}</div>
    </div>
  );
}
