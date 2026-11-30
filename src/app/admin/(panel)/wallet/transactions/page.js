"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, FileText } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";

const TYPES = [
  { value: "all", label: "All entries" },
  { value: "topup", label: "Top-ups" },
  { value: "commission", label: "Commission" },
  { value: "commission_pending", label: "Pending commission" },
  { value: "commission_settlement", label: "Settlement" },
  { value: "adjustment", label: "Adjustments" },
  { value: "withdrawal", label: "Withdrawals" },
];

const PAGE_SIZE = 20;

export default function AdminLedgerPage() {
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (type !== "all") params.set("type", type);

  const { data, loading, error, refresh } = useResource(`/api/admin/wallet/transactions?${params.toString()}`);
  const transactions = data?.transactions || [];
  const total = data?.total || 0;
  const totals = data?.totals || {};
  const credits = Number(totals.credit || 0);
  const debits = Number(totals.debit || 0);

  function changeType(next) {
    setType(next);
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Wallet ledger"
        description="Every credit and debit written to driver wallets, including top-ups, commission, debt settlements and manual adjustments."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/wallet/topups" className="btn-gold btn-sm">
              <FileText size={14} /> Top-up queue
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

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Entries in view</p>
          <p className="mt-1 font-display text-lg font-semibold text-white">{total}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-muted">
            <ArrowDownLeft size={11} className="text-success" /> Credits in view
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-success">{formatCurrency(credits)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-muted">
            <ArrowUpRight size={11} className="text-gold" /> Debits in view
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{formatCurrency(debits)}</p>
        </div>
      </div>

      <div className="mb-5">
        <Tabs
          tabs={TYPES}
          value={type}
          onChange={changeType}
          size="sm"
          className="max-w-full"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} rows={3} />
          ))}
        </div>
      ) : transactions.length ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-card text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Entry</th>
                  <th className="px-4 py-3">Direction</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Balance after</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {transactions.map((transaction) => {
                  const credit = transaction.direction === "credit";
                  return (
                    <tr key={transaction.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/drivers/${transaction.driver?.id}`}
                          className="flex items-center gap-2 font-semibold text-white hover:text-gold"
                        >
                          <Avatar
                            src={transaction.driver?.profileImage}
                            name={transaction.driver?.name || "Driver"}
                            size="xs"
                          />
                          <span className="max-w-[10rem] truncate">{transaction.driver?.name || "Driver"}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill tone={credit ? "success" : "gold"} dot={false}>
                          {humanize(transaction.type)}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3">
                        <span className={credit ? "text-success" : "text-gold"}>
                          {credit ? "Credit" : "Debit"}
                        </span>
                      </td>
                      <td className={`px-4 py-3 font-semibold ${credit ? "text-success" : "text-gold"}`}>
                        {credit ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="px-4 py-3 text-white">{formatCurrency(transaction.balanceAfter || 0)}</td>
                      <td className="max-w-[24rem] truncate px-4 py-3 text-muted">
                        {transaction.description || "—"}
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDateTime(transaction.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} />
        </div>
      ) : (
        <EmptyState
          icon={ArrowLeftRight}
          title="No ledger entries"
          description={
            type === "all"
              ? "Wallet activity appears here as soon as drivers top up or complete rides."
              : "No entries match this filter yet. Try a different entry type."
          }
        />
      )}
    </div>
  );
}
