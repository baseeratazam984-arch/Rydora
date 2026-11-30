"use client";

import { useState } from "react";
import Link from "next/link";
import { Banknote, FileText, RefreshCw, Wallet } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, SkeletonCard, EmptyState, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { TopUpStatusPill } from "@/components/ui/status";
import TopUpForm from "@/components/panel/TopUpForm";
import { formatCurrency, formatDateTime } from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export default function DriverTopUpsPage() {
  const { data, loading, error, refresh } = useResource("/api/driver/wallet/topups");
  const [filter, setFilter] = useState("all");

  const requests = data?.requests || [];
  const instructions = data?.paymentInstructions;
  const filtered = filter === "all" ? requests : requests.filter((request) => request.status === filter);
  const pendingTotal = requests
    .filter((request) => request.status === "pending")
    .reduce((sum, request) => sum + Number(request.amount || 0), 0);
  const approvedTotal = requests
    .filter((request) => request.status === "approved")
    .reduce((sum, request) => sum + Number(request.amount || 0), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Wallet top-ups"
        description="Transfer manually, then submit your reference. An administrator verifies every top-up before crediting your wallet."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              <RefreshCw size={14} /> Refresh
            </button>
            <Link href="/driver/wallet" className="btn-outline btn-sm">
              <Wallet size={14} /> Wallet ledger
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      ) : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Pending value</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{formatCurrency(pendingTotal)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Approved top-ups</p>
          <p className="mt-1 font-display text-lg font-semibold text-success">{formatCurrency(approvedTotal)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Requests submitted</p>
          <p className="mt-1 font-display text-lg font-semibold text-white">{requests.length}</p>
        </div>
      </div>

      <TopUpForm
        paymentInstructions={instructions}
        onCreated={() => refresh?.({ silent: true })}
      />

      <div className="mt-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitle title="Your top-up requests" description="Manual review status and reviewer notes." className="mb-0" />
          <Tabs tabs={FILTERS} value={filter} onChange={setFilter} size="sm" />
        </div>

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard rows={2} />
            <SkeletonCard rows={2} />
          </div>
        ) : filtered.length ? (
          <div className="space-y-3">
            {filtered.map((request) => (
              <div key={request.id} className="card-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-[11px] text-gold">{request.requestNumber}</p>
                      <TopUpStatusPill status={request.status} />
                    </div>
                    <p className="mt-1 font-display text-lg font-semibold text-white">
                      {formatCurrency(request.amount)}
                      <span className="ml-2 text-xs font-normal text-muted">{request.method}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Reference {request.reference} · {formatDateTime(request.createdAt)}
                    </p>
                    {request.reviewedAt ? (
                      <p className="mt-0.5 text-[11px] text-muted">
                        Reviewed {formatDateTime(request.reviewedAt)}
                        {request.walletBalanceAfter != null
                          ? ` · balance after ${formatCurrency(request.walletBalanceAfter)}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {request.proofUrl ? (
                      <a
                        href={request.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-dark btn-sm"
                      >
                        <FileText size={13} /> View proof
                      </a>
                    ) : null}
                  </div>
                </div>

                {request.note ? (
                  <p className="mt-2 rounded-lg bg-white/[0.03] px-2.5 py-2 text-[11px] text-muted">
                    Your note: {request.note}
                  </p>
                ) : null}
                {request.status === "rejected" && request.rejectionReason ? (
                  <p className="mt-2 rounded-lg border border-error/25 bg-error/[0.06] px-2.5 py-2 text-[11px] text-error">
                    Rejected: {request.rejectionReason}
                  </p>
                ) : null}
                {request.status === "pending" ? (
                  <p className="mt-2 rounded-lg border border-gold/20 bg-gold/[0.05] px-2.5 py-2 text-[11px] text-gold-light/90">
                    Awaiting manual verification. Your wallet will be credited as soon as an administrator approves
                    the transfer.
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Banknote}
            title={filter === "all" ? "No top-up requests yet" : `No ${filter} requests`}
            description="Submit a transfer reference above and it will appear here with its review status."
          />
        )}
      </div>
    </div>
  );
}
