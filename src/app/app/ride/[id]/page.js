"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  HandCoins,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Receipt,
  ShieldCheck,
  Star,
  Timer,
  XCircle,
} from "lucide-react";
import { useResource, useInterval } from "@/hooks/useResource";
import { useSocket, useSocketEvent } from "@/hooks/useSocket";
import { useCountdown } from "@/hooks/useCountdown";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { PageHeader, Alert, EmptyState, SkeletonCard } from "@/components/ui/data-display";
import { RideStatusPill, Rating, StatusPill } from "@/components/ui/status";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/form";
import Avatar from "@/components/ui/avatar";
import CopyButton from "@/components/ui/copy";
import RideMap from "@/components/maps/RideMap";
import RideChat from "@/components/panel/RideChat";
import { RIDE_STATUS_LABEL } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatDistance, formatDuration, timeAgo } from "@/lib/format";

const ACTIVE_STATUSES = ["searching", "accepted", "arriving", "arrived", "in_progress"];
const CANCELLABLE = ["searching", "accepted", "arriving", "arrived"];

export default function PassengerRidePage() {
  const params = useParams();
  const id = params?.id;
  const toast = useToast();
  const { data, loading, error, refresh, setData } = useResource(`/api/rides/${id}`);
  const ride = data?.ride;
  const searching = ride?.status === "searching";

  const offersResource = useResource(`/api/rides/${id}/offers`, { enabled: Boolean(id) && searching });
  const offers = offersResource.data?.offers || [];

  const { socket, connected } = useSocket("user");
  const [driverLocation, setDriverLocation] = useState(null);
  const [acceptingId, setAcceptingId] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);

  const countdown = useCountdown(searching ? ride?.expiresAt : null);

  useEffect(() => {
    if (!connected || !id) return undefined;
    socket.current?.emit("ride:subscribe", { rideId: id });
    return () => socket.current?.emit("ride:unsubscribe", { rideId: id });
  }, [connected, id, socket]);

  useSocketEvent(socket, "ride:updated", (payload) => {
    if (payload?.ride?.id === id) setData({ ride: payload.ride });
  });

  useSocketEvent(socket, "ride:offer", (payload) => {
    if (payload?.rideId && payload.rideId !== id) return;
    toast.info(
      payload?.offer?.driver?.name
        ? `${payload.offer.driver.name} sent an offer of ${formatCurrency(payload.offer.amount)}.`
        : "A driver sent a new offer.",
      "New offer",
    );
    offersResource.refresh?.({ silent: true });
  });

  useSocketEvent(socket, "ride:driver-location", (payload) => {
    if (payload?.rideId && payload.rideId !== id) return;
    if (Number.isFinite(payload?.lat) && Number.isFinite(payload?.lng)) {
      setDriverLocation({ lat: payload.lat, lng: payload.lng });
    }
  });

  useSocketEvent(socket, "ride:closed", () => refresh?.({ silent: true }));
  useSocketEvent(socket, "ride:expired", () => refresh?.({ silent: true }));

  useInterval(
    () => {
      refresh?.({ silent: true });
      if (searching) offersResource.refresh?.({ silent: true });
    },
    ride && ACTIVE_STATUSES.includes(ride.status) ? 12000 : 0,
  );

  async function acceptOffer(offer) {
    setAcceptingId(offer.id);
    try {
      const result = await api(`/api/rides/${id}/select`, {
        method: "POST",
        body: { offerId: offer.id },
      });
      setData({ ride: result.ride });
      toast.success(`${result.ride.driver?.name || "Driver"} confirmed. Track them live below.`, "Driver selected");
    } catch (err) {
      toast.error(errorMessage(err));
      refresh?.({ silent: true });
      offersResource.refresh?.({ silent: true });
    } finally {
      setAcceptingId("");
    }
  }

  async function cancel() {
    if (cancelReason.trim().length < 3) {
      toast.error("Please tell us why you are cancelling (at least 3 characters).");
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
      toast.success("Your ride request was cancelled.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  async function submitRating() {
    setRatingBusy(true);
    try {
      await api(`/api/rides/${id}/rate`, {
        method: "POST",
        body: { rating, comment },
      });
      setData({
        ride: {
          ...ride,
          isRated: true,
          passengerRating: rating,
          passengerReview: comment,
        },
      });
      setRatingOpen(false);
      toast.success("Thanks for your feedback.", "Rating submitted");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRatingBusy(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading ride…" backHref="/app" />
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
        <PageHeader title="Ride not found" backHref="/app" />
        <EmptyState
          icon={XCircle}
          title="We could not load this ride"
          description={error || "The ride may have been removed or you may not have access to it."}
          action={
            <Link href="/app/history" className="btn-gold btn-sm">
              View ride history
            </Link>
          }
        />
      </div>
    );
  }

  const fare = ride.agreedFare || ride.offeredFare || ride.suggestedFare;
  const timeline = [...(ride.timeline || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  const canCancel = CANCELLABLE.includes(ride.status);
  const chatDisabled = ["searching", "cancelled", "expired"].includes(ride.status);
  const driver = ride.driver;

  return (
    <div>
      <PageHeader
        eyebrow={`Ride ${ride.rideNumber}`}
        title={RIDE_STATUS_LABEL[ride.status] || "Ride details"}
        description={`${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`}
        backHref="/app"
        actions={
          <>
            <RideStatusPill status={ride.status} />
            {searching ? (
              <span className={`chip ${countdown.remaining < 60000 ? "chip-error" : "chip-gold"}`}>
                <Timer size={12} /> {countdown.expired ? "Expired" : countdown.label}
              </span>
            ) : null}
            {canCancel ? (
              <button type="button" className="btn-danger btn-sm" onClick={() => setCancelOpen(true)}>
                <XCircle size={14} /> Cancel
              </button>
            ) : null}
            {ride.status === "completed" && !ride.isRated ? (
              <button type="button" className="btn-gold btn-sm" onClick={() => setRatingOpen(true)}>
                <Star size={14} /> Rate driver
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
      {ride.status === "expired" ? (
        <Alert tone="error" title="Request expired" className="mb-5">
          No driver accepted this request in time. You can book again with a different fare or vehicle type.
        </Alert>
      ) : null}
      {ride.status === "completed" && ride.isRated ? (
        <Alert tone="success" title="Ride rated" className="mb-5">
          You rated this trip <strong>{ride.passengerRating}/5</strong>
          {ride.passengerReview ? ` — “${ride.passengerReview}”` : "."}
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
            <RideMap ride={ride} driverLocation={driverLocation} height={360} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <Navigation size={13} className="text-gold" />
                {ride.distanceKm ? formatDistance(ride.distanceKm) : "—"} ·{" "}
                {ride.durationMin ? formatDuration(ride.durationMin) : "—"}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-success" : "bg-muted"}`} />
                {connected ? "Live tracking active" : "Reconnecting…"}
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

          {driver ? (
            <div id="ride-chat">
              <RideChat
                rideId={ride.id}
                role="user"
                socket={socket}
                initialMessages={ride.messages || []}
                disabled={chatDisabled}
                peerLabel={driver.name}
              />
            </div>
          ) : null}
        </div>

        <aside className="space-y-5">
          {searching ? (
            <div className="card-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-strong">Driver offers</h2>
                <span className="chip-gold">{offers.length}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Accept an offer or wait for a driver to match your fare. Your request is visible to verified
                drivers nearby.
              </p>

              <div className="mt-4 space-y-3">
                {offersResource.loading && !offers.length ? (
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-ink-2 px-4 py-6 text-xs text-muted">
                    <Loader2 size={14} className="animate-spin text-gold" /> Waiting for offers…
                  </div>
                ) : offers.length ? (
                  offers.map((offer) => {
                    const pending = offer.status === "pending";
                    return (
                      <div key={offer.id} className="rounded-xl border border-line bg-ink-2 p-3.5">
                        <div className="flex items-start gap-3">
                          <Avatar src={offer.driver?.profileImage} name={offer.driver?.name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-strong">{offer.driver?.name}</p>
                              <p className="text-sm font-bold text-gold">{formatCurrency(offer.amount)}</p>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                              <Rating value={offer.driver?.rating?.average} showValue={false} size={10} />
                              <span>{(offer.driver?.rating?.average || 5).toFixed(1)}</span>
                              <span className="text-line">·</span>
                              <span>{offer.driver?.totalRides || 0} rides</span>
                              <span className="text-line">·</span>
                              <StatusPill tone={offer.kind === "accept" ? "success" : "gold"} dot={false}>
                                {offer.kind === "accept" ? "Accepts your fare" : "Counteroffer"}
                              </StatusPill>
                            </div>
                            {offer.driver?.vehicle ? (
                              <p className="mt-1 text-[11px] text-muted">
                                {offer.driver.vehicle.make} {offer.driver.vehicle.model} ·{" "}
                                {offer.driver.vehicle.color} · {offer.driver.vehicle.plateNumber}
                              </p>
                            ) : null}
                            {offer.message ? (
                              <p className="mt-1.5 rounded-lg bg-ink-2 px-2 py-1.5 text-[11px] text-muted">
                                “{offer.message}”
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-muted">{timeAgo(offer.createdAt)}</span>
                          <button
                            type="button"
                            className="btn-gold btn-sm"
                            disabled={!pending || Boolean(acceptingId)}
                            onClick={() => acceptOffer(offer)}
                          >
                            {acceptingId === offer.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={13} />
                            )}
                            {pending ? "Accept offer" : offer.status}
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-line bg-ink-2 px-4 py-8 text-center">
                    <Clock size={22} className="mx-auto text-gold" />
                    <p className="mt-2 text-sm font-medium text-strong">Waiting for drivers</p>
                    <p className="mt-1 text-xs text-muted">
                      {offersResource.error || "Drivers nearby are reviewing your request. You can cancel any time."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {driver ? (
            <div className="card-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-strong">Your driver</h2>
                <StatusPill tone="success">
                  <ShieldCheck size={11} /> Verified
                </StatusPill>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Avatar src={driver.profileImage} name={driver.name} size="lg" ring online />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-strong">{driver.name}</p>
                  <Rating value={driver.rating?.average} count={driver.rating?.count} size={12} />
                  <p className="mt-0.5 text-[11px] text-muted">{driver.totalRides || 0} completed rides</p>
                </div>
              </div>

              {driver.vehicle ? (
                <div className="mt-4 rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-strong">
                    <Car size={15} className="text-gold" />
                    {driver.vehicle.make} {driver.vehicle.model}
                    <span className="ml-auto rounded-md border border-gold/30 bg-gold/10 px-2 py-0.5 font-mono text-[11px] text-gold">
                      {driver.vehicle.plateNumber}
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    {driver.vehicle.color} · {driver.vehicle.seats} seats · {driver.vehicle.category}
                  </p>
                </div>
              ) : null}

              <div className="mt-3 grid grid-cols-2 gap-2">
                {driver.phone ? (
                  <a href={`tel:${driver.phone}`} className="btn-dark btn-sm">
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
                <Receipt size={16} className="text-gold" /> Fare & trip
              </h2>
              <CopyButton value={ride.rideNumber} label="Copy ID" />
            </div>

            <div className="mt-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
                {ride.status === "completed" ? "Fare paid" : "Agreed fare"}
              </p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-gold">{formatCurrency(fare)}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                {ride.paymentMethod === "cash" || !ride.paymentMethod ? "Cash to driver" : ride.paymentMethod}
              </p>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Vehicle type</dt>
                <dd className="font-medium capitalize text-strong">{ride.vehicleType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Suggested fare</dt>
                <dd className="text-strong">{formatCurrency(ride.suggestedFare)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Your offer</dt>
                <dd className="text-strong">{formatCurrency(ride.offeredFare)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Distance</dt>
                <dd className="text-strong">{formatDistance(ride.distanceKm)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Duration</dt>
                <dd className="text-strong">{formatDuration(ride.durationMin)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line pt-2.5">
                <dt className="text-muted">Requested</dt>
                <dd className="text-strong">{formatDateTime(ride.createdAt)}</dd>
              </div>
              {ride.completedAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Completed</dt>
                  <dd className="text-strong">{formatDateTime(ride.completedAt)}</dd>
                </div>
              ) : null}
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
          </div>

          {ride.status === "completed" && !ride.isRated ? (
            <button type="button" className="btn-gold w-full" onClick={() => setRatingOpen(true)}>
              <Star size={16} /> Rate {driver?.name || "your driver"}
            </button>
          ) : null}

          {canCancel ? (
            <button type="button" className="btn-danger w-full" onClick={() => setCancelOpen(true)}>
              <XCircle size={16} /> Cancel this ride
            </button>
          ) : null}
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => (cancelling ? null : setCancelOpen(false))}
        title="Cancel this ride?"
        description="Cancelling after a driver is assigned may affect your rider rating."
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
              {ride.status === "searching"
                ? "Your request will be withdrawn from nearby drivers."
                : `${driver?.name || "Your driver"} is on the way. Please cancel only if you no longer need the ride.`}
            </p>
          </div>
          <Textarea
            label="Reason for cancelling"
            rows={3}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="e.g. I booked by mistake, plans changed…"
            maxLength={280}
            required
          />
        </div>
      </Modal>

      <Modal
        open={ratingOpen}
        onClose={() => (ratingBusy ? null : setRatingOpen(false))}
        title={`Rate ${driver?.name || "your driver"}`}
        description="Your feedback helps keep RYDORA safe and reliable."
        size="sm"
        footer={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => setRatingOpen(false)} disabled={ratingBusy}>
              Later
            </button>
            <button type="button" className="btn-gold btn-sm" onClick={submitRating} disabled={ratingBusy}>
              {ratingBusy ? <Loader2 size={14} className="animate-spin" /> : <Star size={14} />}
              Submit rating
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className="rounded-lg p-1 transition hover:scale-110"
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
              >
                <Star
                  size={34}
                  className={value <= rating ? "fill-gold text-gold" : "text-line"}
                />
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-muted">
            {rating === 5 ? "Excellent" : rating === 4 ? "Great" : rating === 3 ? "Okay" : rating === 2 ? "Below expectations" : "Poor"}
          </p>
          <Textarea
            label="Comment (optional)"
            rows={3}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="How was your trip?"
            maxLength={500}
          />
        </div>
      </Modal>
    </div>
  );
}
