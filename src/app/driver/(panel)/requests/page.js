"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Car,
  Clock,
  HandCoins,
  Radar,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource, useInterval } from "@/hooks/useResource";
import { useSocket, useSocketEvent } from "@/hooks/useSocket";
import { PageHeader, EmptyState, SkeletonCard, Alert } from "@/components/ui/data-display";
import { Rating, StatusPill } from "@/components/ui/status";
import { useToast } from "@/components/ui/toast";
import AvailabilityToggle from "@/components/driver/AvailabilityToggle";
import DriverOfferModal from "@/components/driver/DriverOfferModal";
import Avatar from "@/components/ui/avatar";
import { formatCurrency, formatDistance, formatDuration, timeAgo } from "@/lib/format";

export default function DriverRequestsPage() {
  const { account, refresh } = useAuth();
  const toast = useToast();
  const { socket, connected } = useSocket("driver");
  const { data, loading, error, refresh: reload } = useResource("/api/driver/requests");
  const [selected, setSelected] = useState(null);

  const rides = data?.rides || [];
  const blocked = data?.blocked;
  const wallet = data?.wallet;

  useSocketEvent(socket, "ride:new", (payload) => {
    toast.info(
      payload?.ride?.pickup?.label
        ? `New request near ${payload.ride.pickup.label}.`
        : "A new ride request is available nearby.",
      "New ride request",
    );
    reload?.({ silent: true });
  });

  useInterval(() => reload?.({ silent: true }), 20000);

  const canGoOnline = account?.verificationStatus === "approved" && account?.status !== "suspended";

  return (
    <div>
      <PageHeader
        eyebrow="Live feed"
        title="Ride requests"
        description="Passengers near you who are looking for a driver at their price."
        actions={
          <>
            <span className={`chip ${connected ? "chip-success" : ""}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-success" : "bg-muted"}`} />
              {connected ? "Live" : "Connecting"}
            </span>
            <Link href="/driver" className="btn-dark btn-sm">
              Dashboard
            </Link>
          </>
        }
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <AvailabilityToggle
          compact
          onChanged={() => {
            refresh?.({ silent: true });
            reload?.({ silent: true });
          }}
        />
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Wallet eligibility</p>
          <p className="mt-1 font-display text-lg font-semibold text-strong">
            {formatCurrency(wallet?.balance || 0)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {formatCurrency(wallet?.pendingCommission || 0)} pending commission
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link href="/driver/wallet" className="btn-outline btn-sm flex-1">
              <Wallet size={13} /> Wallet
            </Link>
            <Link href="/driver/top-ups" className="btn-dark btn-sm flex-1">
              <Banknote size={13} /> Top up
            </Link>
          </div>
        </div>
      </div>

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}{" "}
          <button type="button" onClick={() => reload()} className="font-semibold underline">
            Retry
          </button>
        </Alert>
      ) : null}

      {!canGoOnline ? (
        <Alert tone="gold" title="Verification required" className="mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>Your documents must be approved before you can receive requests.</span>
            <Link href="/driver/verification" className="btn-outline btn-sm">
              Manage documents
            </Link>
          </div>
        </Alert>
      ) : null}

      {blocked && canGoOnline ? (
        <Alert tone={data?.activeRideId ? "gold" : "neutral"} title="Feed paused" className="mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>{data?.reason}</span>
            {data?.activeRideId ? (
              <Link href={`/driver/ride/${data.activeRideId}`} className="btn-gold btn-sm">
                Open active ride <ArrowRight size={13} />
              </Link>
            ) : !account?.isOnline ? (
              <span className="text-xs text-muted">Use the availability card above to go online.</span>
            ) : (
              <Link href="/driver/top-ups" className="btn-outline btn-sm">
                Top up wallet
              </Link>
            )}
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} rows={5} />
          ))}
        </div>
      ) : rides.length ? (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              {rides.length} request{rides.length === 1 ? "" : "s"} within{" "}
              {data?.settings?.searchRadiusKm || 12} km · commission {data?.settings?.commissionPercent || 10}%
            </p>
            <button type="button" className="btn-dark btn-sm" onClick={() => reload({ silent: true })}>
              Refresh
            </button>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {rides.map((ride) => (
              <RequestCard key={ride.id} ride={ride} onRespond={() => setSelected(ride)} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={Radar}
          title={account?.isOnline ? "No matching requests right now" : "You are offline"}
          description={
            account?.isOnline
              ? "Stay online — new requests are pushed to you instantly and this list refreshes every 20 seconds."
              : "Go online to start receiving passenger requests near you."
          }
          action={
            !account?.isOnline && canGoOnline ? (
              <Link href="/driver" className="btn-gold btn-sm">
                Open availability
              </Link>
            ) : null
          }
        />
      )}

      <DriverOfferModal
        ride={selected}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        onSubmitted={() => reload?.({ silent: true })}
      />
    </div>
  );
}

