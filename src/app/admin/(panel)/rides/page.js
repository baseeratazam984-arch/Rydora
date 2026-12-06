"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPinned, Search } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import RideListItem from "@/components/panel/RideListItem";
import { formatCurrency, formatNumber } from "@/lib/format";

const TABS = [
  { value: "all", label: "All" },
  { value: "searching", label: "Searching" },
  { value: "accepted", label: "Accepted" },
  { value: "arriving", label: "Arriving" },
  { value: "arrived", label: "Arrived" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

const PAGE_SIZE = 12;

export default function AdminRidesPage() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (status !== "all") params.set("status", status);
  if (query) params.set("q", query);

  const { data, loading, error, refresh } = useResource(`/api/admin/rides?${params.toString()}`);
  const rides = data?.rides || [];
  const total = data?.total || 0;
  const counts = data?.counts || {};
  const activeCount =
    (counts.searching || 0) + (counts.accepted || 0) + (counts.arriving || 0) + (counts.arrived || 0) + (counts.in_progress || 0);
  const completedValue = rides
    .filter((ride) => ride.status === "completed")
    .reduce((sum, ride) => sum + Number(ride.agreedFare || 0), 0);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Rides"
        description="Every ride request with passenger, assigned driver, fare, commission and lifecycle status."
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

      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Total requests</p>
          <p className="mt-1 font-display text-lg font-semibold text-strong">{formatNumber(countsTotal(counts))}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Active now</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{activeCount}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Completed</p>
          <p className="mt-1 font-display text-lg font-semibold text-success">{formatNumber(counts.completed || 0)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Completed fare in view</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{formatCurrency(completedValue)}</p>
        </div>
      </div>

      <div className="mb-5 space-y-3">
        <Tabs
          tabs={TABS.map((tab) => ({
            ...tab,
            count: tab.value === "all" ? undefined : counts[tab.value],
          }))}
          value={status}
          onChange={changeStatus}
          size="sm"
        />
        <form onSubmit={search} className="flex gap-2 sm:w-96">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search by ride number"
              className="input-base py-2.5 pl-9 text-sm"
              aria-label="Search rides"
            />
          </div>
          <button type="submit" className="btn-gold btn-sm">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} rows={3} />
          ))}
        </div>
      ) : rides.length ? (
        <div className="space-y-3">
          {rides.map((ride) => (
            <RideListItem
              key={ride.id}
              ride={ride}
              href={`/admin/rides/${ride.id}`}
              counterpart="driver"
              actions={
                ride.commissionAmount ? (
                  <span className="chip-gold">−{formatCurrency(ride.commissionAmount)}</span>
                ) : null
              }
            />
          ))}
          <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
            <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} className="border-t-0" />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={MapPinned}
          title={query ? "No rides match that ride number" : "No rides in this filter"}
          description={
            query
              ? "Check the ride number and try again."
              : "Ride requests will appear here as soon as passengers book."
          }
          action={
            <Link href="/admin/rides" className="btn-gold btn-sm" onClick={() => changeStatus("all")}>
              Show all rides
            </Link>
          }
        />
      )}
    </div>
  );
}

function countsTotal(counts) {
  return Object.values(counts || {}).reduce((sum, value) => sum + Number(value || 0), 0);
}
