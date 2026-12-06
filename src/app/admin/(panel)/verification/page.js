"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  FileText,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { VerificationPill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { DOCUMENT_TYPES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const TABS = [
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export default function AdminVerificationPage() {
  const toast = useToast();
  const [status, setStatus] = useState("pending");
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState("approve");

  const { data, loading, error, refresh } = useResource(
    `/api/admin/drivers?verificationStatus=${status}&limit=50`,
  );
  const drivers = data?.drivers || [];
  const counts = data?.counts || {};

  function open(driver, nextAction) {
    setTarget(driver);
    setAction(nextAction);
  }

  async function confirm(reason) {
    if (!target) return;
    if (action === "approve") {
      await api(`/api/admin/drivers/${target.id}`, { method: "PATCH", body: { action: "approve" } });
      toast.success(`${target.name} is verified and can go online.`, "Driver approved");
    } else {
      await api(`/api/admin/drivers/${target.id}`, {
        method: "PATCH",
        body: { action: "reject", reason },
      });
      toast.success(`${target.name} was notified with the rejection reason.`, "Application rejected");
    }
    refresh?.({ silent: true });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Compliance"
        title="Driver verification queue"
        description="Review identity, license and vehicle documents before drivers can accept rides."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={loading}>
              Refresh
            </button>
            <Link href="/admin/drivers" className="btn-gold btn-sm">
              All drivers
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
          tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
          value={status}
          onChange={setStatus}
          size="sm"
        />
        <span className="chip-gold">
          <ShieldCheck size={12} /> {counts.pending || 0} awaiting review
        </span>
      </div>

      {status === "pending" && !loading && drivers.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title="Verification queue is clear"
          description="Every driver application has been reviewed. New submissions will appear here instantly."
        />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} rows={5} />
          ))}
        </div>
      ) : drivers.length ? (
        <div className="space-y-4">
          {drivers.map((driver) => (
            <div key={driver.id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar src={driver.profileImage} name={driver.name} size="md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-strong">{driver.name}</p>
                      <VerificationPill status={driver.verificationStatus} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {driver.email} · {driver.phone || "No phone"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Submitted {driver.submittedAt ? formatDateTime(driver.submittedAt) : "—"} ·{" "}
                      {driver.vehicle
                        ? `${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plateNumber}`
                        : "Vehicle not set"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/drivers/${driver.id}`} className="btn-dark btn-sm">
                    Full profile
                  </Link>
                  {driver.verificationStatus !== "approved" ? (
                    <button type="button" className="btn-gold btn-sm" onClick={() => open(driver, "approve")}>
                      <CheckCircle2 size={13} /> Approve
                    </button>
                  ) : null}
                  {driver.verificationStatus !== "rejected" ? (
                    <button type="button" className="btn-outline btn-sm" onClick={() => open(driver, "reject")}>
                      <XCircle size={13} /> Reject
                    </button>
                  ) : null}
                </div>
              </div>

              {driver.verificationNote ? (
                <p className="mt-3 rounded-lg border border-error/25 bg-error/[0.06] px-2.5 py-2 text-[11px] text-error">
                  Reviewer note: {driver.verificationNote}
                </p>
              ) : null}

              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {(driver.documents || []).length ? (
                  driver.documents.map((doc) => (
                    <a
                      key={doc.id || doc.type}
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 rounded-xl border border-line bg-ink-2 p-3 transition hover:border-gold/40"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-card text-gold">
                        <FileText size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-strong">
                          {doc.label || DOCUMENT_TYPES.find((item) => item.id === doc.type)?.label || doc.type}
                        </span>
                        <span className="block truncate text-[10px] capitalize text-muted">
                          {doc.status || "pending"} · open file
                        </span>
                      </span>
                    </a>
                  ))
                ) : (
                  <p className="sm:col-span-2 xl:col-span-4 rounded-xl border border-dashed border-line bg-ink-2 px-4 py-4 text-center text-xs text-muted">
                    No documents uploaded yet.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={UserCheck}
          title={`No ${status} drivers`}
          description="Switch filters to see other applications, or check back after new registrations."
        />
      )}

      <ConfirmActionModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={confirm}
        title={action === "approve" ? "Approve driver documents?" : "Reject driver documents?"}
        description={target ? `${target.name} · ${target.email}` : ""}
        confirmLabel={action === "approve" ? "Approve driver" : "Reject application"}
        tone={action === "approve" ? "gold" : "error"}
        requireReason={action === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="Tell the driver exactly what to fix before resubmitting."
      >
        <p className="rounded-xl border border-line bg-ink-2 px-3 py-2.5 text-xs leading-relaxed text-muted">
          {action === "approve"
            ? "Check that the name, license number and vehicle registration match the profile before approving."
            : "The driver cannot go online until they upload corrected documents and you approve them."}
        </p>
      </ConfirmActionModal>
    </div>
  );
}
