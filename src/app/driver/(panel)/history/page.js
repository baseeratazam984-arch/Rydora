"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Car, Radar, Search } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import RideListItem from "@/components/panel/RideListItem";
import { formatCurrency } from "@/lib/format";

const TABS = [
  { value: "all", label: "All rides" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const PAGE_SIZE = 10;

export default function DriverHistoryPage() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");

  const { data, loading, error, refresh } = useResource(
    `/api/driver/rides?status=${status}&page=${page}&limit=${PAGE_SIZE}`,
  );

  const rides = data?.rides || [];
  const total = data?.total || 0;

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return rides;
    return rides.filter((ride) =>
      [ride.rideNumber, ride.passenger?.name, ride.pickup?.label, ride.destination?.label]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(value)),
    );
  }, [rides, query]);

  const completedEarning = rides
    .filter((ride) => ride.status === "completed")
    .reduce((sum, ride) => sum + Number(ride.driverEarning ?? 0), 0);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Trips"
        title="Ride history"
        description="All rides assigned to you with fares, commission and earnings."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/driver/requests" className="btn-gold btn-sm">
              <Radar size={14} /> Find requests
            </Link>
          </>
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

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={TABS} value={status} onChange={changeStatus} size="sm" className="max-w-full" />
        <div className="relative sm:w-72">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search ride, passenger or place"
            className="input-base py-2.5 pl-9 text-sm"
            aria-label="Search rides"
          />
        </div>
      </div>

      {!loading && rides.length ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="card-surface px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Rides in view</p>
            <p className="mt-1 font-display text-lg font-semibold text-strong">{rides.length}</p>
          </div>
          <div className="card-surface px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Completed earnings</p>
            <p className="mt-1 font-display text-lg font-semibold text-success">{formatCurrency(completedEarning)}</p>
          </div>
          <div className="card-surface px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Total matching</p>
            <p className="mt-1 font-display text-lg font-semibold text-strong">{total}</p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} rows={3} />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="space-y-3">
          {filtered.map((ride) => (
            <RideListItem
              key={ride.id}
              ride={ride}
              href={`/driver/ride/${ride.id}`}
              counterpart="passenger"
              actions={
                ride.status === "completed" && ride.driverEarning ? (
                  <span className="chip-success">+{formatCurrency(ride.driverEarning)}</span>
                ) : null
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Car}
          title={query ? "No rides match your search" : "No rides here yet"}
          description={
            query
              ? "Try a different ride number, passenger name or place."
              : status === "active"
                ? "You have no active rides. Go online to receive requests."
                : "Completed and cancelled trips will appear here."
          }
          action={
            <Link href="/driver/requests" className="btn-gold btn-sm">
              <Radar size={14} /> Ride requests
            </Link>
          }
        />
      )}

      {!loading && filtered.length ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-line bg-ink-2">
          <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} className="border-t-0" />
        </div>
      ) : null}
    </div>
  );
}
