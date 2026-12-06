"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Ban,
  Car,
  CheckCircle2,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { OnlinePill, StatusPill, VerificationPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { formatCurrency, formatDate } from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All drivers" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const PAGE_SIZE = 12;

export default function AdminDriversPage() {
  const toast = useToast();
  const [verification, setVerification] = useState("all");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(null);
  const [mode, setMode] = useState("status");

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (verification !== "all") params.set("verificationStatus", verification);
  if (query) params.set("q", query);

  const { data, loading, error, refresh } = useResource(`/api/admin/drivers?${params.toString()}`);
  const drivers = data?.drivers || [];
  const total = data?.total || 0;
  const counts = data?.counts || {};

  function changeFilter(next) {
    setVerification(next);
    setPage(1);
  }

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  function openStatus(driver) {
    setMode("status");
    setTarget(driver);
  }

  function openApprove(driver) {
    setMode("approve");
    setTarget(driver);
  }

  async function confirmAction(reason) {
    if (!target) return;
    if (mode === "approve") {
      await api(`/api/admin/drivers/${target.id}`, {
        method: "PATCH",
        body: { action: "approve" },
      });
      toast.success(`${target.name} is approved and can go online.`, "Driver approved");
    } else {
      const nextStatus = target.status === "suspended" ? "active" : "suspended";
      await api(`/api/admin/drivers/${target.id}`, {
        method: "PATCH",
        body: { status: nextStatus, reason: nextStatus === "suspended" ? reason : "" },
      });
      toast.success(
        nextStatus === "suspended"
          ? `${target.name} has been suspended.`
          : `${target.name} can receive rides again.`,
        "Driver updated",
      );
    }
    refresh?.({ silent: true });
  }

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Drivers"
        description="Review partner accounts, verification status, online presence and wallet health."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/verification" className="btn-gold btn-sm">
              <ShieldCheck size={14} /> Verification queue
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

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={FILTERS.map((filter) => ({
            ...filter,
            count: filter.value === "all" ? undefined : counts[filter.value],
          }))}
          value={verification}
          onChange={changeFilter}
          size="sm"
        />
        <form onSubmit={search} className="flex gap-2 sm:w-80">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search driver name, email or phone"
              className="input-base py-2.5 pl-9 text-sm"
              aria-label="Search drivers"
            />
          </div>
          <button type="submit" className="btn-gold btn-sm">
            Search
          </button>
        </form>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Matching drivers</p>
          <p className="mt-1 font-display text-lg font-semibold text-strong">{total}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Approved</p>
          <p className="mt-1 font-display text-lg font-semibold text-success">{counts.approved || 0}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Pending review</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{counts.pending || 0}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Online in view</p>
          <p className="mt-1 font-display text-lg font-semibold text-strong">
            {drivers.filter((driver) => driver.isOnline).length}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} rows={3} />
          ))}
        </div>
      ) : drivers.length ? (
        <div className="space-y-3">
          {drivers.map((driver) => (
            <div key={driver.id} className="card-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar src={driver.profileImage} name={driver.name} size="md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-strong">{driver.name}</p>
                      <VerificationPill status={driver.verificationStatus} />
                      <OnlinePill online={driver.isOnline} />
                      {driver.status === "suspended" ? (
                        <StatusPill tone="error">Suspended</StatusPill>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {driver.email} · {driver.phone || "No phone"}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Star size={11} className="fill-gold text-gold" />
                        {(driver.rating?.average || 5).toFixed(1)} ({driver.rating?.count || 0})
                      </span>
                      <span>{driver.completedRides || 0} completed</span>
                      <span className="inline-flex items-center gap-1">
                        <Car size={11} className="text-gold" />
                        {driver.vehicle
                          ? `${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plateNumber}`
                          : "Vehicle not set"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wallet size={11} className="text-gold" />
                        {formatCurrency(driver.wallet?.balance || 0)}
                      </span>
                      <span>Joined {formatDate(driver.createdAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {driver.verificationStatus !== "approved" ? (
                    <button type="button" className="btn-gold btn-sm" onClick={() => openApprove(driver)}>
                      <CheckCircle2 size={13} /> Approve
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={driver.status === "suspended" ? "btn-outline btn-sm" : "btn-danger btn-sm"}
                    onClick={() => openStatus(driver)}
                  >
                    {driver.status === "suspended" ? <CheckCircle2 size={13} /> : <Ban size={13} />}
                    {driver.status === "suspended" ? "Activate" : "Suspend"}
                  </button>
                  <Link href={`/admin/drivers/${driver.id}`} className="btn-dark btn-sm">
                    View profile
                  </Link>
                </div>
              </div>

              {driver.verificationStatus === "rejected" && driver.verificationNote ? (
                <p className="mt-3 rounded-lg border border-error/25 bg-error/[0.06] px-2.5 py-2 text-[11px] text-error">
                  Rejection reason: {driver.verificationNote}
                </p>
              ) : null}

              {driver.wallet?.pendingCommission > 0 ? (
                <p className="mt-2 rounded-lg border border-gold/25 bg-gold/[0.06] px-2.5 py-2 text-[11px] text-gold-dark/90">
                  Pending commission debt: {formatCurrency(driver.wallet.pendingCommission)}
                </p>
              ) : null}
            </div>
          ))}
          <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
            <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} className="border-t-0" />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Car}
          title={query ? "No drivers match your search" : "No drivers in this filter"}
          description={
            query
              ? "Try a different name, email address or phone number."
              : "Driver applications appear here as soon as partners register."
          }
          action={
            <Link href="/admin/verification" className="btn-gold btn-sm">
              Open verification queue
            </Link>
          }
        />
      )}

      <ConfirmActionModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={confirmAction}
        title={
          mode === "approve"
            ? "Approve this driver?"
            : target?.status === "suspended"
              ? "Reactivate this driver?"
              : "Suspend this driver?"
        }
        description={target ? `${target.name} · ${target.email}` : ""}
        confirmLabel={
          mode === "approve"
            ? "Approve driver"
            : target?.status === "suspended"
              ? "Activate account"
              : "Suspend account"
        }
        tone={mode === "approve" || target?.status === "suspended" ? "gold" : "error"}
        requireReason={mode === "status" && target?.status !== "suspended"}
        reasonLabel="Suspension reason"
        reasonPlaceholder="Shared with the driver and stored on the account."
      >
        {mode === "approve" ? (
          <p className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3 py-2.5 text-xs leading-relaxed text-gold-dark/90">
            Approving marks every uploaded document as verified and lets the driver go online. Make sure the
            documents match the vehicle and identity on file.
          </p>
        ) : null}
      </ConfirmActionModal>
    </div>
  );
}
