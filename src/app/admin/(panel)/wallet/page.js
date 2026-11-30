"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Banknote,
  CreditCard,
  HandCoins,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import {
  PageHeader,
  SectionTitle,
  StatCard,
  SkeletonGrid,
  SkeletonCard,
  Alert,
  EmptyState,
} from "@/components/ui/data-display";
import { StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import { formatCurrency, formatDateTime, humanize, timeAgo } from "@/lib/format";

export default function AdminWalletPage() {
  const { data, loading, error, refresh } = useResource("/api/admin/wallet");

  const totals = data?.totals || {};
  const topWallets = data?.topWallets || [];
  const recentTopUps = data?.recentTopUps || [];
  const recentTransactions = data?.recentTransactions || [];

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Wallet control"
        description="Monitor driver balances, pending commission debt, manual top-ups and the full wallet ledger."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/wallet/topups" className="btn-gold btn-sm">
              <CreditCard size={14} /> Review top-ups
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

      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total driver balances"
            value={formatCurrency(totals.balance || 0)}
            icon={Wallet}
            hint={`${totals.wallets || 0} driver wallets`}
          />
          <StatCard
            label="Pending commission debt"
            value={formatCurrency(totals.pendingCommission || 0)}
            icon={HandCoins}
            tone={Number(totals.pendingCommission) > 0 ? "error" : "success"}
            hint="Owed by drivers with insufficient balance"
          />
          <StatCard
            label="Lifetime top-ups"
            value={formatCurrency(totals.totalTopUps || 0)}
            icon={Banknote}
            hint="Approved manual transfers credited"
          />
          <StatCard
            label="Commission collected"
            value={formatCurrency(totals.totalSettled || 0)}
            icon={TrendingUp}
            tone="success"
            hint={`${formatCurrency(totals.totalCommission || 0)} earned lifetime`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="card-surface p-5">
          <SectionTitle
            title="Highest wallet balances"
            description="Drivers holding the largest available balances."
            action={
              <Link href="/admin/drivers" className="text-xs font-semibold text-gold hover:text-gold-light">
                All drivers
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-3">
              <SkeletonCard rows={2} />
              <SkeletonCard rows={2} />
            </div>
          ) : topWallets.length ? (
            <ul className="divide-y divide-line">
              {topWallets.map((wallet) => (
                <li key={wallet.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={wallet.driver?.profileImage} name={wallet.driver?.name || "Driver"} size="sm" />
                    <div className="min-w-0">
                      <Link
                        href={`/admin/drivers/${wallet.driver?.id}`}
                        className="block truncate text-sm font-semibold text-white hover:text-gold"
                      >
                        {wallet.driver?.name || "Driver"}
                      </Link>
                      <p className="truncate text-[11px] text-muted">{wallet.driver?.email || "—"}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gold">{formatCurrency(wallet.balance || 0)}</p>
                    {Number(wallet.pendingCommission) > 0 ? (
                      <p className="text-[10px] font-semibold text-error">
                        {formatCurrency(wallet.pendingCommission)} pending
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted">No pending debt</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Wallet} title="No wallets yet" description="Driver wallets are created when drivers register." />
          )}
        </div>

        <div className="card-surface p-5">
          <SectionTitle
            title="Latest top-up requests"
            description="Manual transfers awaiting or recently reviewed."
            action={
              <Link
                href="/admin/wallet/topups"
                className="text-xs font-semibold text-gold hover:text-gold-light"
              >
                Open queue
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-3">
              <SkeletonCard rows={2} />
              <SkeletonCard rows={2} />
            </div>
          ) : recentTopUps.length ? (
            <ul className="divide-y divide-line">
              {recentTopUps.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {request.driver?.name || "Driver"}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {request.method} · {request.reference || request.requestNumber}
                    </p>
                    <p className="text-[10px] text-muted/70">{timeAgo(request.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gold">{formatCurrency(request.amount)}</span>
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
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CreditCard}
              title="No top-up requests"
              description="Drivers can request a manual top-up from their wallet page."
            />
          )}
        </div>
      </div>

      <div className="mt-6 card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <SectionTitle
            title="Recent ledger activity"
            description="Newest credits and debits across all driver wallets."
            className="mb-0"
          />
          <Link href="/admin/wallet/transactions" className="btn-dark btn-sm">
            <ArrowLeftRight size={13} /> Full ledger <ArrowRight size={13} />
          </Link>
        </div>
        {loading ? (
          <div className="p-5">
            <SkeletonCard rows={5} />
          </div>
        ) : recentTransactions.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-ink-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentTransactions.map((transaction) => {
                  const credit = transaction.direction === "credit";
                  return (
                    <tr key={String(transaction._id || transaction.id)} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        {transaction.driver?.name ? (
                          <Link
                            href={`/admin/drivers/${transaction.driver._id || transaction.driver.id}`}
                            className="font-semibold text-white hover:text-gold"
                          >
                            {transaction.driver.name}
                          </Link>
                        ) : (
                          <span className="text-muted">Driver</span>
                        )}
                      </td>
                      <td className="px-4 py-3 capitalize text-muted">
                        {String(transaction.type || "").replace(/_/g, " ")}
                      </td>
                      <td className={`px-4 py-3 font-semibold ${credit ? "text-success" : "text-gold"}`}>
                        {credit ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="max-w-[22rem] truncate px-4 py-3 text-muted">
                        {transaction.description || "—"}
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDateTime(transaction.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-xs text-muted">No wallet transactions recorded yet.</p>
        )}
      </div>
    </div>
  );
}
