"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Search, Users } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All passengers" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE = 12;

export default function AdminUsersPage() {
  const toast = useToast();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(null);

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (status !== "all") params.set("status", status);
  if (query) params.set("q", query);

  const { data, loading, error, refresh } = useResource(`/api/admin/users?${params.toString()}`);
  const users = data?.users || [];
  const total = data?.total || 0;

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  async function setAccountStatus(reason) {
    if (!target) return;
    const nextStatus = target.status === "suspended" ? "active" : "suspended";
    await api(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      body: { status: nextStatus, reason: nextStatus === "suspended" ? reason : "" },
    });
    toast.success(
      nextStatus === "suspended"
        ? `${target.name} has been suspended and notified.`
        : `${target.name} can book rides again.`,
      "Passenger updated",
    );
    refresh?.({ silent: true });
  }

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Passengers"
        description="Search rider accounts, review trip spend and suspend abusive accounts."
        actions={
          <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
            Refresh
          </button>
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
        <Tabs tabs={FILTERS} value={status} onChange={changeStatus} size="sm" />
        <form onSubmit={search} className="flex gap-2 sm:w-80">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search name, email or phone"
              className="input-base py-2.5 pl-9 text-sm"
              aria-label="Search passengers"
            />
          </div>
          <button type="submit" className="btn-gold btn-sm">
            Search
          </button>
        </form>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Matching passengers</p>
          <p className="mt-1 font-display text-lg font-semibold text-white">{formatNumber(total)}</p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Suspended in view</p>
          <p className="mt-1 font-display text-lg font-semibold text-error">
            {users.filter((user) => user.status === "suspended").length}
          </p>
        </div>
        <div className="card-surface px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Lifetime spend in view</p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">
            {formatCurrency(users.reduce((sum, user) => sum + Number(user.stats?.spent || 0), 0))}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} rows={2} />
          ))}
        </div>
      ) : users.length ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-card text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-3">Passenger</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Rides</th>
                  <th className="px-4 py-3">Spent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={user.profileImage} name={user.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{user.name}</p>
                          <p className="truncate text-[11px] text-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{user.phone || "—"}</td>
                    <td className="px-4 py-3 text-xs text-white">{user.stats?.rides || 0}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-gold">
                      {formatCurrency(user.stats?.spent || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={user.status === "suspended" ? "error" : "success"}>
                        {user.status === "suspended" ? "Suspended" : "Active"}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/users/${user.id}`} className="btn-dark btn-sm">
                          View
                        </Link>
                        <button
                          type="button"
                          className={user.status === "suspended" ? "btn-outline btn-sm" : "btn-danger btn-sm"}
                          onClick={() => setTarget(user)}
                        >
                          {user.status === "suspended" ? <CheckCircle2 size={13} /> : <Ban size={13} />}
                          {user.status === "suspended" ? "Activate" : "Suspend"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} />
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title={query ? "No passengers match your search" : "No passengers yet"}
          description={
            query
              ? "Try a different name, email address or phone number."
              : "Rider accounts appear here as soon as people register."
          }
        />
      )}

      <ConfirmActionModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={setAccountStatus}
        title={target?.status === "suspended" ? "Reactivate passenger?" : "Suspend passenger?"}
        description={
          target
            ? `${target.name} · ${target.email}`
            : "Choose how this account should be handled."
        }
        confirmLabel={target?.status === "suspended" ? "Activate account" : "Suspend account"}
        tone={target?.status === "suspended" ? "gold" : "error"}
        requireReason={target?.status !== "suspended"}
        reasonLabel="Suspension reason"
        reasonPlaceholder="This reason is shared with the passenger and stored on the account."
      />
    </div>
  );
}
