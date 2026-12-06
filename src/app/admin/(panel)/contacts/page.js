"use client";

import { useMemo, useState } from "react";
import { CheckCheck, Inbox, Mail, MessageSquare, Phone, RotateCcw } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, EmptyState, SkeletonCard, Pagination, Alert } from "@/components/ui/data-display";
import { Tabs } from "@/components/ui/tabs";
import { StatusPill } from "@/components/ui/status";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { formatDateTime, humanize, timeAgo } from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All messages" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "resolved", label: "Resolved" },
];

const PAGE_SIZE = 12;

const TOPIC_LABEL = {
  general: "General",
  rider: "Passenger",
  driver: "Driver",
  wallet: "Wallet",
  safety: "Safety",
  partnership: "Partnership",
};

export default function AdminContactsPage() {
  const toast = useToast();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, refresh } = useResource(
    `/api/admin/contacts?page=${page}&limit=${PAGE_SIZE}`,
  );
  const messages = data?.messages || [];
  const total = data?.total || 0;

  const counts = useMemo(() => {
    return messages.reduce(
      (acc, message) => {
        acc[message.status] = (acc[message.status] || 0) + 1;
        return acc;
      },
      { new: 0, read: 0, resolved: 0 },
    );
  }, [messages]);

  const visible = filter === "all" ? messages : messages.filter((message) => message.status === filter);

  function changeFilter(next) {
    setFilter(next);
  }

  async function setStatus(message, status) {
    setBusyId(message.id);
    try {
      await api(`/api/admin/contacts/${message.id}`, { method: "PATCH", body: { status } });
      toast.success(
        status === "resolved"
          ? `Marked ${message.name}'s message as resolved.`
          : status === "read"
            ? `Marked ${message.name}'s message as read.`
            : `Reopened ${message.name}'s message.`,
        "Message updated",
      );
      refresh?.({ silent: true });
    } catch (err) {
      toast.error(err.message || "Could not update the message.", "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Platform"
        title="Contact messages"
        description="Messages submitted from the public contact form. Reply by email and track each conversation to resolution."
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
        <Tabs
          tabs={FILTERS.map((item) => ({
            ...item,
            count: item.value === "all" ? total : counts[item.value],
          }))}
          value={filter}
          onChange={changeFilter}
          size="sm"
        />
        <span className="chip">
          <Inbox size={12} /> {total} total
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} rows={4} />
          ))}
        </div>
      ) : visible.length ? (
        <div className="space-y-3">
          {visible.map((message) => {
            const busy = busyId === message.id;
            return (
              <div key={message.id} className="card-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-strong">{message.name}</p>
                      <StatusPill
                        tone={
                          message.status === "resolved"
                            ? "success"
                            : message.status === "read"
                              ? "neutral"
                              : "gold"
                        }
                      >
                        {humanize(message.status)}
                      </StatusPill>
                      <span className="chip-gold">{TOPIC_LABEL[message.topic] || humanize(message.topic)}</span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                      <a href={`mailto:${message.email}`} className="inline-flex items-center gap-1 hover:text-gold">
                        <Mail size={11} /> {message.email}
                      </a>
                      {message.phone ? (
                        <a href={`tel:${message.phone}`} className="inline-flex items-center gap-1 hover:text-gold">
                          <Phone size={11} /> {message.phone}
                        </a>
                      ) : null}
                      <span title={formatDateTime(message.createdAt)}>{timeAgo(message.createdAt)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${message.email}?subject=${encodeURIComponent(
                        `Re: ${TOPIC_LABEL[message.topic] || "RYDORA"} enquiry`,
                      )}`}
                      className="btn-gold btn-sm"
                    >
                      <Mail size={13} /> Reply
                    </a>
                    {message.status === "new" ? (
                      <button
                        type="button"
                        className="btn-dark btn-sm"
                        disabled={busy}
                        onClick={() => setStatus(message, "read")}
                      >
                        <MessageSquare size={13} /> Mark read
                      </button>
                    ) : null}
                    {message.status !== "resolved" ? (
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={busy}
                        onClick={() => setStatus(message, "resolved")}
                      >
                        <CheckCheck size={13} /> Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-dark btn-sm"
                        disabled={busy}
                        onClick={() => setStatus(message, "new")}
                      >
                        <RotateCcw size={13} /> Reopen
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-line bg-ink-2 px-3.5 py-3 text-sm leading-relaxed text-strong/85">
                  {message.message}
                </p>
              </div>
            );
          })}
          <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
            <Pagination page={page} total={total} limit={PAGE_SIZE} onPage={setPage} className="border-t-0" />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title={filter === "all" ? "No messages yet" : `No ${filter} messages`}
          description={
            filter === "all"
              ? "Messages from the public contact form will appear here."
              : "Switch filters to see other messages, or check back later."
          }
        />
      )}
    </div>
  );
}
