import Link from "next/link";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

export function PageHeader({ title, description, eyebrow, actions, backHref, backLabel = "Back" }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backHref ? (
          <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-gold"
          >
            <ChevronLeft size={14} /> {backLabel}
          </Link>
        ) : null}
        {eyebrow ? <p className="section-label mb-1">{eyebrow}</p> : null}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-strong sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}

export function SectionTitle({ title, description, action, className = "" }) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-4 ${className}`}>
      <div>
        <h2 className="font-display text-lg font-semibold text-strong">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "gold", trend, className = "" }) {
  const tones = {
    gold: "bg-gold/10 text-gold border-gold/20",
    success: "bg-success/10 text-success border-success/20",
    error: "bg-error/10 text-error border-error/20",
    neutral: "bg-ink-2 text-muted border-line",
  };
  return (
    <div className={`card-surface p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="stat-value mt-2 truncate">{value}</p>
          {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${tones[tone] || tones.gold}`}>
            <Icon size={18} />
          </span>
        ) : null}
      </div>
      {trend ? (
        <p className={`mt-3 text-xs font-semibold ${trend.positive ? "text-success" : "text-error"}`}>
          {trend.positive ? "▲" : "▼"} {trend.label}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = "" }) {
  return (
    <div className={`card-surface flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-ink-2 text-gold">
        <Icon size={24} />
      </span>
      <h3 className="font-display text-base font-semibold text-strong">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`skeleton ${className}`} />;
}

export function SkeletonCard({ rows = 3, className = "" }) {
  return (
    <div className={`card-surface p-5 ${className}`}>
      <Skeleton className="h-4 w-1/3" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} className={`h-3 ${index % 2 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} rows={2} />
      ))}
    </div>
  );
}

export function Pagination({ page = 1, total = 0, limit = 20, onPage, className = "" }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className={`flex items-center justify-between gap-3 border-t border-line px-4 py-3 ${className}`}>
      <p className="text-xs text-muted">
        Page <span className="font-semibold text-strong">{page}</span> of {pages} · {total} total
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-dark btn-sm"
          onClick={() => onPage?.(Math.max(1, page - 1))}
          disabled={page <= 1}
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <button
          type="button"
          className="btn-dark btn-sm"
          onClick={() => onPage?.(Math.min(pages, page + 1))}
          disabled={page >= pages}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function KeyValue({ label, value, className = "" }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-strong">{value ?? "—"}</dd>
    </div>
  );
}

export function Money({ amount, currency = "Rs", className = "" }) {
  const value = Number(amount) || 0;
  return (
    <span className={className}>
      {currency} {value.toLocaleString("en-PK", { maximumFractionDigits: 2 })}
    </span>
  );
}

export function Alert({ tone = "gold", title, children, className = "" }) {
  const tones = {
    gold: "border-gold/30 bg-gold/10 text-gold-dark",
    success: "border-success/30 bg-success/10 text-success",
    error: "border-error/30 bg-error/10 text-error",
    neutral: "border-line bg-ink-2 text-muted",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone] || tones.gold} ${className}`}>
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? "mt-1 text-[13px] leading-relaxed opacity-90" : "leading-relaxed"}>{children}</div> : null}
    </div>
  );
}