function RequestCard({ ride, onRespond }) {
  const existing = ride.existingOffer;
  const pending = existing?.status === "pending";

  return (
    <div className="card-surface card-hover overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={ride.passenger?.profileImage} name={ride.passenger?.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-strong">{ride.passenger?.name || "Passenger"}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
              <Rating value={ride.passenger?.rating?.average} showValue={false} size={10} />
              <span>{(ride.passenger?.rating?.average || 5).toFixed(1)}</span>
              <span className="text-line">·</span>
              <span>{timeAgo(ride.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-semibold text-gold">{formatCurrency(ride.offeredFare)}</p>
          <p className="text-[10px] text-muted">Passenger fare</p>
        </div>
      </div>

      <div className="mx-4 space-y-2 rounded-xl border border-line-soft bg-ink-2/60 px-3 py-2.5">
        <p className="flex items-start gap-2 text-xs text-strong/90">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-light" />
          <span className="min-w-0 truncate">{ride.pickup?.label || ride.pickup?.address || "Pickup"}</span>
        </p>
        <p className="flex items-start gap-2 text-xs text-strong/90">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
          <span className="min-w-0 truncate">{ride.destination?.label || ride.destination?.address || "Destination"}</span>
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2 px-4 pt-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-[0.08em] text-muted">To pickup</p>
          <p className="mt-0.5 text-xs font-semibold text-strong">{formatDistance(ride.distanceToPickupKm)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.08em] text-muted">Trip</p>
          <p className="mt-0.5 text-xs font-semibold text-strong">{formatDistance(ride.distanceKm)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.08em] text-muted">Duration</p>
          <p className="mt-0.5 text-xs font-semibold text-strong">{formatDuration(ride.durationMin)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.08em] text-muted">You keep</p>
          <p className="mt-0.5 text-xs font-semibold text-success">{formatCurrency(ride.estimatedEarning)}</p>
        </div>
      </div>

      {ride.note ? (
        <p className="mx-4 mt-3 rounded-lg bg-ink-2 px-2.5 py-2 text-[11px] leading-relaxed text-muted">
          “{ride.note}”
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line px-4 py-3">
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          {ride.vehicleType ? (
            <>
              <Car size={12} className="text-gold" /> <span className="capitalize">{ride.vehicleType}</span>
            </>
          ) : null}
          {ride.expiresAt ? (
            <span className="ml-1 flex items-center gap-1">
              <Clock size={11} /> expires {timeAgo(ride.expiresAt).replace(" ago", "")}
            </span>
          ) : null}
        </div>

        {existing ? (
          <StatusPill tone={pending ? "gold" : existing.status === "accepted" ? "success" : "neutral"}>
            {pending ? "Offer sent" : existing.status}
          </StatusPill>
        ) : (
          <button type="button" className="btn-gold btn-sm" onClick={onRespond}>
            <HandCoins size={13} /> Respond
          </button>
        )}
      </div>
    </div>
  );
}
