"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { setToken } from "@/lib/api";

const LINKS = [
  { href: "/", label: "داشبورد" },
  { href: "/products", label: "محصولات" },
  { href: "/orders", label: "سفارش‌ها" },
  { href: "/licenses", label: "لایسنس‌ها" },
  { href: "/customers", label: "مشتریان" }
];

export default function AppShell({ title, action, children }) {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    setToken(null);
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-bg text-white">
      <aside className="fixed inset-y-0 right-0 w-64 border-l border-line bg-elev p-5">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan text-sm font-black text-bg">
            AI
          </span>
          <div>
            <div className="font-extrabold">لایسنس‌یار</div>
            <div className="text-xs text-muted">پنل مدیریت</div>
          </div>
        </div>
        <nav className="grid gap-1">
          {LINKS.map((link) => {
            const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2.5 text-sm font-bold ${
                  active ? "bg-cyan text-bg" : "text-muted hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={logout}
          className="mt-8 w-full rounded-xl border border-line px-3 py-2 text-sm text-muted hover:bg-white/5"
        >
          خروج
        </button>
      </aside>
      <main className="mr-64 p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {action}
        </div>
        {children}
      </main>
    </div>
  );
}
