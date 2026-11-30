"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  HandCoins,
  MapPinned,
  Radar,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource, useInterval } from "@/hooks/useResource";
import {
  PageHeader,
  SectionTitle,
  StatCard,
  SkeletonGrid,
  SkeletonCard,
  Alert,
  EmptyState,
} from "@/components/ui/data-display";
import { StatusPill } from "@/components/ui/status";
import { BarChart } from "@/components/ui/charts";
import RideListItem from "@/components/panel/RideListItem";
import { formatCurrency, formatNumber, humanize, timeAgo } from "@/lib/format";

const ACTIVITY_ICONS = {
  ride: MapPinned,
  driver: Car,
  user: Users,
  topup: CreditCard,
  contact: BadgeCheck,
};

function activityTone(status) {
  if (["completed", "approved", "active", "resolved"].includes(status)) return "success";
  if (["cancelled", "expired", "rejected", "suspended"].includes(status)) return "error";
  if (["pending", "new", "searching"].includes(status)) return "gold";
  return "neutral";
}

export default function AdminDashboardPage() {
  const { account, refresh } = useAuth();
  const { data, loading, error, refresh: reload } = useResource("/api/admin/stats");

  useInterval(() => {
    reload?.({ silent: true });
    refresh?.({ silent: true });
  }, 45000);

  const stats = data?.stats || {};
  const chart = (data?.chart || []).map((day) => ({ ...day, label: day.label, value: day.rides }));
  const commissionChart = (data?.chart || []).map((day) => ({
    ...day,
    label: day.label,
    value: day.commission,
  }));
  const activity = data?.activity || [];
  const recentRides = data?.recentRides || [];
  const commissionPercent = data?.settings?.commissionPercent ?? 10;

  return (
    <div>
      <PageHeader
        eyebrow="Control room"
        title={`Platform overview`}
        description={`Signed in as ${account?.name || "administrator"} · monitor demand, drivers, rides, commission and wallet risk in real time.`}
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => reload()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/verification" className="btn-gold btn-sm">
              <UserCheck size={14} /> Review drivers
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}{" "}
          <button type="button" onClick={() => reload()} className="font-semibold underline">
            Retry
          </button>
        </Alert>
      ) : null}

      {!loading && (stats.pendingDrivers > 0 || stats.pendingTopUps > 0) ? (
        <div className="mb-5 grid gap-3 lg:grid-cols-2">
          {stats.pendingDrivers > 0 ? (
            <Alert tone="gold" title="Driver applications waiting">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <strong>{stats.pendingDrivers}</strong> driver application
                  {stats.pendingDrivers === 1 ? "" : "s"} need document review before they can go online.
                </span>
                <Link href="/admin/verification" className="btn-outline btn-sm">
                  Open queue <ArrowRight size={13} />
                </Link>
              </div>
            </Alert>
          ) : null}
          {stats.pendingTopUps > 0 ? (
            <Alert tone="gold" title="Wallet top-ups waiting">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <strong>{stats.pendingTopUps}</strong> manual transfer
                  {stats.pendingTopUps === 1 ? "" : "s"} need verification before drivers can receive rides.
                </span>
                <Link href="/admin/wallet/topups?status=pending" className="btn-outline btn-sm">
                  Review top-ups <ArrowRight size={13} />
                </Link>
              </div>
            </Alert>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <SkeletonGrid count={8} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Passengers"
            value={formatNumber(stats.users || 0)}
            icon={Users}
            hint="Registered rider accounts"
          />
          <StatCard
            label="Drivers"
            value={formatNumber(stats.drivers || 0)}
            icon={Car}
            hint={`${stats.approvedDrivers || 0} approved · ${stats.pendingDrivers || 0} pending`}
          />
          <StatCard
            label="Online now"
            value={formatNumber(stats.onlineDrivers || 0)}
            icon={Radar}
            tone="success"
            hint="Approved drivers accepting requests"
          />
          <StatCard
            label="Active rides"
            value={formatNumber(stats.activeRides || 0)}
            icon={MapPinned}
            hint={`${stats.totalRides || 0} rides requested all time`}
          />
          <StatCard
            label="Completed rides"
            value={formatNumber(stats.completedRides || 0)}
            icon={CheckCircle2}
            tone="success"
            hint={`${stats.cancelledRides || 0} cancelled or expired`}
          />
          <StatCard
            label="Gross ride value"
            value={formatCurrency(stats.totalRevenue || 0)}
            icon={Banknote}
            hint={`${formatNumber(Math.round(stats.totalDistanceKm || 0))} km travelled`}
          />
          <StatCard
            label="Commission earned"
            value={formatCurrency(stats.totalCommission || 0)}
            icon={HandCoins}
            hint={`${formatCurrency(stats.collectedCommission || 0)} collected · ${formatCurrency(stats.pendingCommission || 0)} pending`}
          />
          <StatCard
            label="Wallet balances"
            value={formatCurrency(stats.walletBalance || 0)}
            icon={Wallet}
            tone="neutral"
            hint={`${formatCurrency(stats.walletTopUps || 0)} lifetime top-ups`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <div className="card-surface p-5">
          <SectionTitle
            title="Ride demand · last 7 days"
            description="Requests created per day across the platform."
            action={<span className="chip">{formatNumber(stats.totalRides || 0)} total</span>}
          />
          {loading ? (
            <div className="skeleton h-52 w-full" />
          ) : (
            <BarChart data={chart} height={210} valueKey="value" labelKey="label" />
          )}
        </div>

        <div className="card-surface p-5">
          <SectionTitle
            title="Commission · last 7 days"
            description={`Platform revenue at a ${commissionPercent}% commission rate.`}
            action={
              <Link href="/admin/commissions" className="text-xs font-semibold text-gold hover:text-gold-light">
                Full report
              </Link>
            }
          />
          {loading ? (
            <div className="skeleton h-52 w-full" />
          ) : (
            <BarChart
              data={commissionChart}
              height={210}
              valueKey="value"
              labelKey="label"
              formatValue={(value) => formatCurrency(value)}
            />
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div>
          <SectionTitle
            title="Recent rides"
            description="Latest passenger requests and their status."
            action={
              <Link href="/admin/rides" className="text-xs font-semibold text-gold hover:text-gold-light">
                All rides
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-3">
              <SkeletonCard rows={3} />
              <SkeletonCard rows={3} />
            </div>
          ) : recentRides.length ? (
            <div className="space-y-3">
              {recentRides.map((ride) => (
                <RideListItem
                  key={ride.id}
                  ride={ride}
                  href={`/admin/rides/${ride.id}`}
                  counterpart="driver"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MapPinned}
              title="No rides yet"
              description="Passenger ride requests will appear here as soon as they are created."
            />
          )}
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <SectionTitle title="Live activity" description="Newest events across rides, people and finance." />
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="skeleton h-14 w-full" />
                ))}
              </div>
            ) : activity.length ? (
              <ul className="space-y-1">
                {activity.slice(0, 9).map((item) => {
                  const Icon = ACTIVITY_ICONS[item.type] || Clock;
                  return (
                    <li key={`${item.type}-${item.id}`}>
                      <Link
                        href={item.link || "/admin"}
                        className="flex items-start gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.04]"
                      >
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-ink-2 text-gold">
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-white">{item.title}</span>
                            <span className="shrink-0 text-[10px] text-muted">{timeAgo(item.at)}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted">{item.detail}</span>
                        </span>
                        <StatusPill tone={activityTone(item.status)} dot={false}>
                          {humanize(item.status || "")}
                        </StatusPill>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-center text-xs text-muted">No platform activity yet.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <h3 className="font-display text-base font-semibold text-white">Operations shortcuts</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/admin/drivers" className="btn-dark btn-sm">
                <Car size={13} /> Drivers
              </Link>
              <Link href="/admin/rides" className="btn-dark btn-sm">
                <MapPinned size={13} /> Rides
              </Link>
              <Link href="/admin/wallet/topups" className="btn-dark btn-sm">
                <CreditCard size={13} /> Top-ups
              </Link>
              <Link href="/admin/commissions" className="btn-dark btn-sm">
                <TrendingUp size={13} /> Commission
              </Link>
              <Link href="/admin/contacts" className="btn-dark btn-sm">
                <BadgeCheck size={13} /> Messages
              </Link>
              <Link href="/admin/settings" className="btn-dark btn-sm">
                <ShieldAlert size={13} /> Settings
              </Link>
            </div>
            <Link href="/admin/commissions" className="btn-gold btn-sm mt-3 w-full">
              Commission report <ArrowUpRight size={13} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
