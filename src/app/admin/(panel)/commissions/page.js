"use client";

import { useState } from "react";
import Link from "next/link";
import { Car, HandCoins, MapPinned, TrendingUp } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import {
  PageHeader,
  SectionTitle,
  StatCard,
  SkeletonGrid,
  SkeletonCard,
  Alert,
  EmptyState,
} from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { StatusPill } from "@/components/ui/status";
import { BarChart } from "@/components/ui/charts";
import Avatar from "@/components/ui/avatar";
import { formatCurrency, formatNumber, humanize } from "@/lib/format";

const RANGES = [
  { value: "daily", label: "Daily · 30 days" },
  { value: "weekly", label: "Weekly · 12 weeks" },
  { value: "monthly", label: "Monthly · 12 months" },
  { value: "yearly", label: "Yearly · 5 years" },
];

function shortLabel(key, range) {
  if (!key) return "";
  if (range === "yearly") return key;
  if (range === "monthly") {
    const [year, month] = key.split("-");
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleDateString("en-PK", { month: "short", year: "2-digit" });
  }
  const [year, month, day] = key.split("-");
  if (range === "weekly") {
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return date.toLocaleDateString("en-PK", { day: "numeric", month: "short" });
  }
  return `${day}/${month}`;
}

export default function AdminCommissionsPage() {
  const [range, setRange] = useState("monthly");
  const { data, loading, error, refresh } = useResource(`/api/admin/commissions?range=${range}`);

  const lifetime = data?.lifetime || {};
  const rangeTotals = data?.rangeTotals || {};
  const byDriver = data?.byDriver || [];
  const recent = data?.recent || [];
  const driverCount = data?.driverCount || 0;
  const series = (data?.series || []).map((item) => ({
    ...item,
    label: shortLabel(item.label, range),
    commissionValue: item.commission,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Commission reports"
        description="Track platform commission across daily, weekly, monthly and lifetime windows, with per-driver breakdowns."
        actions={
          <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
            Refresh
          </button>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}{" "}
          <button type="button" onClick={() => refresh()} className="font-semibold underline">
            Retry
          </button>
        </Alert>
      ) : null}

      <div className="mb-5">
        <Tabs tabs={RANGES} value={range} onChange={setRange} size="sm" />
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Commission in range"
            value={formatCurrency(rangeTotals.commission || 0)}
            icon={HandCoins}
            hint={`${formatNumber(rangeTotals.rides || 0)} completed rides`}
          />
          <StatCard
            label="Collected in range"
            value={formatCurrency(rangeTotals.collected || 0)}
            icon={TrendingUp}
            tone="success"
            hint={`${formatCurrency(rangeTotals.pending || 0)} still pending`}
          />
          <StatCard
            label="Driver earnings in range"
            value={formatCurrency(rangeTotals.earning || 0)}
            icon={Car}
            hint={`${formatCurrency(rangeTotals.fare || 0)} gross fares`}
          />
          <StatCard
            label="Lifetime commission"
            value={formatCurrency(lifetime.commission || 0)}
            icon={MapPinned}
            hint={`${formatNumber(lifetime.rides || 0)} rides · ${driverCount} drivers`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="card-surface p-5">
          <SectionTitle
            title="Commission trend"
            description="Platform commission recorded per period."
            action={<span className="chip-gold">{formatCurrency(rangeTotals.commission || 0)}</span>}
          />
          {loading ? (
            <div className="skeleton h-56 w-full" />
          ) : series.length ? (
            <BarChart
              data={series}
              valueKey="commissionValue"
              labelKey="label"
              height={230}
              formatValue={(value) => formatCurrency(value)}
            />
          ) : (
            <p className="py-10 text-center text-xs text-muted">
              No commission recorded in this range yet.
            </p>
          )}
        </div>

        <div className="card-surface p-5">
          <SectionTitle title="Range summary" description="Commission health for the selected window." />
          {loading ? (
            <SkeletonCard rows={5} />
          ) : (
            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Gross fares</dt>
                <dd className="font-semibold text-white">{formatCurrency(rangeTotals.fare || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Commission earned</dt>
                <dd className="font-semibold text-gold">{formatCurrency(rangeTotals.commission || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Collected from wallets</dt>
                <dd className="font-semibold text-success">{formatCurrency(rangeTotals.collected || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Pending commission debt</dt>
                <dd className="font-semibold text-error">{formatCurrency(rangeTotals.pending || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Driver earnings</dt>
                <dd className="font-semibold text-white">{formatCurrency(rangeTotals.earning || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <dt className="text-muted">Rides completed</dt>
                <dd className="font-semibold text-white">{formatNumber(rangeTotals.rides || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Avg. commission / ride</dt>
                <dd className="font-semibold text-gold">
                  {formatCurrency(
                    rangeTotals.rides ? (rangeTotals.commission || 0) / rangeTotals.rides : 0,
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <div className="card-surface overflow-hidden">
          <div className="border-b border-line p-5">
            <SectionTitle
              title="Top drivers by commission"
              description="Lifetime commission contribution per driver."
              className="mb-0"
            />
          </div>
          {loading ? (
            <div className="p-5">
              <SkeletonCard rows={6} />
            </div>
          ) : byDriver.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-ink-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-4 py-3">Driver</th>
                    <th className="px-4 py-3">Rides</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Earnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {byDriver.map((item) => (
                    <tr key={item.driver?.id || item.driver?._id} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/drivers/${item.driver?.id || item.driver?._id}`}
                          className="flex items-center gap-2 font-semibold text-white hover:text-gold"
                        >
                          <Avatar
                            src={item.driver?.profileImage}
                            name={item.driver?.name || "Driver"}
                            size="xs"
                          />
                          <span className="max-w-[9rem] truncate">{item.driver?.name || "Driver"}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted">{formatNumber(item.rides || 0)}</td>
                      <td className="px-4 py-3 font-semibold text-gold">{formatCurrency(item.commission || 0)}</td>
                      <td className="px-4 py-3 text-error">{formatCurrency(item.pending || 0)}</td>
                      <td className="px-4 py-3 text-white">{formatCurrency(item.earning || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-xs text-muted">No driver commission records yet.</p>
          )}
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-line p-5">
            <SectionTitle
              title="Recent commission records"
              description="Latest completed rides and the commission they generated."
              className="mb-0"
            />
          </div>
          {loading ? (
            <div className="p-5">
              <SkeletonCard rows={6} />
            </div>
          ) : recent.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-ink-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-4 py-3">Ride</th>
                    <th className="px-4 py-3">Driver</th>
                    <th className="px-4 py-3">Fare</th>
                    <th className="px-4 py-3">Rate</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((record) => (
                    <tr key={record.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        {record.ride ? (
                          <Link
                            href={`/admin/rides/${record.ride}`}
                            className="font-mono text-[11px] font-semibold text-gold hover:text-gold-light"
                          >
                            {String(record.ride).slice(-6).toUpperCase()}
                          </Link>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/drivers/${record.driver?.id}`}
                          className="max-w-[9rem] truncate text-white hover:text-gold"
                        >
                          {record.driver?.name || "Driver"}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-white">{formatCurrency(record.fare)}</td>
                      <td className="px-4 py-3 text-muted">{record.rate}%</td>
                      <td className="px-4 py-3 font-semibold text-gold">
                        {formatCurrency(record.commissionAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill tone={record.status === "settled" ? "success" : "gold"}>
                          {humanize(record.status)}
                        </StatusPill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={HandCoins}
              title="No commission records"
              description="Commission is recorded automatically when a ride is completed."
              className="rounded-none border-0 bg-transparent"
            />
          )}
        </div>
      </div>
    </div>
  );
}
