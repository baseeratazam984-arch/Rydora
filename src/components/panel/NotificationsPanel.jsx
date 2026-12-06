"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Car,
  CheckCheck,
  CheckCircle2,
  Clock,
  HandCoins,
  Loader2,
  Shield,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useResource } from "@/hooks/useResource";
import { useToast } from "@/components/ui/toast";
import { EmptyState, SkeletonCard } from "@/components/ui/data-display";
import { timeAgo } from "@/lib/format";

const ICONS = {
  ride_request: Car,
  ride_confirmed: CheckCircle2,
  ride_offer: HandCoins,
  review: Star,
  wallet: Wallet,
  topup: Wallet,
  commission: HandCoins,
  account_status: Shield,
  driver_verification: Shield,
  driver_documents: Shield,
  ride_expired: Clock,
  ride_cancelled: XCircle,
};

function iconFor(notification) {
  if (notification.type?.startsWith("ride_")) {
    return ICONS[notification.type] || Car;
  }
  return ICONS[notification.type] || Bell;
}

export default function NotificationsPanel({ role, endpoint, emptyAction = null }) {
  const toast = useToast();
  const path = endpoint || `/api/notifications?role=${role}`;
  const { data, loading, error, refresh, setData } = useResource(path);
  const [marking, setMarking] = useState(false);

  const notifications = data?.notifications || [];
  const unread = data?.unread || 0;

  const grouped = useMemo(() => notifications, [notifications]);

  async function markAll() {
    setMarking(true);
    try {
      await api(`/api/notifications?role=${role}`, { method: "PATCH" });
      setData((current) => ({
        ...(current || {}),
        unread: 0,
        notifications: (current?.notifications || []).map((item) => ({
          ...item,
          readAt: item.readAt || new Date().toISOString(),
        })),
      }));
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMarking(false);
    }
  }

  async function markOne(notification) {
    if (notification.readAt) return;
    try {
      await api(`/api/notifications/${notification.id}?role=${role}`, { method: "PATCH" });
      setData((current) => ({
        ...(current || {}),
        unread: Math.max(0, (current?.unread || 0) - 1),
        notifications: (current?.notifications || []).map((item) =>
          item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item,
        ),
      }));
    } catch {
      // Navigation still works even if the read receipt fails.
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonCard key={index} rows={2} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-surface p-6 text-sm text-error">
        {error}{" "}
        <button type="button" onClick={() => refresh()} className="font-semibold underline">
          Retry
        </button>
      </div>
    );
  }

  if (!grouped.length) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        description="Ride updates, offers, wallet activity and account notices will appear here."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {unread ? `${unread} unread` : "You are all caught up"} · {notifications.length} total
        </p>
        <button
          type="button"
          onClick={markAll}
          disabled={marking || !unread}
          className="btn-dark btn-sm"
        >
          {marking ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
          Mark all read
        </button>
      </div>

      <div className="space-y-2.5">
        {grouped.map((notification) => {
          const Icon = iconFor(notification);
          const content = (
            <div
              className={`card-surface flex items-start gap-3 p-4 transition hover:border-gold/40 ${
                notification.readAt ? "" : "border-gold/25 bg-gold/[0.04]"
              }`}
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${
                  notification.readAt
                    ? "border-line bg-ink-2 text-muted"
                    : "border-gold/25 bg-gold/10 text-gold"
                }`}
              >
                <Icon size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-strong">{notification.title}</p>
                  {!notification.readAt ? (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                  ) : null}
                </div>
                {notification.body ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{notification.body}</p>
                ) : null}
                <p className="mt-1.5 text-[11px] text-muted/70">{timeAgo(notification.createdAt)}</p>
              </div>
            </div>
          );

          return notification.link ? (
            <Link
              key={notification.id}
              href={notification.link}
              onClick={() => markOne(notification)}
              className="block"
            >
              {content}
            </Link>
          ) : (
            <button
              key={notification.id}
              type="button"
              onClick={() => markOne(notification)}
              className="block w-full text-left"
            >
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
