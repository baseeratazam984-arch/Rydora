"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Textarea, FormError } from "@/components/ui/form";
import { errorMessage } from "@/lib/client";

const TONES = {
  gold: "btn-gold",
  success: "btn-gold",
  error: "btn-danger",
};

export default function ConfirmActionModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "gold",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Add a short explanation for the record…",
  minReasonLength = 3,
  children,
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setReason("");
    setError("");
    setBusy(false);
  }, [open]);

  async function submit() {
    setError("");
    const value = reason.trim();
    if (requireReason && value.length < minReasonLength) {
      setError(`Please provide a reason of at least ${minReasonLength} characters.`);
      return;
    }
    setBusy(true);
    try {
      await onConfirm?.(value);
      setBusy(false);
      onClose?.();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-dark btn-sm" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`${TONES[tone] || TONES.gold} btn-sm`}
            onClick={submit}
            disabled={busy}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {children}
        {requireReason ? (
          <Textarea
            label={reasonLabel}
            rows={3}
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={reasonPlaceholder}
            maxLength={300}
          />
        ) : null}
        <FormError message={error} />
      </div>
    </Modal>
  );
}
