"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/data-display";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="relative h-full min-h-[220px] w-full overflow-hidden rounded-2xl border border-line bg-ink-2">
      <Skeleton className="h-full w-full rounded-none" />
      <p className="absolute inset-0 grid place-items-center text-xs text-muted">Loading map…</p>
    </div>
  ),
});

export default function MapView({ className = "", height = 320, ...props }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-ink-2 ${className}`} style={{ height }}>
      <MapCanvas {...props} />
    </div>
  );
}
