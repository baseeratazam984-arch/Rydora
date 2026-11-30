"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea, FormError } from "@/components/ui/form";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency } from "@/lib/format";

export default function WalletAdjustModal({ open, onClose, driver, onDone }) {
  const toast = useToast();
  const [direction, setDirection] = useState("credit");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDirection("credit");
    setAmount("");
    setNote("");
    setError("");
    setErrors({});
    setBusy(false);
  }, [open]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setErrors({});
    setBusy(true);
    try {
      await api("/api/admin/wallet/adjust", {
        method: "POST",
        body: {
          driverId: driver?.id,
          amount: Number(amount),
          direction,
          note: note.trim(),
        },
      });
      toast.success(
        `${direction === "credit" ? "Credited" : "Debited"} ${formatCurrency(Number(amount) || 0)} for ${driver?.name || "driver"}.`,
        "Wallet updated",
      );
      onDone?.();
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
      title="Adjust driver wallet"
      description={`Manual ledger entry for ${driver?.name || "this driver"}. Every adjustment is recorded and the driver is notified.`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-dark btn-sm" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="wallet-adjust-form" className="btn-gold btn-sm" disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
            Apply adjustment
          </button>
        </>
      }
    >
      <form id="wallet-adjust-form" onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={error} />

        <Segmented
          options={[
            { value: "credit", label: "Credit wallet" },
            { value: "debit", label: "Debit wallet" },
          ]}
          value={direction}
          onChange={setDirection}
          className="w-full"
        />

        <Input
          label="Amount"
          type="number"
          min="0.01"
          step="1"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={errors.amount}
          hint="Debits cannot exceed the current available balance."
        />

        <Textarea
          label="Ledger note"
          rows={3}
          required
          minLength={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. Goodwill credit for a cancelled ride"
          error={errors.note}
          maxLength={300}
        />
      </form>
    </Modal>
  );
}
