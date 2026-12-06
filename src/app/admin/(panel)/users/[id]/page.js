"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPinned,
  Phone,
  ShieldAlert,
  Star,
  User,
  Wallet,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, EmptyState, SkeletonCard, Alert, KeyValue } from "@/components/ui/data-display";
import { StatusPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import RideListItem from "@/components/panel/RideListItem";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";

export default function AdminUserDetailPage() {
  const params = useParams();
  const id = params?.id;
  const toast = useToast();
  const { data, loading, error, refresh } = useResource(`/api/admin/users/${id}`);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const user = data?.user;
  const rides = data?.rides || [];
  const suspended = user?.status === "suspended";

  async function setStatus(reason) {
    await api(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: { status: suspended ? "active" : "suspended", reason: suspended ? "" : reason },
    });
    toast.success(
      suspended ? "Passenger account reactivated." : "Passenger account suspended and notified.",
      "Account updated",
    );
    refresh?.({ silent: true });
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading passenger…" backHref="/admin/users" />
        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
          <SkeletonCard rows={6} />
          <SkeletonCard rows={6} />
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div>
        <PageHeader title="Passenger not found" backHref="/admin/users" />
        <EmptyState
          icon={User}
          title="We could not load this account"
          description={error || "The passenger may have been removed."}
          action={
            <Link href="/admin/users" className="btn-gold btn-sm">
              Back to passengers
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Passenger account"
        title={user.name}
        description={`${user.email} · joined ${formatDate(user.createdAt)}`}
        backHref="/admin/users"
        backLabel="All passengers"
        actions={
          <>
            <StatusPill tone={suspended ? "error" : "success"}>
              {suspended ? "Suspended" : "Active"}
            </StatusPill>
            <button
              type="button"
              className={suspended ? "btn-gold btn-sm" : "btn-danger btn-sm"}
              onClick={() => setConfirmOpen(true)}
            >
              {suspended ? <CheckCircle2 size={14} /> : <Ban size={14} />}
              {suspended ? "Activate account" : "Suspend account"}
            </button>
          </>
        }
      />

      {suspended ? (
        <Alert tone="error" title="Account suspended" className="mb-5">
          {user.suspendedReason || "This passenger cannot book new rides until the account is reactivated."}
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <div className="card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar src={user.profileImage} name={user.name} size="2xl" ring />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-semibold text-strong">{user.name}</h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} /> {user.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={12} /> {user.phone || "No phone"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Star size={12} className="fill-gold text-gold" />
                    {(user.rating?.average || 5).toFixed(1)} ({user.rating?.count || 0} reviews)
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Rides</p>
                <p className="mt-0.5 text-lg font-semibold text-strong">{user.stats?.rides || 0}</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Completed</p>
                <p className="mt-0.5 text-lg font-semibold text-success">{user.stats?.completed || 0}</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Lifetime spend</p>
                <p className="mt-0.5 text-lg font-semibold text-gold">{formatCurrency(user.stats?.spent || 0)}</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Account</p>
                <p className="mt-0.5 text-lg font-semibold capitalize text-strong">{user.status}</p>
              </div>
            </div>
          </div>

          <div>
            <SectionTitle
              title="Recent rides"
              description="Latest 20 trips requested by this passenger."
              action={
                <Link href="/admin/rides" className="text-xs font-semibold text-gold hover:text-gold-dark">
                  All rides
                </Link>
              }
            />
            {rides.length ? (
              <div className="space-y-3">
                {rides.map((ride) => (
                  <RideListItem
                    key={ride.id}
                    ride={ride}
                    href={`/admin/rides/${ride.id}`}
                    counterpart="driver"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={MapPinned}
                title="No rides yet"
                description="This passenger has not requested a ride."
              />
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <ShieldAlert size={16} className="text-gold" /> Account details
            </h3>
            <dl className="mt-4 grid gap-4">
              <KeyValue label="Account ID" value={<span className="font-mono text-[11px]">{user.id}</span>} />
              <KeyValue label="Status" value={<StatusPill tone={suspended ? "error" : "success"}>{suspended ? "Suspended" : "Active"}</StatusPill>} />
              <KeyValue label="Rating" value={`${(user.rating?.average || 5).toFixed(1)} / 5`} />
              <KeyValue label="Total rides" value={user.totalRides || 0} />
              <KeyValue
                label="Last login"
                value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "—"}
              />
              <KeyValue label="Joined" value={formatDate(user.createdAt)} />
            </dl>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <CalendarDays size={16} className="text-gold" /> Moderation
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Suspending a passenger blocks new bookings immediately and sends them an in-app notice. Existing
              active rides are not cancelled automatically — coordinate with the driver first.
            </p>
            <button
              type="button"
              className={suspended ? "btn-gold btn-sm mt-4 w-full" : "btn-danger btn-sm mt-4 w-full"}
              onClick={() => setConfirmOpen(true)}
            >
              {suspended ? <CheckCircle2 size={13} /> : <Ban size={13} />}
              {suspended ? "Reactivate passenger" : "Suspend passenger"}
            </button>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Wallet size={16} className="text-gold" /> Spend summary
            </h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Completed rides</dt>
                <dd className="font-semibold text-strong">{user.stats?.completed || 0}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Total spent</dt>
                <dd className="font-semibold text-gold">{formatCurrency(user.stats?.spent || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Average fare</dt>
                <dd className="font-semibold text-strong">
                  {formatCurrency(
                    user.stats?.completed ? (user.stats.spent || 0) / user.stats.completed : 0,
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      <ConfirmActionModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={setStatus}
        title={suspended ? "Reactivate this passenger?" : "Suspend this passenger?"}
        description={`${user.name} · ${user.email}`}
        confirmLabel={suspended ? "Activate account" : "Suspend account"}
        tone={suspended ? "gold" : "error"}
        requireReason={!suspended}
        reasonLabel="Suspension reason"
        reasonPlaceholder="Shared with the passenger and stored on the account."
      />
    </div>
  );
}
