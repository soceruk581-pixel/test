"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { faDay } from "@/lib/format";

export default function LicensesPage() {
  const [licenses, setLicenses] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  async function load(q = query) {
    try {
      const data = await api(`/api/licenses${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      setLicenses(data.licenses);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api("/api/licenses")
      .then((data) => {
        if (!cancelled) setLicenses(data.licenses);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle(license) {
    const status = license.status === "active" ? "revoked" : "active";
    await api(`/api/licenses/${license.id}`, { method: "PATCH", body: { status } });
    load();
  }

  return (
    <AuthGuard>
      <AppShell title="لایسنس‌ها">
        <form
          className="mb-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو با ایمیل، نام یا کلید"
            className="w-full max-w-md rounded-xl border border-line bg-elev px-3 py-2"
          />
          <button className="rounded-xl bg-cyan px-4 font-bold text-bg" type="submit">جستجو</button>
        </form>
        {error ? <p className="text-danger">{error}</p> : null}
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-right text-sm">
            <thead className="bg-elev text-muted">
              <tr>
                <th className="p-3">محصول</th>
                <th className="p-3">مشتری</th>
                <th className="p-3">کلید</th>
                <th className="p-3">انقضا</th>
                <th className="p-3">وضعیت</th>
                <th className="p-3">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {licenses.map((license) => (
                <tr key={license.id} className="border-t border-line">
                  <td className="p-3">{license.productName}</td>
                  <td className="p-3">{license.buyerName}<div className="text-muted">{license.buyerEmail}</div></td>
                  <td className="p-3 font-mono" dir="ltr">{license.key}</td>
                  <td className="p-3">{faDay(license.expiresAt)}</td>
                  <td className="p-3">{license.status === "active" ? "فعال" : "باطل"}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggle(license)}
                      className="rounded-lg border border-line px-3 py-1"
                    >
                      {license.status === "active" ? "باطل کردن" : "فعال کردن"}
                    </button>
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
