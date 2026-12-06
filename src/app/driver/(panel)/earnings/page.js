"use client";

import Link from "next/link";
import {
  Banknote,
  CalendarDays,
  Car,
  HandCoins,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, StatCard, SkeletonGrid, Alert, EmptyState } from "@/components/ui/data-display";
import { BarChart } from "@/components/ui/charts";
import RideListItem from "@/components/panel/RideListItem";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "lifetime", label: "Lifetime" },
];

export default function DriverEarningsPage() {
  const { data, loading, error, refresh } = useResource("/api/driver/earnings");
  const summary = data?.summary || {};
  const chart = (data?.chart || []).map((day) => ({ ...day, value: day.earning }));
  const recent = data?.recentRides || [];
  const commissions = data?.commissions || [];
  const wallet = data?.wallet || {};

  return (
    <div>
      <PageHeader
        eyebrow="Money"
        title="Earnings & commission"
        description="Daily, weekly, monthly and lifetime earnings with every commission deduction."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/driver/wallet" className="btn-gold btn-sm">
              <Wallet size={14} /> Wallet
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Today"
            value={formatCurrency(summary.today?.earning || 0)}
            icon={TrendingUp}
            tone="success"
            hint={`${summary.today?.rides || 0} rides · ${formatCurrency(summary.today?.commission || 0)} commission`}
          />
          <StatCard
            label="This week"
            value={formatCurrency(summary.week?.earning || 0)}
            icon={CalendarDays}
            hint={`${summary.week?.rides || 0} rides`}
          />
          <StatCard
            label="This month"
            value={formatCurrency(summary.month?.earning || 0)}
            icon={HandCoins}
            hint={`${formatCurrency(summary.month?.commission || 0)} commission`}
          />
          <StatCard
            label="Lifetime"
            value={formatCurrency(summary.lifetime?.earning || 0)}
            icon={Car}
            tone="neutral"
            hint={`${formatNumber(summary.lifetime?.rides || 0)} completed rides`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <div className="card-surface p-5">
            <SectionTitle title="Last 7 days" description="Your net earning per day after commission." />
            {loading ? <div className="skeleton h-48 w-full" /> : <BarChart data={chart} height={210} />}
          </div>

          <div>
            <SectionTitle
              title="Commission breakdown"
              description="Latest commission records settled from your wallet."
              action={
                <Link href="/driver/wallet" className="text-xs font-semibold text-gold hover:text-gold-dark">
                  Open ledger
                </Link>
              }
            />
            {loading ? (
              <div className="skeleton h-40 w-full" />
            ) : commissions.length ? (
              <div className="overflow-hidden rounded-xl border border-line">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-xs">
                    <thead className="bg-ink-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-4 py-3">Ride</th>
                        <th className="px-4 py-3">Fare</th>
                        <th className="px-4 py-3">Rate</th>
                        <th className="px-4 py-3">Commission</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {commissions.map((record) => (
                        <tr key={record.id} className="bg-card/60 hover:bg-ink-2/60">
                          <td className="px-4 py-3 font-mono text-[11px] text-gold">
                            {record.ride ? record.ride.slice(-6).toUpperCase() : "—"}
                          </td>
                          <td className="px-4 py-3 text-strong">{formatCurrency(record.fare)}</td>
                          <td className="px-4 py-3 text-muted">{record.rate}%</td>
                          <td className="px-4 py-3 font-semibold text-gold">−{formatCurrency(record.commissionAmount)}</td>
                          <td className="px-4 py-3">
                            <span className={`chip ${record.status === "settled" ? "chip-success" : "chip-gold"}`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-muted">{formatDate(record.completedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={HandCoins}
                title="No commission records yet"
                description="Commission is recorded when you complete your first ride."
              />
            )}
          </div>

          <div>
            <SectionTitle title="Recent completed rides" description="Your latest trips." />
            {loading ? (
              <div className="skeleton h-28 w-full" />
            ) : recent.length ? (
              <div className="space-y-3">
                {recent.map((ride) => (
                  <RideListItem
                    key={ride.id}
                    ride={ride}
                    href={`/driver/ride/${ride.id}`}
                    counterpart="passenger"
                    actions={<span className="chip-success">+{formatCurrency(ride.driverEarning || 0)}</span>}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Car}
                title="No completed rides"
                description="Accept requests to start building your earnings history."
                action={
                  <Link href="/driver/requests" className="btn-gold btn-sm">
                    Find requests
                  </Link>
                }
              />
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="font-display text-base font-semibold text-strong">All-time summary</h3>
            <dl className="mt-4 space-y-3 text-xs">
              {RANGES.map((range) => (
                <div key={range.key} className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{range.label}</dt>
                  <dd className="font-semibold text-strong">
                    {formatCurrency(summary[range.key]?.earning || 0)}
                    <span className="ml-1 font-normal text-muted">· {summary[range.key]?.rides || 0} rides</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Wallet size={16} className="text-gold" /> Wallet snapshot
            </h3>
            <div className="mt-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Available balance</p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-gold">
                {formatCurrency(wallet.balance || 0)}
              </p>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Pending commission</dt>
                <dd className="font-semibold text-strong">{formatCurrency(wallet.pendingCommission || 0)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Lifetime commission</dt>
                <dd className="font-semibold text-strong">{formatCurrency(wallet.totalCommission || 0)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Total top-ups</dt>
                <dd className="font-semibold text-strong">{formatCurrency(wallet.totalTopUps || 0)}</dd>
              </div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/driver/wallet" className="btn-dark btn-sm">
                Ledger
              </Link>
              <Link href="/driver/top-ups" className="btn-outline btn-sm">
                <Banknote size={13} /> Top up
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="font-semibold text-strong">How earnings work</p>
            <p className="mt-1">
              You collect the full fare in cash. RYDORA deducts a flat 10% commission from your wallet, so your net
              earning is fare minus commission.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
