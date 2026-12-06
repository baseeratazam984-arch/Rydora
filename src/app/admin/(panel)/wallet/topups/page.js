"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, ExternalLink, FileText, Search, XCircle } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import CopyButton from "@/components/ui/copy";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";

const FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All requests" },
];

const PAGE_SIZE = 12;

export default function AdminTopUpsPage() {
  const toast = useToast();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState(null);

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (status !== "all") params.set("status", status);
  if (query) params.set("q", query);

  const { data, loading, error, refresh } = useResource(`/api/admin/wallet/topups?${params.toString()}`);
  const requests = data?.requests || [];
  const total = data?.total || 0;
  const counts = data?.counts || {};
  const approvedTotal = data?.approvedTotal || 0;

  function changeFilter(next) {
    setStatus(next);
    setPage(1);
  }

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  async function review(reason) {
    if (!action) return;
    await api(`/api/admin/wallet/topups/${action.request.id}`, {
      method: "PATCH",
      body: { action: action.type, reason: action.type === "reject" ? reason : "" },
    });
    toast.success(
      action.type === "approve"
        ? `${formatCurrency(action.request.amount)} credited to ${action.request.driver?.name || "driver"}.`
        : `Request rejected. ${action.request.driver?.name || "The driver"} was notified.`,
      action.type === "approve" ? "Top-up approved" : "Top-up rejected",
    );
    refresh?.({ silent: true });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Top-up requests"
        description="Verify manual bank or wallet transfers before crediting driver balances. Approvals are idempotent and fully logged."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/wallet/transactions" className="btn-gold btn-sm">
              <FileText size={14} /> Wallet ledger
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}{" "}
          <button type="button" onClick={() => refresh()} className="font-semibold underline">
            Retry
          </button>
        </Alert>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Pending</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{counts.pending || 0}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Approved</p>
          <p className="mt-1 font-display text-lg font-semibold text-success">{counts.approved || 0}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Rejected</p>
          <p className="mt-1 font-display text-lg font-semibold text-error">{counts.rejected || 0}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Lifetime approved value</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{formatCurrency(approvedTotal)}</p>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={FILTERS.map((filter) => ({
            ...filter,
            count: filter.value === "all" ? undefined : counts[filter.value],
          }))}
          value={status}
          onChange={changeFilter}
          size="sm"
        />
        <form onSubmit={search} className="flex gap-2 sm:w-80">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Request #, reference or method"
              className="input-base py-2.5 pl-9 text-sm"
              aria-label="Search top-up requests"
            />
          </div>
          <button type="submit" className="btn-gold btn-sm">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} rows={4} />
          ))}
        </div>
      ) : requests.length ? (
        <div className="space-y-3">
          {requests.map((request) => (
            <div key={request.id} className="card-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar src={request.driver?.profileImage} name={request.driver?.name || "Driver"} size="md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/drivers/${request.driver?.id}`}
                        className="truncate font-semibold text-strong hover:text-gold"
                      >
                        {request.driver?.name || "Driver"}
                      </Link>
                      <StatusPill
                        tone={
                          request.status === "approved"
                            ? "success"
                            : request.status === "rejected"
                              ? "error"
                              : "gold"
                        }
                      >
                        {humanize(request.status)}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {request.driver?.email || "—"} · {request.driver?.phone || "No phone"}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                      <span className="font-mono text-gold">{request.requestNumber}</span>
                      <CopyButton value={request.requestNumber} label="Copy" />
                      <span>· {formatDateTime(request.createdAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-display text-xl font-semibold text-gold">{formatCurrency(request.amount)}</p>
                  <p className="text-[11px] text-muted">{request.method}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 rounded-xl border border-line bg-ink-2 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Transaction reference</p>
                  <p className="mt-0.5 font-mono text-strong">{request.reference || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Proof</p>
                  {request.proofUrl ? (
                    <a
                      href={request.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-semibold text-gold hover:text-gold-dark"
                    >
                      Open transfer proof <ExternalLink size={12} />
                    </a>
                  ) : (
                    <p className="mt-0.5 text-muted">No proof attached</p>
                  )}
                </div>
                {request.note ? (
                  <div className="sm:col-span-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Driver note</p>
                    <p className="mt-0.5 leading-relaxed text-strong/85">{request.note}</p>
                  </div>
                ) : null}
                {request.status === "rejected" && request.rejectionReason ? (
                  <div className="sm:col-span-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Rejection reason</p>
                    <p className="mt-0.5 leading-relaxed text-error">{request.rejectionReason}</p>
                  </div>
                ) : null}
                {request.status === "approved" ? (
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span>Reviewed {request.reviewedAt ? formatDateTime(request.reviewedAt) : "—"}</span>
                    <span>Wallet balance after credit: {formatCurrency(request.walletBalanceAfter || 0)}</span>
                  </div>
                ) : null}
              </div>

              {request.status === "pending" ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn-gold btn-sm"
                    onClick={() => setAction({ type: "approve", request })}
                  >
                    <CheckCircle2 size={13} /> Approve & credit
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => setAction({ type: "reject", request })}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                  <span className="text-[11px] text-muted">
                    Confirm the reference in your bank statement before approving.
                  </span>
                </div>
              ) : null}
            </div>
          ))}
          <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
            <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} className="border-t-0" />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={CreditCard}
          title={status === "pending" ? "No top-ups waiting" : "No requests in this filter"}
          description={
            query
              ? "Try a different request number, reference or payment method."
              : status === "pending"
                ? "Every manual transfer has been reviewed. New requests will appear here instantly."
                : "Switch filters to review other top-up requests."
          }
        />
      )}

      <ConfirmActionModal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        onConfirm={review}
        title={action?.type === "approve" ? "Approve this top-up?" : "Reject this top-up?"}
        description={
          action
            ? `${action.request.driver?.name || "Driver"} · ${formatCurrency(action.request.amount)} · ${action.request.reference}`
            : ""
        }
        confirmLabel={action?.type === "approve" ? "Approve & credit wallet" : "Reject request"}
        tone={action?.type === "approve" ? "gold" : "error"}
        requireReason={action?.type === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="Explain why the transfer could not be verified. The driver sees this message."
      >
        {action?.type === "approve" ? (
          <div className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3 py-2.5 text-xs leading-relaxed text-gold-dark/90">
            This credits {formatCurrency(action.request.amount)} to the driver wallet and writes a ledger entry.
            Approving twice is safe — the request can only settle once.
          </div>
        ) : null}
      </ConfirmActionModal>
    </div>
  );
}
