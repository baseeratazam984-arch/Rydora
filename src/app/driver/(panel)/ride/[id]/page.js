"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  Flag,
  HandCoins,
  Loader2,
  MessageSquare,
  Navigation,
  Phone,
  Play,
  Receipt,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource, useInterval } from "@/hooks/useResource";
import { useSocket, useSocketEvent } from "@/hooks/useSocket";
import { useGeolocation } from "@/hooks/useGeolocation";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { PageHeader, Alert, EmptyState, SkeletonCard, KeyValue } from "@/components/ui/data-display";
import { RideStatusPill, Rating } from "@/components/ui/status";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/form";
import Avatar from "@/components/ui/avatar";
import CopyButton from "@/components/ui/copy";
import RideMap from "@/components/maps/RideMap";
import RideChat from "@/components/panel/RideChat";
import { DRIVER_ACTIONS, RIDE_STATUS_LABEL } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatDistance, formatDuration } from "@/lib/format";

const ACTION_ICONS = {
  navigation: Navigation,
  "map-pin": Car,
  play: Play,
  flag: Flag,
};

const ACTIVE = ["accepted", "arriving", "arrived", "in_progress"];

export default function DriverRidePage() {
  const params = useParams();
  const id = params?.id;
  const toast = useToast();
  const { refresh: refreshAccount } = useAuth();
  const { data, loading, error, refresh, setData } = useResource(`/api/rides/${id}`);
  const ride = data?.ride;
  const geo = useGeolocation();
  const { socket, connected } = useSocket("driver");

  const [advancing, setAdvancing] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!connected || !id) return undefined;
    socket.current?.emit("ride:subscribe", { rideId: id });
    return () => socket.current?.emit("ride:unsubscribe", { rideId: id });
  }, [connected, id, socket]);

  useEffect(() => {
    if (!ride || !ACTIVE.includes(ride.status)) {
      geo.stop();
      return undefined;
    }
    geo.watch((position) => socket.current?.emit("driver:location", position));
    return () => geo.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ride?.status, ride?.id]);

  useSocketEvent(socket, "ride:updated", (payload) => {
    if (payload?.ride?.id === id) setData({ ride: payload.ride });
  });

  useSocketEvent(socket, "ride:closed", () => refresh?.({ silent: true }));

  useInterval(
    () => refresh?.({ silent: true }),
    ride && ACTIVE.includes(ride.status) ? 15000 : 0,
  );

  async function advance() {
    const action = DRIVER_ACTIONS[ride?.status];
    if (!action) return;
    setAdvancing(true);
    try {
      const result = await api(`/api/rides/${id}/status`, {
        method: "POST",
        body: { status: action.next },
      });
      setData({ ride: result.ride });
      if (action.next === "completed") {
        toast.success("Ride completed. Commission was applied to your wallet.", "Trip finished");
        refreshAccount?.({ silent: true });
      } else {
        toast.success(`Ride marked as ${RIDE_STATUS_LABEL[action.next]?.toLowerCase() || action.next}.`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
      refresh?.({ silent: true });
    } finally {
      setAdvancing(false);
    }
  }

  async function cancel() {
    if (cancelReason.trim().length < 3) {
      toast.error("Please provide a cancellation reason (at least 3 characters).");
      return;
    }
    setCancelling(true);
    try {
      const result = await api(`/api/rides/${id}/cancel`, {
        method: "POST",
        body: { reason: cancelReason.trim() },
      });
      setData({ ride: result.ride });
      setCancelOpen(false);
      setCancelReason("");
      refreshAccount?.({ silent: true });
      toast.success("The ride was cancelled and the passenger was notified.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading ride…" backHref="/driver" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <SkeletonCard rows={8} />
          <SkeletonCard rows={6} />
        </div>
      </div>
    );
  }

  if (error || !ride) {
    return (
      <div>
        <PageHeader title="Ride not found" backHref="/driver" />
        <EmptyState
          icon={XCircle}
          title="We could not load this ride"
          description={error || "This ride may no longer be assigned to you."}
          action={
            <Link href="/driver/history" className="btn-gold btn-sm">
              View ride history
            </Link>
          }
        />
      </div>
    );
  }

  const passenger = ride.passenger;
  const action = DRIVER_ACTIONS[ride.status];
  const ActionIcon = action ? ACTION_ICONS[action.icon] || Navigation : null;
  const fare = ride.agreedFare || ride.offeredFare || ride.suggestedFare;
  const commissionRate = ride.commissionRate ?? 10;
  const commissionAmount =
    ride.commissionAmount ?? Math.round(Number(fare || 0) * (commissionRate / 100) * 100) / 100;
  const earning = ride.driverEarning ?? Math.max(0, Math.round((Number(fare || 0) - commissionAmount) * 100) / 100);
  const canCancel = ["accepted", "arriving", "arrived"].includes(ride.status);
  const timeline = [...(ride.timeline || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  const chatDisabled = !["accepted", "arriving", "arrived", "in_progress"].includes(ride.status);

  return (
    <div>
      <PageHeader
        eyebrow={`Ride ${ride.rideNumber}`}
        title={RIDE_STATUS_LABEL[ride.status] || "Ride details"}
        description={`${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`}
        backHref="/driver"
        actions={
          <>
            <RideStatusPill status={ride.status} />
            {canCancel ? (
              <button type="button" className="btn-danger btn-sm" onClick={() => setCancelOpen(true)}>
                <XCircle size={14} /> Cancel
              </button>
            ) : null}
          </>
        }
      />

      {ride.status === "cancelled" && ride.cancellation ? (
        <Alert tone="error" title="Ride cancelled" className="mb-5">
          {ride.cancellation.reason} · {formatDateTime(ride.cancellation.at)}
        </Alert>
      ) : null}
      {ride.status === "completed" ? (
        <Alert tone="success" title="Trip completed" className="mb-5">
          You earned <strong>{formatCurrency(earning)}</strong> after {commissionRate}% commission of{" "}
          {formatCurrency(commissionAmount)}. Commission was settled from your wallet.
        </Alert>
      ) : null}

      {action ? (
        <div className="mb-5 overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-r from-gold/[0.1] via-card to-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">Next step</p>
              <p className="mt-1 font-display text-lg font-semibold text-strong">{action.label}</p>
              <p className="mt-0.5 text-xs text-muted">
                {ride.status === "accepted"
                  ? "Start driving toward the pickup point so the passenger can track you."
                  : ride.status === "arriving"
                    ? "Let the passenger know you have reached the pickup location."
                    : ride.status === "arrived"
                      ? "Confirm the passenger is on board and begin the trip."
                      : "Finish the trip to collect your fare and settle commission."}
              </p>
            </div>
            <button type="button" className="btn-gold" onClick={advance} disabled={advancing}>
              {advancing ? <Loader2 size={16} className="animate-spin" /> : ActionIcon ? <ActionIcon size={16} /> : null}
              {action.label}
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
            <RideMap ride={ride} driverLocation={geo.coords} height={360} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <Navigation size={13} className="text-gold" />
                {formatDistance(ride.distanceKm)} · {formatDuration(ride.durationMin)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${geo.coords ? "bg-success" : "bg-muted"}`} />
                {geo.coords ? "Sharing your live location" : "Location not shared"}
              </span>
            </div>
          </div>

          <div className="card-surface p-5">
            <h2 className="font-display text-base font-semibold text-strong">Trip timeline</h2>
            <ol className="mt-4 space-y-4">
              {timeline.map((event, index) => {
                const last = index === timeline.length - 1;
                return (
                  <li key={`${event.status}-${event.at}-${index}`} className="relative flex gap-3">
                    {index < timeline.length - 1 ? (
                      <span className="absolute left-[7px] top-5 h-[calc(100%+0.35rem)] w-px bg-line" />
                    ) : null}
                    <span
                      className={`relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${
                        last ? "border-gold bg-gold" : "border-line bg-ink-2"
                      }`}
                    >
                      {last ? <CheckCircle2 size={9} className="text-[#04332E]" /> : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${last ? "font-semibold text-strong" : "text-strong/85"}`}>
                        {event.label || RIDE_STATUS_LABEL[event.status] || event.status}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatDateTime(event.at)} · {event.by || "system"}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div id="ride-chat">
            <RideChat
              rideId={ride.id}
              role="driver"
              socket={socket}
              initialMessages={ride.messages || []}
              disabled={chatDisabled}
              peerLabel={passenger?.name || "Passenger"}
            />
          </div>
        </div>

        <aside className="space-y-5">
          {passenger ? (
            <div className="card-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-strong">Passenger</h2>
                <span className="chip-success">
                  <ShieldCheck size={11} /> Rider
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Avatar src={passenger.profileImage} name={passenger.name} size="lg" ring />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-strong">{passenger.name}</p>
                  <Rating value={passenger.rating?.average} count={passenger.rating?.count} size={12} />
                  <p className="mt-0.5 text-[11px] text-muted">{passenger.totalRides || 0} rides as passenger</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {passenger.phone ? (
                  <a href={`tel:${passenger.phone}`} className="btn-dark btn-sm">
                    <Phone size={13} /> Call
                  </a>
                ) : null}
                <a href="#ride-chat" className="btn-outline btn-sm">
                  <MessageSquare size={13} /> Message
                </a>
              </div>
            </div>
          ) : null}

          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
                <Receipt size={16} className="text-gold" /> Fare & earnings
              </h2>
              <CopyButton value={ride.rideNumber} label="Copy ID" />
            </div>

            <div className="mt-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
                {ride.status === "completed" ? "You earned" : "Estimated earning"}
              </p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-gold">{formatCurrency(earning)}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Passenger pays {formatCurrency(fare)} in cash · commission {commissionRate}%
              </p>
            </div>

            <dl className="mt-4 grid gap-3 text-xs">
              <KeyValue label="Trip fare" value={formatCurrency(fare)} />
              <KeyValue label="Platform commission" value={`− ${formatCurrency(commissionAmount)}`} />
              <KeyValue label="Your earning" value={formatCurrency(earning)} />
              <KeyValue label="Distance" value={formatDistance(ride.distanceKm)} />
              <KeyValue label="Duration" value={formatDuration(ride.durationMin)} />
              <KeyValue label="Vehicle type" value={<span className="capitalize">{ride.vehicleType}</span>} />
            </dl>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-start gap-2 rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-light" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Pickup</p>
                  <p className="mt-0.5 text-xs text-strong">{ride.pickup?.label || ride.pickup?.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Drop-off</p>
                  <p className="mt-0.5 text-xs text-strong">{ride.destination?.label || ride.destination?.address}</p>
                </div>
              </div>
            </div>

            {ride.status === "completed" ? (
              <Link href="/driver/wallet" className="btn-outline btn-sm mt-4 w-full">
                <Wallet size={13} /> View wallet
              </Link>
            ) : null}
          </div>

          {action ? (
            <button type="button" className="btn-gold w-full" onClick={advance} disabled={advancing}>
              {advancing ? <Loader2 size={16} className="animate-spin" /> : ActionIcon ? <ActionIcon size={16} /> : null}
              {action.label}
            </button>
          ) : null}

          {canCancel ? (
            <button type="button" className="btn-danger w-full" onClick={() => setCancelOpen(true)}>
              <XCircle size={16} /> Cancel this ride
            </button>
          ) : null}

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-strong">
              <HandCoins size={13} className="text-gold" /> Cash collection
            </p>
            <p className="mt-1">
              Collect {formatCurrency(fare)} directly from the passenger. RYDORA debits the{" "}
              {formatCurrency(commissionAmount)} commission from your wallet when the trip is completed.
            </p>
            <p className="mt-2 flex items-center gap-1.5">
              <Clock size={12} /> Keep the app open to share live location.
            </p>
          </div>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => (cancelling ? null : setCancelOpen(false))}
        title="Cancel this ride?"
        description="Cancelling an assigned ride is recorded on your driver account."
        size="sm"
        footer={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Keep ride
            </button>
            <button type="button" className="btn-danger btn-sm" onClick={cancel} disabled={cancelling}>
              {cancelling ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
              Confirm cancellation
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-xl border border-error/25 bg-error/[0.07] p-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-error" />
            <p className="text-xs leading-relaxed text-muted">
              {passenger?.name || "The passenger"} is waiting for you. Frequent cancellations may affect your
              account standing.
            </p>
          </div>
          <Textarea
            label="Reason for cancelling"
            rows={3}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="e.g. vehicle problem, passenger unreachable…"
            maxLength={280}
            required
          />
        </div>
      </Modal>
    </div>
  );
}
