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
  User,
  XCircle,
} from "lucide-react";
import { useResource, useInterval } from "@/hooks/useResource";
import { useSocket, useSocketEvent } from "@/hooks/useSocket";
import { PageHeader, SectionTitle, EmptyState, SkeletonCard, Alert, KeyValue } from "@/components/ui/data-display";
import { RideStatusPill, Rating, StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import CopyButton from "@/components/ui/copy";
import RideMap from "@/components/maps/RideMap";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { RIDE_STATUS_LABEL } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatDistance, formatDuration, timeAgo } from "@/lib/format";

const ACTIVE = ["searching", "accepted", "arriving", "arrived", "in_progress"];
const CANCELLABLE = ["searching", "accepted", "arriving", "arrived", "in_progress"];

export default function AdminRideDetailPage() {
  const params = useParams();
  const id = params?.id;
  const toast = useToast();
  const { data, loading, error, refresh, setData } = useResource(`/api/admin/rides/${id}`);
  const { socket, connected } = useSocket("admin");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [driverLocation, setDriverLocation] = useState(null);

  const ride = data?.ride;
  const offers = data?.offers || [];
  const commission = data?.commission;

  useEffect(() => {
    if (!connected || !id) return undefined;
    socket.current?.emit("ride:subscribe", { rideId: id });
    return () => socket.current?.emit("ride:unsubscribe", { rideId: id });
  }, [connected, id, socket]);

  useSocketEvent(socket, "ride:updated", (payload) => {
    if (payload?.ride?.id === id) setData((current) => ({ ...(current || {}), ride: payload.ride }));
  });

  useSocketEvent(socket, "ride:driver-location", (payload) => {
    if (payload?.rideId === id) setDriverLocation({ lat: payload.lat, lng: payload.lng });
  });

  useInterval(
    () => refresh?.({ silent: true }),
    ride && ACTIVE.includes(ride.status) ? 15000 : 0,
  );

  async function cancelRide(reason) {
    await api(`/api/rides/${id}/cancel`, { method: "POST", body: { reason } });
    toast.success("Ride cancelled and both parties notified.", "Ride cancelled");
    refresh?.({ silent: true });
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading ride…" backHref="/admin/rides" />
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
        <PageHeader title="Ride not found" backHref="/admin/rides" />
        <EmptyState
          icon={MapPin}
          title="We could not load this ride"
          description={error || "The ride may have been removed."}
          action={
            <Link href="/admin/rides" className="btn-gold btn-sm">
              Back to rides
            </Link>
          }
        />
      </div>
    );
  }

  const fare = ride.agreedFare || ride.offeredFare || ride.suggestedFare;
  const timeline = [...(ride.timeline || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  const messages = ride.messages || [];

  return (
    <div>
      <PageHeader
        eyebrow={`Ride ${ride.rideNumber}`}
        title={RIDE_STATUS_LABEL[ride.status] || "Ride details"}
        description={`${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`}
        backHref="/admin/rides"
        backLabel="All rides"
        actions={
          <>
            <RideStatusPill status={ride.status} />
            {CANCELLABLE.includes(ride.status) ? (
              <button type="button" className="btn-danger btn-sm" onClick={() => setCancelOpen(true)}>
                <XCircle size={14} /> Cancel ride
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Trip fare</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{formatCurrency(fare)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Commission</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">
            {formatCurrency(ride.commissionAmount || 0)}
          </p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Driver earning</p>
          <p className="mt-1 font-display text-lg font-semibold text-success">
            {formatCurrency(ride.driverEarning || 0)}
          </p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Distance · duration</p>
          <p className="mt-1 font-display text-lg font-semibold text-strong">
            {formatDistance(ride.distanceKm)} · {formatDuration(ride.durationMin)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
            <RideMap ride={ride} driverLocation={driverLocation} height={360} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <Navigation size={13} className="text-gold" />
                {formatDistance(ride.distanceKm)} · {formatDuration(ride.durationMin)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${driverLocation ? "bg-success" : "bg-muted"}`} />
                {driverLocation ? "Driver location live" : "No live driver location"}
              </span>
              <CopyButton value={ride.rideNumber} label="Copy ride ID" />
            </div>
          </div>

          <div className="card-surface p-5">
            <SectionTitle
              title="Timeline"
              description="Every status change recorded on this ride."
              action={<span className="chip">{timeline.length} events</span>}
            />
            {timeline.length ? (
              <ol className="space-y-4">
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
            ) : (
              <p className="text-xs text-muted">No timeline events recorded.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <SectionTitle
              title="Offers received"
              description="Driver acceptances and counteroffers for this request."
              action={<span className="chip">{offers.length}</span>}
            />
            {offers.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="text-[10px] uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="py-2 pr-3">Driver</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {offers.map((offer) => (
                      <tr key={offer.id}>
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/admin/drivers/${offer.driver?.id}`}
                            className="flex items-center gap-2 font-medium text-strong hover:text-gold"
                          >
                            <Avatar src={offer.driver?.profileImage} name={offer.driver?.name} size="xs" />
                            <span className="truncate">{offer.driver?.name || "Driver"}</span>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5 capitalize text-muted">{offer.kind}</td>
                        <td className="px-3 py-2.5 font-semibold text-gold">{formatCurrency(offer.amount)}</td>
                        <td className="px-3 py-2.5">
                          <StatusPill
                            tone={
                              offer.status === "accepted"
                                ? "success"
                                : offer.status === "rejected"
                                  ? "error"
                                  : "gold"
                            }
                          >
                            {offer.status}
                          </StatusPill>
                        </td>
                        <td className="px-3 py-2.5 text-muted">{timeAgo(offer.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted">No offers were submitted for this ride.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <SectionTitle
              title="Ride chat"
              description="Read-only transcript between the passenger and driver."
              action={<MessageSquare size={16} className="text-gold" />}
            />
            {messages.length ? (
              <ul className="scroll-area max-h-80 space-y-2 overflow-y-auto pr-1">
                {messages.map((message, index) => {
                  const passenger = message.senderRole === "user";
                  return (
                    <li
                      key={message.id || `${message.senderRole}-${message.at}-${index}`}
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                        passenger
                          ? "rounded-bl-sm border border-line bg-ink-2 text-strong/90"
                          : "ml-auto rounded-br-sm bg-gold/15 text-gold-dark ring-1 ring-inset ring-gold/25"
                      }`}
                    >
                      <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {passenger ? ride.passenger?.name || "Passenger" : ride.driver?.name || "Driver"}
                      </p>
                      <p className="whitespace-pre-wrap break-words">{message.text}</p>
                      <p className="mt-1 text-[10px] text-muted/70">{timeAgo(message.at)}</p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted">No chat messages were exchanged on this ride.</p>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <User size={16} className="text-gold" /> Passenger
            </h3>
            {ride.passenger ? (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <Avatar src={ride.passenger.profileImage} name={ride.passenger.name} size="lg" ring />
                  <div className="min-w-0">
                    <Link
                      href={`/admin/users/${ride.passenger.id}`}
                      className="truncate text-base font-semibold text-strong hover:text-gold"
                    >
                      {ride.passenger.name}
                    </Link>
                    <Rating value={ride.passenger.rating?.average} count={ride.passenger.rating?.count} size={12} />
                    <p className="mt-0.5 text-[11px] text-muted">{ride.passenger.totalRides || 0} rides</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ride.passenger.phone ? (
                    <a href={`tel:${ride.passenger.phone}`} className="btn-dark btn-sm">
                      <Phone size={13} /> Call
                    </a>
                  ) : null}
                  <Link href={`/admin/users/${ride.passenger.id}`} className="btn-outline btn-sm">
                    View account
                  </Link>
                </div>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted">Passenger details unavailable.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Car size={16} className="text-gold" /> Driver
            </h3>
            {ride.driver ? (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <Avatar src={ride.driver.profileImage} name={ride.driver.name} size="lg" ring />
                  <div className="min-w-0">
                    <Link
                      href={`/admin/drivers/${ride.driver.id}`}
                      className="truncate text-base font-semibold text-strong hover:text-gold"
                    >
                      {ride.driver.name}
                    </Link>
                    <Rating value={ride.driver.rating?.average} count={ride.driver.rating?.count} size={12} />
                    <p className="mt-0.5 text-[11px] text-muted">
                      {ride.driver.vehicle
                        ? `${ride.driver.vehicle.make} ${ride.driver.vehicle.model} · ${ride.driver.vehicle.plateNumber}`
                        : "Vehicle unavailable"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ride.driver.phone ? (
                    <a href={`tel:${ride.driver.phone}`} className="btn-dark btn-sm">
                      <Phone size={13} /> Call
                    </a>
                  ) : null}
                  <Link href={`/admin/drivers/${ride.driver.id}`} className="btn-outline btn-sm">
                    View driver
                  </Link>
                </div>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted">No driver assigned yet.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Receipt size={16} className="text-gold" /> Fare breakdown
            </h3>
            <dl className="mt-3 grid gap-3 text-xs">
              <KeyValue label="Suggested fare" value={formatCurrency(ride.suggestedFare)} />
              <KeyValue label="Passenger offer" value={formatCurrency(ride.offeredFare)} />
              <KeyValue label="Agreed fare" value={formatCurrency(ride.agreedFare)} />
              <KeyValue label={`Commission (${ride.commissionRate ?? 10}%)`} value={formatCurrency(ride.commissionAmount || 0)} />
              <KeyValue label="Driver earning" value={formatCurrency(ride.driverEarning || 0)} />
              <KeyValue label="Payment method" value={<span className="capitalize">{ride.paymentMethod || "cash"}</span>} />
              <KeyValue label="Vehicle type" value={<span className="capitalize">{ride.vehicleType || "—"}</span>} />
              <KeyValue label="Created" value={formatDateTime(ride.createdAt)} />
            </dl>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <HandCoins size={16} className="text-gold" /> Commission record
            </h3>
            {commission ? (
              <dl className="mt-3 grid gap-3 text-xs">
                <KeyValue label="Status" value={<StatusPill tone={commission.status === "settled" ? "success" : "gold"}>{commission.status}</StatusPill>} />
                <KeyValue label="Fare" value={formatCurrency(commission.fare)} />
                <KeyValue label="Rate" value={`${commission.rate}%`} />
                <KeyValue label="Commission" value={formatCurrency(commission.commissionAmount)} />
                <KeyValue label="Collected" value={formatCurrency(commission.collectedAmount)} />
                <KeyValue label="Pending" value={formatCurrency(commission.pendingAmount)} />
                <KeyValue label="Settled at" value={formatDateTime(commission.completedAt)} />
              </dl>
            ) : (
              <p className="mt-2 text-xs text-muted">
                Commission is recorded when the ride is completed. No record exists for this ride yet.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-strong">
              <ShieldCheck size={13} className="text-gold" /> Admin authority
            </p>
            <p className="mt-1">
              Support can cancel a ride at any stage, including in progress. Both the passenger and driver are
              notified and the cancellation reason is stored in the ride timeline.
            </p>
            <p className="mt-2 flex items-center gap-1.5">
              <Clock size={12} /> Live updates every 15 seconds while the ride is active.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmActionModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancelRide}
        title="Cancel this ride as support?"
        description={`${ride.rideNumber} · ${ride.passenger?.name || "Passenger"} → ${ride.driver?.name || "No driver"}`}
        confirmLabel="Cancel ride"
        tone="error"
        requireReason
        reasonLabel="Cancellation reason"
        reasonPlaceholder="Shared with both parties and stored on the ride timeline."
      >
        <div className="flex items-start gap-3 rounded-xl border border-error/25 bg-error/[0.07] p-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-error" />
          <p className="text-xs leading-relaxed text-muted">
            Cancelling an in-progress ride can affect driver commission and passenger trust. Only do this after
            coordinating with both parties.
          </p>
        </div>
      </ConfirmActionModal>
    </div>
  );
}
