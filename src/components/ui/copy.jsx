"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyButton({ value, label = "Copy", className = "", size = 14 }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-2 px-2.5 py-1.5 text-[11px] font-semibold text-muted transition hover:border-gold/40 hover:text-gold ${className}`}
      aria-label={label}
    >
      {copied ? <Check size={size} className="text-success" /> : <Copy size={size} />}
      {copied ? "Copied" : label}
    </button>
  );
}
