"use client";

import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, Loader2, Send } from "lucide-react";
import FileUpload from "@/components/ui/file-upload";
import CopyButton from "@/components/ui/copy";
import { Input, Select, Textarea, FormError } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency } from "@/lib/format";

export default function TopUpForm({ paymentInstructions, onCreated, compact = false }) {
  const toast = useToast();
  const accounts = paymentInstructions?.accounts || [];
  const methods = useMemo(() => {
    const list = accounts.map((account) => account.method).filter(Boolean);
    return Array.from(new Set([...list, "Other"]));
  }, [accounts]);

  const [form, setForm] = useState({
    amount: "",
    method: methods[0] || "Bank transfer",
    reference: "",
    note: "",
  });
  const [proof, setProof] = useState(null);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setErrors({});
    try {
      const data = await api("/api/driver/wallet/topups", {
        method: "POST",
        body: {
          amount: Number(form.amount),
          method: form.method,
          reference: form.reference,
          note: form.note,
          proofUrl: proof?.url || "",
        },
      });
      setCreated(data.request);
      toast.success("Top-up submitted for manual review.", "Request received");
      setForm((current) => ({ ...current, amount: "", reference: "", note: "" }));
      setProof(null);
      onCreated?.(data.request);
    } catch (err) {
      setError(errorMessage(err));
      if (err.details) setErrors(err.details);
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <div className="card-surface p-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-success/30 bg-success/10 text-success">
          <CheckCircle2 size={26} />
        </span>
        <h3 className="mt-4 font-display text-lg font-semibold text-strong">Top-up request submitted</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
          Reference <span className="font-mono text-gold">{created.requestNumber}</span> is awaiting manual
          verification. Your wallet will be credited after an administrator approves the transfer.
        </p>
        <button
          type="button"
          onClick={() => setCreated(null)}
          className="btn-outline btn-sm mt-5"
        >
          Submit another top-up
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <form onSubmit={submit} className="card-surface space-y-4 p-5" noValidate>
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
            <Banknote size={17} className="text-gold" /> Submit a top-up
          </h3>
          <p className="mt-1 text-xs text-muted">
            Transfer first, then submit the transaction reference. Minimum {formatCurrency(50)}.
          </p>
        </div>

        <FormError message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            min="50"
            step="1"
            required
            placeholder="1000"
            value={form.amount}
            onChange={(event) => update("amount", event.target.value)}
            error={errors.amount}
            hint="Rs"
          />
          <Select
            label="Payment method"
            value={form.method}
            onChange={(event) => update("method", event.target.value)}
            error={errors.method}
          >
            {methods.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Transaction reference"
          required
          placeholder="e.g. bank reference, TID or last 4 digits"
          value={form.reference}
          onChange={(event) => update("reference", event.target.value)}
          error={errors.reference}
          hint="Duplicate references are automatically rejected."
        />

        <FileUpload
          label="Payment proof (optional)"
          type="proof"
          accept="image/*,application/pdf"
          value={proof?.url || ""}
          onChange={setProof}
          hint="Screenshot or receipt, PNG/JPG/PDF up to 8 MB"
        />

        {!compact ? (
          <Textarea
            label="Note (optional)"
            rows={2}
            value={form.note}
            onChange={(event) => update("note", event.target.value)}
            placeholder="Anything the reviewer should know"
          />
        ) : null}

        <button type="submit" className="btn-gold w-full" disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          Submit for approval
        </button>
      </form>

      <div className="space-y-4">
        <div className="card-surface p-5">
          <h3 className="font-display text-base font-semibold text-strong">
            {paymentInstructions?.title || "Wallet top-up instructions"}
          </h3>
          {paymentInstructions?.note ? (
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{paymentInstructions.note}</p>
          ) : null}

          <div className="mt-4 space-y-3">
            {accounts.length ? (
              accounts.map((account, index) => (
                <div key={`${account.method}-${index}`} className="rounded-xl border border-line bg-ink-2 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-gold">{account.method}</p>
                    <CopyButton value={account.accountNumber} label="Copy" />
                  </div>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Account title</dt>
                      <dd className="text-right font-medium text-strong">{account.accountTitle}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Account number</dt>
                      <dd className="text-right font-mono text-strong">{account.accountNumber}</dd>
                    </div>
                    {account.bankName ? (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted">Bank</dt>
                        <dd className="text-right text-strong">{account.bankName}</dd>
                      </div>
                    ) : null}
                    {account.note ? (
                      <p className="pt-1 text-[11px] text-muted">{account.note}</p>
                    ) : null}
                  </dl>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-line bg-ink-2 p-4 text-xs text-muted">
                No payment accounts are configured yet. Contact RYDORA support for transfer details.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4 text-xs leading-relaxed text-gold-dark/90">
          <p className="font-semibold text-gold">How approval works</p>
          <p className="mt-1">
            An administrator verifies each transfer manually. Approved top-ups are credited instantly and
            recorded in your ledger. Rejected requests include a reason so you can resubmit.
          </p>
        </div>
      </div>
    </div>
  );
}
