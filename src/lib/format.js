export function formatCurrency(amount, currency = "Rs") {
  const value = Number(amount) || 0;
  const formatted = new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(value);
  return `${currency} ${formatted}`;
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-PK").format(Number(value) || 0);
}

export function formatDistance(km) {
  const value = Number(km) || 0;
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(value < 10 ? 1 : 0)} km`;
}

export function formatDuration(minutes) {
  const value = Math.round(Number(minutes) || 0);
  if (value < 60) return `${value} min`;
  const hours = Math.floor(value / 60);
  const mins = value % 60;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  return formatDate(value, { hour: "numeric", minute: "2-digit" });
}

export function timeAgo(value) {
  if (!value) return "—";
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return "just now";
  if (seconds < 90) return "1 min ago";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function maskPhone(phone = "") {
  if (!phone) return "—";
  const digits = String(phone).replace(/\s+/g, "");
  if (digits.length < 6) return digits;
  return `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;
}

export function truncate(value = "", length = 40) {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value;
}

export function shortId(id = "") {
  return String(id).slice(-6).toUpperCase();
}

export function humanize(value = "") {
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
