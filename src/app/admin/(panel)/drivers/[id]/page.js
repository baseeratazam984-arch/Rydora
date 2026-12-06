"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Ban,
  Car,
  CheckCircle2,
  CreditCard,
  FileText,
  HandCoins,
  Mail,
  MapPinned,
  MessageSquare,
  Phone,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import {
  PageHeader,
  SectionTitle,
  StatCard,
  EmptyState,
  SkeletonCard,
  Alert,
  KeyValue,
} from "@/components/ui/data-display";
import { OnlinePill, StatusPill, VerificationPill, Rating } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import RideListItem from "@/components/panel/RideListItem";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import WalletAdjustModal from "@/components/admin/WalletAdjustModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { DOCUMENT_TYPES } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";

export default function AdminDriverDetailPage() {
  const params = useParams();
  const id = params?.id;
  const toast = useToast();
  const { data, loading, error, refresh } = useResource(`/api/admin/drivers/${id}`);
  const [action, setAction] = useState(null);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const driver = data?.driver;
  const wallet = data?.wallet || {};
  const transactions = data?.transactions || [];
  const rides = data?.rides || [];
  const commissions = data?.commissions || [];
  const reviews = data?.reviews || [];
  const stats = data?.stats || {};
  const suspended = driver?.status === "suspended";

  async function runAction(reason) {
    if (!driver || !action) return;
    if (action === "approve") {
      await api(`/api/admin/drivers/${id}`, { method: "PATCH", body: { action: "approve" } });
      toast.success("Driver approved. They can now go online.", "Verification complete");
    } else if (action === "reject") {
      await api(`/api/admin/drivers/${id}`, { method: "PATCH", body: { action: "reject", reason } });
      toast.success("Driver notified with your rejection reason.", "Verification rejected");
    } else {
      await api(`/api/admin/drivers/${id}`, {
        method: "PATCH",
        body: { status: suspended ? "active" : "suspended", reason: suspended ? "" : reason },
      });
      toast.success(suspended ? "Driver reactivated." : "Driver suspended.", "Account updated");
    }
    refresh?.({ silent: true });
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading driver…" backHref="/admin/drivers" />
        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
          <SkeletonCard rows={8} />
          <SkeletonCard rows={8} />
        </div>
      </div>
    );
  }

  if (error || !driver) {
    return (
      <div>
        <PageHeader title="Driver not found" backHref="/admin/drivers" />
        <EmptyState
          icon={Car}
          title="We could not load this driver"
          description={error || "The driver account may have been removed."}
          action={
            <Link href="/admin/drivers" className="btn-gold btn-sm">
              Back to drivers
            </Link>
          }
        />
      </div>
    );
  }

  const vehicle = driver.vehicle;

  return (
    <div>
      <PageHeader
        eyebrow="Driver account"
        title={driver.name}
        description={`${driver.email} · joined ${formatDate(driver.createdAt)}`}
        backHref="/admin/drivers"
        backLabel="All drivers"
        actions={
          <>
            <VerificationPill status={driver.verificationStatus} />
            <OnlinePill online={driver.isOnline} />
            {driver.verificationStatus !== "approved" ? (
              <button type="button" className="btn-gold btn-sm" onClick={() => setAction("approve")}>
                <CheckCircle2 size={14} /> Approve
              </button>
            ) : null}
            {driver.verificationStatus === "pending" ? (
              <button type="button" className="btn-outline btn-sm" onClick={() => setAction("reject")}>
                <XCircle size={14} /> Reject
              </button>
            ) : null}
            <button
              type="button"
              className={suspended ? "btn-gold btn-sm" : "btn-danger btn-sm"}
              onClick={() => setAction("status")}
            >
              {suspended ? <CheckCircle2 size={14} /> : <Ban size={14} />}
              {suspended ? "Activate" : "Suspend"}
            </button>
          </>
        }
      />

      {suspended ? (
        <Alert tone="error" title="Driver suspended" className="mb-5">
          {driver.suspendedReason || "This driver cannot go online or accept new rides until reactivated."}
        </Alert>
      ) : null}

      {driver.verificationStatus === "rejected" && driver.verificationNote ? (
        <Alert tone="error" title="Verification rejected" className="mb-5">
          {driver.verificationNote}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Completed rides"
          value={stats.completed || driver.completedRides || 0}
          icon={MapPinned}
          tone="success"
          hint={`${stats.cancelled || 0} cancelled`}
        />
        <StatCard
          label="Wallet balance"
          value={formatCurrency(wallet.balance || 0)}
          icon={Wallet}
          hint={`${formatCurrency(wallet.pendingCommission || 0)} pending commission`}
        />
        <StatCard
          label="Lifetime commission"
          value={formatCurrency(wallet.totalCommission || 0)}
          icon={HandCoins}
          hint={`${formatCurrency(wallet.totalSettled || 0)} settled`}
        />
        <StatCard
          label="Lifetime top-ups"
          value={formatCurrency(wallet.totalTopUps || 0)}
          icon={CreditCard}
          tone="neutral"
          hint={`${formatCurrency(wallet.totalEarned || 0)} driver earnings`}
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <div className="card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar src={driver.profileImage} name={driver.name} size="2xl" ring />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-semibold text-strong">{driver.name}</h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} /> {driver.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={12} /> {driver.phone || "No phone"}
                  </span>
                  <Rating value={driver.rating?.average} count={driver.rating?.count} size={12} />
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {driver.currentAddress || "No address on file"} · Last seen{" "}
                  {driver.lastSeenAt ? formatDateTime(driver.lastSeenAt) : "—"}
                </p>
              </div>
            </div>

            {vehicle ? (
              <div className="mt-5 rounded-xl border border-line bg-ink-2 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {vehicle.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={vehicle.photo}
                        alt="Vehicle"
                        className="h-16 w-20 rounded-lg border border-line object-cover"
                      />
                    ) : (
                      <span className="grid h-16 w-20 place-items-center rounded-lg border border-line bg-card text-gold">
                        <Car size={22} />
                      </span>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-strong">
                        {vehicle.make} {vehicle.model} · {vehicle.year}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {vehicle.color} · {vehicle.seats} seats ·{" "}
                        <span className="capitalize">{vehicle.category}</span>
                      </p>
                    </div>
                  </div>
                  <span className="chip-gold font-mono">{vehicle.plateNumber}</span>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-line bg-ink-2 px-3 py-2.5 text-xs text-muted">
                This driver has not added vehicle details yet.
              </p>
            )}
          </div>

          <div className="card-surface p-5">
            <SectionTitle
              title="Verification documents"
              description="Private files uploaded by the driver. Opening a file requires an admin session."
              action={
                <span className="chip">
                  {driver.documents?.length || 0} file{driver.documents?.length === 1 ? "" : "s"}
                </span>
              }
            />
            {driver.documents?.length ? (
              <div className="space-y-3">
                {driver.documents.map((doc) => (
                  <div
                    key={doc.id || doc.type}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-ink-2 p-3.5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-card text-gold">
                        <FileText size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-strong">
                          {doc.label || DOCUMENT_TYPES.find((item) => item.id === doc.type)?.label || doc.type}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          Uploaded {formatDateTime(doc.uploadedAt)}
                        </p>
                        {doc.note ? <p className="mt-1 text-[11px] text-error">{doc.note}</p> : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill
                        tone={doc.status === "approved" ? "success" : doc.status === "rejected" ? "error" : "gold"}
                      >
                        {doc.status === "approved" ? "Approved" : doc.status === "rejected" ? "Rejected" : "Pending"}
                      </StatusPill>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="btn-dark btn-sm">
                        Open file
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-ink-2 px-4 py-8 text-center">
                <ShieldCheck size={24} className="mx-auto text-gold" />
                <p className="mt-2 text-sm font-medium text-strong">No documents uploaded</p>
                <p className="mt-1 text-xs text-muted">The driver must upload documents before approval.</p>
              </div>
            )}
          </div>

          <div>
            <SectionTitle
              title="Recent rides"
              description="Latest trips assigned to this driver."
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
                    counterpart="passenger"
                    actions={
                      ride.driverEarning ? (
                        <span className="chip-success">+{formatCurrency(ride.driverEarning)}</span>
                      ) : null
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={MapPinned} title="No rides yet" description="This driver has not completed any trips." />
            )}
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b border-line p-5">
              <SectionTitle
                title="Commission records"
                description="Platform commission settled from this driver's wallet."
                className="mb-0"
              />
            </div>
            {commissions.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-ink-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-4 py-3">Ride</th>
                      <th className="px-4 py-3">Fare</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3">Commission</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {commissions.map((record) => (
                      <tr key={record.id} className="bg-card/60">
                        <td className="px-4 py-3 font-mono text-[11px] text-gold">
                          {record.ride ? record.ride.slice(-6).toUpperCase() : "—"}
                        </td>
                        <td className="px-4 py-3 text-strong">{formatCurrency(record.fare)}</td>
                        <td className="px-4 py-3 text-muted">{record.rate}%</td>
                        <td className="px-4 py-3 font-semibold text-gold">
                          −{formatCurrency(record.commissionAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={record.status === "settled" ? "success" : "gold"}>
                            {record.status}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3 text-muted">{formatDate(record.completedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-xs text-muted">No commission records yet.</p>
            )}
          </div>

          {reviews.length ? (
            <div className="card-surface p-5">
              <SectionTitle title="Passenger reviews" description="What riders say about this driver." />
              <div className="space-y-3">
                {reviews.map((review) => (
                  <div key={review.id} className="rounded-xl border border-line bg-ink-2 p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-strong">{review.passenger}</p>
                      <Rating value={review.rating} showValue={false} size={12} />
                    </div>
                    {review.comment ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">“{review.comment}”</p>
                    ) : null}
                    <p className="mt-1 text-[10px] text-muted/70">{formatDate(review.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <ShieldCheck size={16} className="text-gold" /> Verification
            </h3>
            <dl className="mt-4 grid gap-4">
              <KeyValue label="Status" value={<VerificationPill status={driver.verificationStatus} />} />
              <KeyValue label="Submitted" value={driver.submittedAt ? formatDateTime(driver.submittedAt) : "—"} />
              <KeyValue label="Reviewed" value={driver.reviewedAt ? formatDateTime(driver.reviewedAt) : "Not yet"} />
              <KeyValue label="Account" value={suspended ? "Suspended" : "Active"} />
              <KeyValue label="Online" value={<OnlinePill online={driver.isOnline} />} />
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="btn-gold btn-sm" onClick={() => setAction("approve")}>
                <CheckCircle2 size={13} /> Approve
              </button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setAction("reject")}>
                <XCircle size={13} /> Reject
              </button>
            </div>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Wallet size={16} className="text-gold" /> Wallet
            </h3>
            <div className="mt-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Available balance</p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-gold">
                {formatCurrency(wallet.balance || 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {formatCurrency(wallet.pendingCommission || 0)} pending commission debt
              </p>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Lifetime commission</dt>
                <dd className="font-semibold text-strong">{formatCurrency(wallet.totalCommission || 0)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Total top-ups</dt>
                <dd className="font-semibold text-strong">{formatCurrency(wallet.totalTopUps || 0)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Total earnings</dt>
                <dd className="font-semibold text-success">{formatCurrency(wallet.totalEarned || 0)}</dd>
              </div>
            </dl>
            <button type="button" className="btn-outline btn-sm mt-4 w-full" onClick={() => setAdjustOpen(true)}>
              Adjust wallet balance
            </button>
          </div>

          <div className="card-surface p-5">
            <h3 className="font-display text-base font-semibold text-strong">Recent wallet activity</h3>
            {transactions.length ? (
              <ul className="mt-3 space-y-2.5">
                {transactions.slice(0, 8).map((transaction) => {
                  const credit = transaction.direction === "credit";
                  return (
                    <li key={transaction.id} className="flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium capitalize text-strong">{transaction.type.replace(/_/g, " ")}</p>
                        <p className="truncate text-[10px] text-muted">{transaction.description || formatDate(transaction.createdAt)}</p>
                      </div>
                      <span className={`shrink-0 font-semibold ${credit ? "text-success" : "text-gold"}`}>
                        {credit ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">No wallet activity yet.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <MessageSquare size={16} className="text-gold" /> Support
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Contact the driver directly about documents or account issues. Every suspension and rejection is
              recorded with the reason you provide.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {driver.phone ? (
                <a href={`tel:${driver.phone}`} className="btn-dark btn-sm">
                  <Phone size={13} /> Call
                </a>
              ) : null}
              <a href={`mailto:${driver.email}`} className="btn-dark btn-sm">
                <Mail size={13} /> Email
              </a>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmActionModal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        onConfirm={runAction}
        title={
          action === "approve"
            ? "Approve this driver?"
            : action === "reject"
              ? "Reject this application?"
              : suspended
                ? "Reactivate this driver?"
                : "Suspend this driver?"
        }
        description={`${driver.name} · ${driver.email}`}
        confirmLabel={
          action === "approve"
            ? "Approve driver"
            : action === "reject"
              ? "Reject application"
              : suspended
                ? "Activate account"
                : "Suspend account"
        }
        tone={action === "reject" || (action === "status" && !suspended) ? "error" : "gold"}
        requireReason={action === "reject" || (action === "status" && !suspended)}
        reasonLabel={action === "reject" ? "Rejection reason" : "Suspension reason"}
        reasonPlaceholder={
          action === "reject"
            ? "Tell the driver exactly what to fix before resubmitting."
            : "Shared with the driver and stored on the account."
        }
      >
        {action === "approve" ? (
          <p className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3 py-2.5 text-xs leading-relaxed text-gold-dark/90">
            Approving marks all uploaded documents as verified and allows the driver to go online immediately.
          </p>
        ) : null}
      </ConfirmActionModal>

      <WalletAdjustModal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        driver={driver}
        onDone={() => refresh?.({ silent: true })}
      />
    </div>
  );
}
