"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, HandCoins, Loader2, Send } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Input, Textarea, FormError } from "@/components/ui/form";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency, formatDistance, formatDuration } from "@/lib/format";

export default function DriverOfferModal({ ride, open, onClose, onSubmitted }) {
  const toast = useToast();
  const [kind, setKind] = useState("accept");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !ride) return;
    setKind("accept");
    setAmount(String(ride.offeredFare ?? ride.suggestedFare ?? ""));
    setMessage("");
    setError("");
    setErrors({});
  }, [open, ride]);

  if (!ride) return null;

  const commissionPercent = ride.commissionRate || 10;
  const numericAmount = Number(amount) || 0;
  const commission = Math.round(numericAmount * (commissionPercent / 100) * 100) / 100;
  const earning = Math.max(0, Math.round((numericAmount - commission) * 100) / 100);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setErrors({});
    try {
      await api(`/api/rides/${ride.id}/offers`, {
        method: "POST",
        body: {
          kind,
          amount: numericAmount,
          message: message.trim(),
        },
      });
      toast.success(
        kind === "accept"
          ? "You accepted the passenger's fare. Waiting for them to confirm."
          : `Counteroffer of ${formatCurrency(numericAmount)} sent.`,
        "Offer sent",
      );
      onSubmitted?.();
      onClose?.();
    } catch (err) {
      setError(errorMessage(err));
      if (err.details) setErrors(err.details);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={`Respond to ${ride.rideNumber}`}
      description={`${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`}
      size="md"
      footer={
        <>
          <button type="button" className="btn-dark btn-sm" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="driver-offer-form" className="btn-gold btn-sm" disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : kind === "accept" ? <CheckCircle2 size={14} /> : <Send size={14} />}
            {kind === "accept" ? "Accept fare" : "Send counteroffer"}
          </button>
        </>
      }
    >
      <form id="driver-offer-form" onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={error} />

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-line bg-ink-2 p-3 text-center">
          <div>
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Passenger fare</p>
            <p className="mt-1 text-sm font-semibold text-gold">{formatCurrency(ride.offeredFare)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Trip</p>
            <p className="mt-1 text-sm font-semibold text-strong">{formatDistance(ride.distanceKm)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Pickup</p>
            <p className="mt-1 text-sm font-semibold text-strong">
              {ride.distanceToPickupKm != null ? formatDistance(ride.distanceToPickupKm) : "—"}
            </p>
          </div>
        </div>

        <Segmented
          options={[
            { value: "accept", label: "Accept fare" },
            { value: "counter", label: "Counteroffer" },
          ]}
          value={kind}
          onChange={setKind}
          className="w-full"
        />

        <Input
          label={kind === "accept" ? "Fare you will collect" : "Your counteroffer"}
          type="number"
          min="1"
          step="1"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={errors.amount}
          hint={`Commission ${commissionPercent}% · you keep ${formatCurrency(earning)}`}
          disabled={kind === "accept"}
        />

        <Textarea
          label="Message to passenger (optional)"
          rows={2}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="e.g. I am 3 minutes away, white Corolla"
          maxLength={280}
          error={errors.message}
        />

        <div className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3 text-xs leading-relaxed text-gold-dark/90">
          <p className="flex items-center gap-1.5 font-semibold text-gold">
            <HandCoins size={14} /> Earnings estimate
          </p>
          <div className="mt-1.5 flex items-center justify-between">
            <span>Fare {formatCurrency(numericAmount)}</span>
            <span>Commission −{formatCurrency(commission)}</span>
            <span className="font-semibold text-gold">Keep {formatCurrency(earning)}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            You collect the fare in cash. Commission is deducted from your wallet when the ride completes.
          </p>
        </div>
      </form>
    </Modal>
  );
}
