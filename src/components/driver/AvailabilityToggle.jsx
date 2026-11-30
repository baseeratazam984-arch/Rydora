"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, Power, TriangleAlert } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useSocket } from "@/hooks/useSocket";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { OnlinePill } from "@/components/ui/status";

export default function AvailabilityToggle({ onChanged, compact = false }) {
  const { account, refresh } = useAuth();
  const toast = useToast();
  const geo = useGeolocation();
  const { socket, connected } = useSocket("driver");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const online = Boolean(account?.isOnline);
  const approved = account?.verificationStatus === "approved";
  const watchStarted = useRef(false);

  useEffect(() => {
    if (!online || !approved) {
      geo.stop();
      watchStarted.current = false;
      return;
    }
    if (watchStarted.current) return;
    watchStarted.current = true;
    geo.watch((position) => {
      socket.current?.emit("driver:location", position);
    });
    return () => {
      geo.stop();
      watchStarted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, approved]);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      if (!approved) {
        throw new Error("Your documents must be approved before you can go online.");
      }

      let coords = geo.coords;
      if (!online) {
        if (!coords) coords = await geo.request();
        if (!coords) throw new Error("Location permission is required to go online.");
      }

      const result = await api("/api/driver/availability", {
        method: "POST",
        body: {
          isOnline: !online,
          ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        },
      });

      if (!online && coords) {
        socket.current?.emit("driver:presence", {
          isOnline: true,
          lat: coords.lat,
          lng: coords.lng,
        });
      }
      if (online) {
        socket.current?.emit("driver:presence", { isOnline: false });
      }

      await refresh?.({ silent: true });
      onChanged?.(result);
      toast.success(
        !online
          ? "You are online. Nearby ride requests will appear here."
          : "You are offline and will not receive new requests.",
        !online ? "You are live" : "You are offline",
      );
    } catch (err) {
      setError(errorMessage(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`card-surface ${compact ? "p-4" : "p-5"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Power size={13} className={online ? "text-success" : "text-muted"} /> Availability
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-white">
            {online ? "You are online" : "You are offline"}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {online
              ? "Requests within your search radius are streamed to you in real time."
              : "Go online to receive ride requests from passengers nearby."}
          </p>
        </div>
        <OnlinePill online={online} />
      </div>

      {!approved ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/[0.07] px-3 py-2.5 text-[11px] leading-relaxed text-gold-light">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" />
          Your documents are {account?.verificationStatus || "pending"} review. You cannot go online until an
          administrator approves them.
        </div>
      ) : null}

      {error ? <p className="mt-3 text-xs font-medium text-error">{error}</p> : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          disabled={busy || !approved}
          className={online ? "btn-dark" : "btn-gold"}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />}
          {online ? "Go offline" : "Go online"}
        </button>
        {!online && approved ? (
          <button
            type="button"
            className="btn-outline btn-sm"
            onClick={() => geo.request().catch(() => null)}
            disabled={geo.loading}
          >
            {geo.loading ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />}
            Locate me
          </button>
        ) : null}
        <span className="ml-auto flex items-center gap-1.5 text-[11px] text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-success" : "bg-muted"}`} />
          {connected ? "Realtime connected" : "Reconnecting…"}
        </span>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-ink-2 px-3 py-2.5 text-[11px] text-muted">
        <MapPin size={13} className="mt-0.5 shrink-0 text-gold" />
        <span className="min-w-0">
          {geo.error
            ? geo.error
            : geo.coords
              ? `Location shared · ${geo.coords.lat.toFixed(4)}, ${geo.coords.lng.toFixed(4)}`
              : account?.currentAddress
                ? `Last known location: ${account.currentAddress}`
                : "Share your location so passengers nearby can match with you."}
        </span>
      </div>
    </div>
  );
}
