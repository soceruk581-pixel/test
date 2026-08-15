"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, setToken } from "@/lib/api";

export default function AuthGuard({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function boot() {
      if (!getToken()) {
        router.replace("/login");
        return;
      }
      try {
        await api("/api/auth/me");
        setReady(true);
      } catch {
        setToken(null);
        router.replace("/login");
      }
    }
    boot();
  }, [router]);

  if (!ready) {
    return <div className="grid min-h-screen place-items-center bg-bg text-muted">در حال ورود به پنل...</div>;
  }

  return children;
}
