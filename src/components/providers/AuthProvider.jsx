"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useResource } from "@/hooks/useResource";

const AuthContext = createContext(null);

export function AuthProvider({ role, endpoint, loginPath, children }) {
  const router = useRouter();
  const { data, loading, error, refresh, setData } = useResource(endpoint, {
    initial: null,
  });

  const account = data?.account || null;
  const wallet = data?.wallet || null;

  useEffect(() => {
    if (!loading && !account) {
      router.replace(loginPath || "/login");
    }
  }, [loading, account, router, loginPath]);

  const value = useMemo(
    () => ({
      role,
      loading,
      error,
      account,
      wallet,
      data,
      authenticated: Boolean(account),
      unread: data?.unreadNotifications ?? data?.unread ?? 0,
      refresh,
      setAccount: (next) => setData((current) => ({ ...(current || {}), account: next })),
    }),
    [role, loading, error, account, wallet, data, refresh, setData],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function AuthGate({ children, label = "Checking your session…" }) {
  const { loading, account } = useAuth();
  if (loading || !account) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />
        <p className="text-sm">{label}</p>
      </div>
    );
  }
  return children;
}
