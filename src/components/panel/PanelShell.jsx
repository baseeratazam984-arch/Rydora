"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  ExternalLink,
  Loader2,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import Avatar from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/providers/AuthProvider";
import { useSocket, useSocketEvent } from "@/hooks/useSocket";
import { api, errorMessage } from "@/lib/client";
import { ROLE_META } from "./nav";

function NavLink({ item, pathname, onNavigate, unread }) {
  const active = item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;
  const count = item.badgeKey === "notifications" ? unread : item.badge;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-gold/12 text-gold-light ring-1 ring-inset ring-gold/25"
          : "text-muted hover:bg-white/[0.04] hover:text-white"
      }`}
    >
      <Icon size={17} className={active ? "text-gold" : "text-muted group-hover:text-white"} />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {count ? (
        <span className="rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-[#141008]">
          {count > 99 ? "99+" : count}
        </span>
      ) : active ? (
        <ChevronRight size={14} className="text-gold/70" />
      ) : null}
    </Link>
  );
}

export default function PanelShell({ role, nav = [], groups = null, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { account, wallet, unread, refresh } = useAuth();
  const meta = ROLE_META[role] || ROLE_META.user;
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(unread || 0);
  const [signingOut, setSigningOut] = useState(false);

  const { socket, connected } = useSocket(role);

  useEffect(() => {
    setUnreadCount(unread || 0);
  }, [unread]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useSocketEvent(socket, "notification", (payload) => {
    setUnreadCount((current) => current + 1);
    toast.info(payload?.body || "You have a new update.", payload?.title || "New notification");
  });

  useSocketEvent(socket, "account:updated", () => {
    refresh?.({ silent: true });
  });

  useSocketEvent(socket, "wallet:updated", (payload) => {
    if (payload?.message) toast.info(payload.message, "Wallet updated");
    refresh?.({ silent: true });
  });

  const renderedGroups = useMemo(() => {
    if (groups?.length) return groups;
    return [{ label: null, items: nav }];
  }, [groups, nav]);

  async function signOut() {
    setSigningOut(true);
    try {
      await api("/api/auth/logout", { method: "POST", body: { role } });
      router.replace(meta.loginPath);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-3 border-b border-line px-4">
        <Link href={meta.homeHref} aria-label="RYDORA panel home" onClick={() => setOpen(false)}>
          <Logo size={32} />
        </Link>
        <span className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold">
          {meta.label}
        </span>
      </div>

      <nav className="scroll-area flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {renderedGroups.map((group, index) => (
          <div key={group.label || `group-${index}`}>
            {group.label ? (
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted/60">
                {group.label}
              </p>
            ) : null}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  unread={unreadCount}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className="mb-2 flex items-center gap-2 px-2 text-[11px] text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-success" : "bg-muted"}`} />
          {connected ? "Live updates connected" : "Reconnecting…"}
        </div>
        <div className="rounded-xl border border-line bg-ink-2 p-3">
          <div className="flex items-center gap-2.5">
            <Avatar src={account?.profileImage} name={account?.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{account?.name}</p>
              <p className="truncate text-[11px] text-muted">{account?.email}</p>
            </div>
          </div>
          {role === "driver" && wallet ? (
            <p className="mt-2.5 flex items-center justify-between rounded-lg bg-gold/[0.07] px-2.5 py-1.5 text-[11px] text-muted">
              Wallet <span className="font-semibold text-gold">Rs {Number(wallet.balance || 0).toLocaleString()}</span>
            </p>
          ) : null}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Link
              href={meta.publicHref}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[11px] font-semibold text-muted transition hover:border-gold/40 hover:text-gold"
            >
              <ExternalLink size={12} /> Site
            </Link>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[11px] font-semibold text-muted transition hover:border-error/40 hover:text-error"
            >
              {signingOut ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />} Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] border-r border-line bg-ink-2 lg:block">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="animate-slide-in absolute inset-y-0 left-0 w-[86%] max-w-[300px] border-r border-line bg-ink-2">
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded-lg border border-line p-2 text-muted transition hover:text-white lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={19} />
              </button>
              <div className="lg:hidden">
                <Logo size={28} withWordmark={false} />
              </div>
              <p className="hidden text-sm font-semibold text-white sm:block">
                {meta.accent}
                <span className="ml-2 text-xs font-normal text-muted">
                  {account?.name ? `· ${account.name}` : ""}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              {role !== "admin" ? (
                <Link
                  href={meta.notifHref}
                  className="relative rounded-lg border border-line p-2 text-muted transition hover:border-gold/40 hover:text-gold"
                  aria-label="Notifications"
                >
                  <Bell size={17} />
                  {unreadCount ? (
                    <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] font-bold text-[#141008]">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
              ) : null}
              <Link
                href={role === "admin" ? "/admin" : role === "driver" ? "/driver/profile" : "/app/profile"}
                className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5 transition hover:border-gold/40"
              >
                <Avatar src={account?.profileImage} name={account?.name} size="xs" />
                <span className="hidden max-w-[8rem] truncate text-xs font-semibold text-white sm:block">
                  {account?.name?.split(" ")[0]}
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
