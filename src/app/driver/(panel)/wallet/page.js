"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CreditCard,
  HandCoins,
  RefreshCw,
  ShieldCheck,
  Wallet as WalletIcon,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, StatCard, SkeletonCard, EmptyState, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { TopUpStatusPill } from "@/components/ui/status";
import CopyButton from "@/components/ui/copy";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";

const TYPE_LABEL = {
  topup: "Wallet top-up",
  commission: "Ride commission",
  commission_pending: "Pending commission",
  commission_settlement: "Commission settlement",
  adjustment: "Manual adjustment",
  withdrawal: "Withdrawal",
};

export default function DriverWalletPage() {
  const { data, loading, error, refresh } = useResource("/api/driver/wallet");
  const [tab, setTab] = useState("transactions");

  const wallet = data?.wallet || {};
  const eligibility = data?.eligibility || {};
  const transactions = data?.transactions || [];
  const topUps = data?.topUps || [];
  const pending = data?.pendingTopUps || 0;
  const instructions = data?.paymentInstructions;

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Driver wallet"
        description="Commission is deducted automatically after every completed ride. Top up manually when your balance runs low."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              <RefreshCw size={14} /> Refresh
            </button>
            <Link href="/driver/top-ups" className="btn-gold btn-sm">
              <Banknote size={14} /> Request top-up
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      ) : null}

      {!loading && eligibility && eligibility.eligible === false ? (
        <Alert tone="error" title="Wallet restriction active" className="mb-5">
          {eligibility.reason || "Your wallet does not meet the platform requirements to receive rides."}{" "}
          <Link href="/driver/top-ups" className="font-semibold underline">
            Top up now
          </Link>
        </Alert>
      ) : !loading ? (
        <Alert tone="success" title="Wallet healthy" className="mb-5">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} /> Your wallet meets the current platform rules and you are eligible for requests.
          </span>
        </Alert>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonCard key={index} rows={2} />
            ))}
          </div>
          <SkeletonCard rows={8} />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Available balance"
              value={formatCurrency(wallet.balance || 0)}
              icon={WalletIcon}
              hint="Used for ride commission"
            />
            <StatCard
              label="Pending commission"
              value={formatCurrency(wallet.pendingCommission || 0)}
              icon={HandCoins}
              tone={wallet.pendingCommission > 0 ? "error" : "success"}
              hint="Debt carried from low balance"
            />
            <StatCard
              label="Lifetime commission"
              value={formatCurrency(wallet.totalCommission || 0)}
              icon={ArrowUpRight}
              tone="neutral"
              hint={`${formatCurrency(wallet.totalSettled || 0)} settled from balance`}
            />
            <StatCard
              label="Total top-ups"
              value={formatCurrency(wallet.totalTopUps || 0)}
              icon={CreditCard}
              tone="success"
              hint={`${pending} pending request${pending === 1 ? "" : "s"}`}
            />
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="card-surface overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
                <SectionTitle
                  title="Wallet activity"
                  description="Every credit and debit recorded on your ledger."
                  className="mb-0"
                />
                <Tabs
                  tabs={[
                    { value: "transactions", label: "Ledger", count: transactions.length },
                    { value: "topups", label: "Top-ups", count: topUps.length },
                  ]}
                  value={tab}
                  onChange={setTab}
                  size="sm"
                />
              </div>

              {tab === "transactions" ? (
                transactions.length ? (
                  <div className="divide-y divide-line">
                    {transactions.map((transaction) => {
                      const credit = transaction.direction === "credit";
                      const Icon = credit ? ArrowDownLeft : ArrowUpRight;
                      return (
                        <div key={transaction.id} className="flex items-start gap-3 px-4 py-3.5">
                          <span
                            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${
                              credit
                                ? "border-success/25 bg-success/10 text-success"
                                : "border-gold/25 bg-gold/10 text-gold"
                            }`}
                          >
                            <Icon size={16} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-strong">
                                {TYPE_LABEL[transaction.type] || humanize(transaction.type)}
                              </p>
                              <p className={`shrink-0 text-sm font-semibold ${credit ? "text-success" : "text-gold"}`}>
                                {credit ? "+" : "−"}
                                {formatCurrency(transaction.amount)}
                              </p>
                            </div>
                            {transaction.description ? (
                              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{transaction.description}</p>
                            ) : null}
                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted/80">
                              <span>{formatDateTime(transaction.createdAt)}</span>
                              {transaction.balanceAfter != null ? (
                                <span>Balance after {formatCurrency(transaction.balanceAfter)}</span>
                              ) : null}
                              {transaction.pendingCommissionAfter > 0 ? (
                                <span>Pending {formatCurrency(transaction.pendingCommissionAfter)}</span>
                              ) : null}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={WalletIcon}
                    title="No wallet activity yet"
                    description="Commission deductions and top-ups will appear here after your first ride or approved transfer."
                  />
                )
              ) : topUps.length ? (
                <div className="divide-y divide-line">
                  {topUps.map((request) => (
                    <div key={request.id} className="px-4 py-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] text-gold">{request.requestNumber}</p>
                          <p className="mt-0.5 text-sm font-semibold text-strong">
                            {formatCurrency(request.amount)} · {request.method}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            Ref {request.reference} · {formatDateTime(request.createdAt)}
                          </p>
                        </div>
                        <TopUpStatusPill status={request.status} />
                      </div>
                      {request.status === "rejected" && request.rejectionReason ? (
                        <p className="mt-2 rounded-lg border border-error/25 bg-error/[0.06] px-2.5 py-2 text-[11px] text-error">
                          {request.rejectionReason}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Banknote}
                  title="No top-up requests"
                  description="Submit a transfer reference and our team will credit your wallet after manual verification."
                  action={
                    <Link href="/driver/top-ups" className="btn-gold btn-sm">
                      Request a top-up
                    </Link>
                  }
                />
              )}
            </div>

            <aside className="space-y-5">
              <div className="card-surface p-5">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
                  <CreditCard size={16} className="text-gold" /> How the wallet works
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    You collect the full fare in cash from the passenger.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    A flat commission is debited from this wallet after each completed ride.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    If the balance is insufficient, the difference becomes pending commission debt.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    Top-ups are approved manually after an administrator verifies your transfer.
                  </li>
                </ul>
                <Link href="/driver/top-ups" className="btn-outline btn-sm mt-4 w-full">
                  <Banknote size={13} /> Submit a top-up
                </Link>
              </div>

              {instructions?.accounts?.length ? (
                <div className="card-surface p-5">
                  <h3 className="font-display text-base font-semibold text-strong">Payment accounts</h3>
                  <p className="mt-1 text-[11px] text-muted">{instructions.title}</p>
                  <div className="mt-3 space-y-2.5">
                    {instructions.accounts.map((account, index) => (
                      <div key={`${account.method}-${index}`} className="rounded-xl border border-line bg-ink-2 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gold">{account.method}</p>
                          <CopyButton value={account.accountNumber} label="Copy" />
                        </div>
                        <p className="mt-1 text-xs font-semibold text-strong">{account.accountTitle}</p>
                        <p className="font-mono text-[11px] text-muted">{account.accountNumber}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
