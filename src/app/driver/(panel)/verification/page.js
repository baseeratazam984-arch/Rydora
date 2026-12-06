"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Loader2,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { PageHeader, SectionTitle, Alert, KeyValue } from "@/components/ui/data-display";
import { VerificationPill, StatusPill } from "@/components/ui/status";
import FileUpload from "@/components/ui/file-upload";
import { FormError } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { DOCUMENT_TYPES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const EMPTY = Object.fromEntries(DOCUMENT_TYPES.map((doc) => [doc.id, null]));

function docTone(status) {
  return status === "approved" ? "success" : status === "rejected" ? "error" : "gold";
}

export default function DriverVerificationPage() {
  const { account, refresh } = useAuth();
  const toast = useToast();
  const [uploads, setUploads] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const existing = useMemo(() => {
    const map = new Map();
    (account?.documents || []).forEach((doc) => map.set(doc.type, doc));
    return map;
  }, [account]);

  const missingRequired = DOCUMENT_TYPES.filter(
    (doc) => doc.required && !existing.get(doc.id)?.url && !uploads[doc.id]?.url,
  );

  const pendingUploads = Object.entries(uploads)
    .filter(([, file]) => file?.url)
    .map(([type, file]) => ({
      type,
      label: DOCUMENT_TYPES.find((doc) => doc.id === type)?.label || type,
      url: file.url,
      publicId: file.publicId || "",
    }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!pendingUploads.length) {
      setError("Upload at least one document to submit for review.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/driver/documents", {
        method: "POST",
        body: { documents: pendingUploads },
      });
      await refresh?.({ silent: true });
      setUploads(EMPTY);
      toast.success("Documents submitted. An administrator will review them shortly.", "Submitted for review");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const status = account?.verificationStatus || "pending";

  return (
    <div>
      <PageHeader
        eyebrow="Compliance"
        title="Driver verification"
        description="Upload clear photos or PDFs of your license, ID and vehicle registration. Documents are stored privately."
        actions={
          <>
            <VerificationPill status={status} />
            <Link href="/driver" className="btn-dark btn-sm">
              Dashboard
            </Link>
          </>
        }
      />

      {status === "approved" ? (
        <Alert tone="success" title="You are verified" className="mb-5">
          Your documents were approved. You can go online and receive ride requests. Re-uploading a document will
          reset your status to pending review.
        </Alert>
      ) : status === "rejected" ? (
        <Alert tone="error" title="Verification rejected" className="mb-5">
          {account?.verificationNote || "Please re-upload clear documents and submit again."}
        </Alert>
      ) : (
        <Alert tone="gold" title="Review in progress" className="mb-5">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} /> Our team is reviewing your documents. You will be notified once approved.
          </span>
        </Alert>
      )}

      {missingRequired.length ? (
        <Alert tone="neutral" title="Missing required documents" className="mb-5">
          Add {missingRequired.map((doc) => doc.label).join(", ")} to complete your verification.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <form onSubmit={submit} className="card-surface p-5 sm:p-6" noValidate>
            <SectionTitle
              title="Upload or replace documents"
              description="JPG, PNG or PDF up to 5 MB each. Accepted types are stored privately and served only to you and admins."
            />
            <FormError message={error} />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {DOCUMENT_TYPES.map((doc) => (
                <FileUpload
                  key={doc.id}
                  label={`${doc.label}${doc.required ? " *" : " (optional)"}`}
                  type="document"
                  accept="image/*,application/pdf"
                  maxSizeMb={5}
                  value={uploads[doc.id]?.url || ""}
                  onChange={(file) => setUploads((current) => ({ ...current, [doc.id]: file }))}
                  hint="JPG, PNG or PDF · max 5 MB"
                />
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3 text-[11px] leading-relaxed text-gold-dark/90">
              <p className="flex items-center gap-1.5 font-semibold text-gold">
                <Upload size={13} /> Before you submit
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>Make sure all four corners of the document are visible and text is readable.</li>
                <li>The name on your license and ID must match your driver account.</li>
                <li>Vehicle registration must match the plate number in your profile.</li>
                <li>Submitting new files moves your application back into the review queue.</li>
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-muted">
                {pendingUploads.length
                  ? `${pendingUploads.length} file${pendingUploads.length === 1 ? "" : "s"} ready to submit.`
                  : "Choose files above to enable submission."}
              </p>
              <button type="submit" className="btn-gold" disabled={busy || !pendingUploads.length}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                Submit for review
              </button>
            </div>
          </form>

          <div className="card-surface p-5">
            <SectionTitle title="Your documents" description="Current review status for each file on record." />
            {account?.documents?.length ? (
              <div className="space-y-3">
                {account.documents.map((doc) => (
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
                        {doc.note ? (
                          <p className="mt-1 text-[11px] text-error">{doc.note}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill tone={docTone(doc.status)}>
                        {doc.status === "approved" ? "Approved" : doc.status === "rejected" ? "Rejected" : "Pending"}
                      </StatusPill>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="btn-dark btn-sm">
                        View
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-ink-2 px-4 py-8 text-center">
                <FileCheck2 size={24} className="mx-auto text-gold" />
                <p className="mt-2 text-sm font-medium text-strong">No documents uploaded</p>
                <p className="mt-1 text-xs text-muted">Use the form above to upload your required documents.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="font-display text-base font-semibold text-strong">Application summary</h3>
            <dl className="mt-4 grid gap-4">
              <KeyValue label="Verification status" value={<VerificationPill status={status} />} />
              <KeyValue label="Submitted" value={account?.submittedAt ? formatDateTime(account.submittedAt) : "—"} />
              <KeyValue label="Reviewed" value={account?.reviewedAt ? formatDateTime(account.reviewedAt) : "Not yet"} />
              <KeyValue label="Vehicle" value={account?.vehicle ? `${account.vehicle.make} ${account.vehicle.model}` : "Not set"} />
              <KeyValue label="Plate" value={account?.vehicle?.plateNumber || "—"} />
            </dl>
            {status === "approved" ? (
              <Link href="/driver/requests" className="btn-gold btn-sm mt-4 w-full">
                <CheckCircle2 size={13} /> Go to ride requests
              </Link>
            ) : (
              <Link href="/driver/profile" className="btn-outline btn-sm mt-4 w-full">
                Update vehicle details
              </Link>
            )}
          </div>

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-strong">
              <AlertTriangle size={13} className="text-gold" /> Why verification matters
            </p>
            <p className="mt-1">
              Verified drivers keep passengers safe. You cannot go online until an administrator approves your
              documents. Rejections always include a reason so you can fix the issue.
            </p>
            <p className="mt-2 flex items-center gap-1.5">
              <XCircle size={12} /> Never share your documents outside RYDORA.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
