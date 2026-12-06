import { Star } from "lucide-react";
import { RIDE_STATUS_LABEL, RIDE_STATUS_TONE } from "@/lib/constants";
import { humanize } from "@/lib/format";

const TONES = {
  gold: "chip-gold",
  success: "chip-success",
  error: "chip-error",
  neutral: "chip",
};

const DOT = {
  gold: "bg-gold",
  success: "bg-success",
  error: "bg-error",
  neutral: "bg-muted",
};

export function StatusPill({ tone = "neutral", children, dot = true, className = "" }) {
  return (
    <span className={`${TONES[tone] || TONES.neutral} ${className}`}>
      {dot ? <span className={`h-1.5 w-1.5 rounded-full ${DOT[tone] || DOT.neutral}`} /> : null}
      {children}
    </span>
  );
}

const RIDE_ICONS = {
  searching: "pulse",
  accepted: "check",
  arriving: "navigation",
  arrived: "pin",
  in_progress: "car",
  completed: "flag",
  cancelled: "x",
  expired: "clock",
};

export function RideStatusPill({ status, className = "" }) {
  const tone = RIDE_STATUS_TONE[status] || "neutral";
  return (
    <StatusPill tone={tone} className={className}>
      {RIDE_STATUS_LABEL[status] || humanize(status)}
    </StatusPill>
  );
}

export function VerificationPill({ status, className = "" }) {
  const tone = status === "approved" ? "success" : status === "rejected" ? "error" : "gold";
  const label =
    status === "approved" ? "Verified" : status === "rejected" ? "Rejected" : "Pending review";
  return (
    <StatusPill tone={tone} className={className}>
      {label}
    </StatusPill>
  );
}

export function TopUpStatusPill({ status }) {
  const tone = status === "approved" ? "success" : status === "rejected" ? "error" : "gold";
  return (
    <StatusPill tone={tone}>
      {status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Awaiting review"}
    </StatusPill>
  );
}

export function Rating({ value = 5, count, size = 13, showValue = true, className = "" }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={star <= rounded ? "fill-gold text-gold" : "text-line"}
          />
        ))}
      </span>
      {showValue ? (
        <span className="text-xs font-semibold text-strong">{(Number(value) || 0).toFixed(1)}</span>
      ) : null}
      {count !== undefined ? (
        <span className="text-xs text-muted">({count})</span>
      ) : null}
    </span>
  );
}

export function OnlinePill({ online }) {
  return (
    <StatusPill tone={online ? "success" : "neutral"}>
      {online ? "Online" : "Offline"}
    </StatusPill>
  );
}

export { RIDE_ICONS };
