"use client";

import Link from "next/link";
import {
  ArrowRight,
  Car,
  Clock,
  FileCheck2,
  HandCoins,
  Radar,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource, useInterval } from "@/hooks/useResource";
import { PageHeader, SectionTitle, StatCard, SkeletonGrid, Alert, EmptyState } from "@/components/ui/data-display";
import { OnlinePill, VerificationPill } from "@/components/ui/status";
import { BarChart } from "@/components/ui/charts";
import AvailabilityToggle from "@/components/driver/AvailabilityToggle";
import RideListItem from "@/components/panel/RideListItem";
import RideMap from "@/components/maps/RideMap";
import { formatCurrency, formatDistance } from "@/lib/format";

export default function DriverDashboardPage() {
  const { account, wallet, data, refresh } = useAuth();
  const earnings = useResource("/api/driver/earnings");
  const requests = useResource("/api/driver/requests", {
    enabled: Boolean(account?.isOnline) && account?.verificationStatus === "approved",
    silent: true,
  });

  useInterval(() => {
    refresh?.({ silent: true });
    earnings.refresh?.({ silent: true });
    requests.refresh?.({ silent: true });
  }, 30000);

  const summary = earnings.data?.summary || {};
  const chart = (earnings.data?.chart || []).map((day) => ({
    ...day,
    label: day.label,
    value: day.earning,
  }));
  const recent = earnings.data?.recentRides || [];
  const activeRide = account?.activeRide || null;
  const pendingRequests = requests.data?.rides?.length || 0;
  const blocked = requests.data?.blocked;

  return (
    <div>
      <PageHeader
        eyebrow="Driver dashboard"
        title={`Welcome back, ${account?.name?.split(" ")[0] || "partner"}`}
        description="Track your availability, active trips, earnings and wallet at a glance."
        actions={
          <>
            <OnlinePill online={account?.isOnline} />
            <Link href="/driver/requests" className="btn-gold btn-sm">
              <Radar size={14} /> Ride requests
            </Link>
          </>
        }
      />

      {account?.status === "suspended" ? (
        <Alert tone="error" title="Account suspended" className="mb-5">
          Your driver account is suspended. Contact RYDORA support to resolve this before going online.
        </Alert>
      ) : null}

      {account?.verificationStatus !== "approved" ? (
        <Alert tone="gold" title="Verification required" className="mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Your documents are <strong>{account?.verificationStatus || "pending"}</strong>. You cannot receive
              ride requests until an administrator approves them.
            </span>
            <Link href="/driver/verification" className="btn-outline btn-sm">
              <FileCheck2 size={14} /> Manage documents
            </Link>
          </div>
        </Alert>
      ) : null}

      {activeRide ? (
        <div className="mb-6 overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/[0.09] via-card to-card">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip-gold">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" /> Active ride
                </span>
                <span className="chip">{activeRide.rideNumber}</span>
                <span className="chip-success">{activeRide.status.replace(/_/g, " ")}</span>
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold text-strong">
                {activeRide.passenger?.name || "Passenger"} is waiting
              </h2>
              <p className="mt-1 text-sm text-muted">
                {activeRide.pickup?.label || "Pickup"} → {activeRide.destination?.label || "Destination"}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Fare</p>
                  <p className="mt-0.5 text-sm font-semibold text-gold">
                    {formatCurrency(activeRide.agreedFare || activeRide.offeredFare)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Distance</p>
                  <p className="mt-0.5 text-sm font-semibold text-strong">{formatDistance(activeRide.distanceKm)}</p>
                </div>
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Your earning</p>
                  <p className="mt-0.5 text-sm font-semibold text-success">
                    {formatCurrency(activeRide.driverEarning ?? (activeRide.agreedFare || 0) * 0.9)}
                  </p>
                </div>
              </div>
              <Link href={`/driver/ride/${activeRide.id}`} className="btn-gold btn-sm mt-4">
                Open active ride <ArrowRight size={14} />
              </Link>
            </div>
            <div className="min-h-[220px] border-t border-line/70 lg:border-l lg:border-t-0">
              <RideMap ride={activeRide} height={260} className="h-full rounded-none border-0" />
            </div>
          </div>
        </div>
      ) : null}

      {earnings.loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Today's earnings"
            value={formatCurrency(summary.today?.earning || 0)}
            icon={TrendingUp}
            tone="success"
            hint={`${summary.today?.rides || 0} completed rides`}
          />
          <StatCard
            label="This week"
            value={formatCurrency(summary.week?.earning || 0)}
            icon={HandCoins}
            hint={`${summary.week?.rides || 0} rides`}
          />
          <StatCard
            label="Wallet balance"
            value={formatCurrency(wallet?.balance || 0)}
            icon={Wallet}
            hint={`${formatCurrency(wallet?.pendingCommission || 0)} pending commission`}
          />
          <StatCard
            label="Lifetime earnings"
            value={formatCurrency(summary.lifetime?.earning || 0)}
            icon={Car}
            tone="neutral"
            hint={`${summary.lifetime?.rides || 0} total rides`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <div className="card-surface p-5">
            <SectionTitle
              title="Earnings · last 7 days"
              description="Your share after platform commission."
              action={
                <Link href="/driver/earnings" className="text-xs font-semibold text-gold hover:text-gold-dark">
                  Full report
                </Link>
              }
            />
            {earnings.loading ? (
              <div className="skeleton h-48 w-full" />
            ) : (
              <BarChart data={chart} valueKey="value" labelKey="label" height={200} />
            )}
          </div>

          <div>
            <SectionTitle
              title="Recent completed rides"
              description="Your latest trips and what you earned."
              action={
                <Link href="/driver/history" className="text-xs font-semibold text-gold hover:text-gold-dark">
                  Ride history
                </Link>
              }
            />
            {earnings.loading ? (
              <div className="space-y-3">
                <div className="skeleton h-28 w-full" />
                <div className="skeleton h-28 w-full" />
              </div>
            ) : recent.length ? (
              <div className="space-y-3">
                {recent.slice(0, 3).map((ride) => (
                  <RideListItem
                    key={ride.id}
                    ride={ride}
                    href={`/driver/ride/${ride.id}`}
                    counterpart="passenger"
                    actions={
                      <span className="chip-success">
                        +{formatCurrency(ride.driverEarning || 0)}
                      </span>
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Car}
                title="No completed rides yet"
                description="Go online and accept your first request to start earning."
                action={
                  <Link href="/driver/requests" className="btn-gold btn-sm">
                    <Radar size={14} /> Find requests
                  </Link>
                }
              />
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <AvailabilityToggle
            onChanged={() => {
              refresh?.({ silent: true });
              requests.refresh?.({ silent: true });
            }}
          />

          {account?.isOnline && !activeRide ? (
            <div className="card-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
                  <Radar size={16} className="text-gold" /> Nearby requests
                </h3>
                <span className="chip-gold">{pendingRequests}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {blocked
                  ? requests.data?.reason
                  : pendingRequests
                    ? `${pendingRequests} passenger${pendingRequests === 1 ? "" : "s"} waiting for a driver near you.`
                    : "No matching requests right now. Stay online and we will alert you."}
              </p>
              <Link href="/driver/requests" className="btn-outline btn-sm mt-3 w-full">
                View requests <ArrowRight size={13} />
              </Link>
            </div>
          ) : null}

          <div className="card-surface p-5">
            <h3 className="font-display text-base font-semibold text-strong">Account status</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Verification</dt>
                <dd><VerificationPill status={account?.verificationStatus} /></dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Completed rides</dt>
                <dd className="font-semibold text-strong">{account?.completedRides || 0}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Cancelled</dt>
                <dd className="font-semibold text-strong">{account?.cancelledRides || 0}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Total commission</dt>
                <dd className="font-semibold text-gold">{formatCurrency(data?.stats?.totalCommission || wallet?.totalCommission || 0)}</dd>
              </div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/driver/wallet" className="btn-dark btn-sm">
                <Wallet size={13} /> Wallet
              </Link>
              <Link href="/driver/profile" className="btn-dark btn-sm">
                <FileCheck2 size={13} /> Profile
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-strong">
              <ShieldAlert size={13} className="text-gold" /> Commission policy
            </p>
            <p className="mt-1">
              RYDORA charges a flat 10% commission on completed fares. You collect cash directly and commission is
              deducted from your wallet. Keep a positive balance to stay eligible for requests.
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-muted">
              <Clock size={12} /> Wallet restrictions are managed by platform rules.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
