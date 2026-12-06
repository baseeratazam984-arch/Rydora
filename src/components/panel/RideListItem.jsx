import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import { RideStatusPill, Rating } from "@/components/ui/status";
import { formatCurrency, formatDateTime, formatDistance } from "@/lib/format";

export default function RideListItem({ ride, href, counterpart = "driver", actions = null }) {
  const person = counterpart === "driver" ? ride.driver : ride.passenger;
  const label = counterpart === "driver" ? "Driver" : "Passenger";
  const fare = ride.agreedFare || ride.offeredFare || ride.suggestedFare;

  return (
    <div className="card-surface card-hover p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={person?.profileImage} name={person?.name || label} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-strong">
              {person?.name || `${label} not assigned`}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
              <span className="font-mono text-[10px] text-muted/80">{ride.rideNumber}</span>
              <span className="text-line">·</span>
              {formatDateTime(ride.createdAt)}
            </p>
          </div>
        </div>
        <RideStatusPill status={ride.status} />
      </div>

      <div className="mt-3.5 space-y-2 rounded-xl border border-line-soft bg-ink-2/60 px-3 py-2.5">
        <p className="flex items-start gap-2 text-xs text-strong/90">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-light" />
          <span className="min-w-0 truncate">{ride.pickup?.label || ride.pickup?.address || "Pickup"}</span>
        </p>
        <p className="flex items-start gap-2 text-xs text-strong/90">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
          <span className="min-w-0 truncate">{ride.destination?.label || ride.destination?.address || "Destination"}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span>{formatDistance(ride.distanceKm)}</span>
          {person?.rating ? <Rating value={person.rating.average} showValue={false} size={12} /> : null}
          <span className="font-semibold text-gold">{formatCurrency(fare)}</span>
        </div>
        <div className="flex items-center gap-2">
          {actions}
          {href ? (
            <Link href={href} className="btn-dark btn-sm">
              View <ArrowRight size={13} />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function RideRouteLine({ pickup, destination }) {
  return (
    <div className="space-y-2">
      <p className="flex items-start gap-2 text-xs text-strong/90">
        <MapPin size={13} className="mt-0.5 shrink-0 text-gold-dark" />
        <span className="min-w-0 truncate">{pickup?.label || pickup?.address || "Pickup"}</span>
      </p>
      <p className="flex items-start gap-2 text-xs text-strong/90">
        <MapPin size={13} className="mt-0.5 shrink-0 text-gold" />
        <span className="min-w-0 truncate">{destination?.label || destination?.address || "Destination"}</span>
      </p>
    </div>
  );
}
