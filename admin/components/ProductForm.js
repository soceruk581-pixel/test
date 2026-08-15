"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

const EMPTY_PLANS = [
  { id: "m", label: "ماهانه", months: 1, price: 0 },
  { id: "q", label: "سه‌ماهه", months: 3, price: 0 },
  { id: "y", label: "سالانه", months: 12, price: 0 }
];

export default function ProductForm({ initial, mode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: initial?.name || "",
    category: initial?.category || "نگارش",
    icon: initial?.icon || "🤖",
    color: initial?.color || "#203246",
    blurb: initial?.blurb || "",
    features: (initial?.features || []).join("\n"),
    active: initial?.active !== false,
    plans: initial?.plans?.length ? initial.plans : EMPTY_PLANS
  });

  function updatePlan(index, key, value) {
    setForm((current) => ({
      ...current,
      plans: current.plans.map((plan, i) => (i === index ? { ...plan, [key]: value } : plan))
    }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      features: form.features.split("\n").map((line) => line.trim()).filter(Boolean),
      plans: form.plans.map((plan) => ({
        ...plan,
        months: Number(plan.months),
        price: Number(plan.price)
      }))
    };
    try {
      if (mode === "edit") {
        await api(`/api/products/${initial.id}`, { method: "PUT", body: payload });
      } else {
        await api("/api/products", { method: "POST", body: payload });
      }
      router.push("/products");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm text-muted">
          نام محصول
          <input
            className="rounded-xl border border-line bg-elev px-3 py-2 text-white"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>
        <label className="grid gap-2 text-sm text-muted">
          دسته‌بندی
          <select
            className="rounded-xl border border-line bg-elev px-3 py-2 text-white"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {["نگارش", "تصویر", "کدنویسی", "صوت", "سازمانی"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm text-muted">
          آیکون
          <input
            className="rounded-xl border border-line bg-elev px-3 py-2 text-white"
            value={form.icon}
            onChange={(e) => setForm({ ...form, icon: e.target.value })}
          />
        </label>
        <label className="grid gap-2 text-sm text-muted">
          رنگ کاور
          <input
            className="rounded-xl border border-line bg-elev px-3 py-2 text-white"
            value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })}
          />
        </label>
      </div>
      <label className="grid gap-2 text-sm text-muted">
        توضیح کوتاه
        <textarea
          className="min-h-24 rounded-xl border border-line bg-elev px-3 py-2 text-white"
          value={form.blurb}
          onChange={(e) => setForm({ ...form, blurb: e.target.value })}
        />
      </label>
      <label className="grid gap-2 text-sm text-muted">
        امکانات (هر خط یک مورد)
        <textarea
          className="min-h-28 rounded-xl border border-line bg-elev px-3 py-2 text-white"
          value={form.features}
          onChange={(e) => setForm({ ...form, features: e.target.value })}
        />
      </label>
      <div className="rounded-2xl border border-line bg-elev p-4">
        <div className="mb-3 font-bold text-white">پلن‌های لایسنس</div>
        <div className="grid gap-3">
          {form.plans.map((plan, index) => (
            <div key={plan.id} className="grid gap-2 md:grid-cols-4">
              <input
                className="rounded-xl border border-line bg-bg px-3 py-2 text-white"
                value={plan.label}
                onChange={(e) => updatePlan(index, "label", e.target.value)}
              />
              <input
                type="number"
                className="rounded-xl border border-line bg-bg px-3 py-2 text-white"
                value={plan.months}
                onChange={(e) => updatePlan(index, "months", e.target.value)}
              />
              <input
                type="number"
                className="rounded-xl border border-line bg-bg px-3 py-2 text-white md:col-span-2"
                value={plan.price}
                onChange={(e) => updatePlan(index, "price", e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={form.active}
          onChange={(e) => setForm({ ...form, active: e.target.checked })}
        />
        محصول فعال باشد و در فروشگاه دیده شود
      </label>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={saving}
        className="w-fit rounded-xl bg-cyan px-5 py-2.5 font-bold text-bg disabled:opacity-60"
      >
        {saving ? "در حال ذخیره..." : "ذخیره محصول"}
      </button>
    </form>
  );
}
