"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@licenseyar.ir");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/auth/login", { method: "POST", body: { email, password } });
      setToken(data.token);
      router.replace("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl border border-line bg-elev p-8">
        <div className="mb-6">
          <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-cyan font-black text-bg">AI</div>
          <h1 className="text-2xl font-extrabold">ورود به پنل مدیریت</h1>
          <p className="mt-2 text-sm text-muted">برای مدیریت محصولات، سفارش‌ها و لایسنس‌ها وارد شوید.</p>
        </div>
        <label className="mb-4 grid gap-2 text-sm text-muted">
          ایمیل
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-line bg-bg px-3 py-2 text-white"
            required
          />
        </label>
        <label className="mb-4 grid gap-2 text-sm text-muted">
          رمز عبور
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-line bg-bg px-3 py-2 text-white"
            required
          />
        </label>
        {error ? <p className="mb-4 text-sm text-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-cyan py-2.5 font-bold text-bg disabled:opacity-60"
        >
          {loading ? "در حال ورود..." : "ورود"}
        </button>
      </form>
    </div>
  );
}
