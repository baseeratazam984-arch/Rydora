"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl border border-line bg-card text-gold">
        <WifiOff size={28} />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold text-strong">You are offline</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        RYDORA needs a connection for live rides, fares and wallet updates. Your public pages are still available
        from cache.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="btn-gold">
          <RefreshCw size={16} /> Try again
        </button>
        <Link href="/" className="btn-dark">Go to home</Link>
      </div>
    </div>
  );
}
