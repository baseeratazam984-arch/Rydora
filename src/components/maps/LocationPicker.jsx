"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { api } from "@/lib/client";
import { useGeolocation } from "@/hooks/useGeolocation";
import { DEFAULT_CENTER } from "@/lib/constants";
import MapView from "./MapView";

export default function LocationPicker({
  label = "Location",
  placeholder = "Search for an area, landmark or address",
  value,
  onChange,
  near,
  kind = "pickup",
  compact = false,
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const boxRef = useRef(null);
  const geo = useGeolocation();

  const center = useMemo(
    () => value || near || geo.coords || DEFAULT_CENTER,
    [value, near, geo.coords],
  );

  useEffect(() => {
    function onClickOutside(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q });
        if (near?.lat) {
          params.set("lat", near.lat);
          params.set("lng", near.lng);
        }
        const data = await api(`/api/geo/search?${params}`);
        setResults(data.results || []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 320);
    return () => clearTimeout(timer.current);
  }, [query, near?.lat, near?.lng]);

  function select(place) {
    onChange?.({
      lat: Number(place.lat),
      lng: Number(place.lng),
      label: place.label || "",
      address: place.address || "",
    });
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  async function reverseAt(lat, lng) {
    setResolving(true);
    try {
      const data = await api(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
      const place = data.place || {};
      onChange?.({
        lat,
        lng,
        label: place.label || "Pinned location",
        address: place.address || `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
      });
    } catch {
      onChange?.({
        lat,
        lng,
        label: "Pinned location",
        address: `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
      });
    } finally {
      setResolving(false);
    }
  }

  async function useCurrent() {
    try {
      const coords = await geo.request();
      await reverseAt(coords.lat, coords.lng);
      setShowMap(true);
    } catch {
      // Error text is surfaced by the hook below.
    }
  }

  const markers = value
    ? [{ id: `${kind}-selected`, lat: value.lat, lng: value.lng, kind, label: kind === "pickup" ? "A" : "B" }]
    : [];

  return (
    <div ref={boxRef} className="relative">
      {label ? <p className="label-base">{label}</p> : null}

      {value ? (
        <div className="flex items-start gap-3 rounded-xl border border-gold/30 bg-gold/[0.06] px-3.5 py-3">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold">
            <MapPin size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-strong">{value.label || "Pinned location"}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{value.address || `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`}</p>
            <div className="mt-2 flex items-center gap-2">
              <button type="button" onClick={() => setShowMap((current) => !current)} className="text-[11px] font-semibold text-gold hover:text-gold-dark">
                {showMap ? "Hide map" : "Adjust on map"}
              </button>
              <span className="text-line">·</span>
              <button type="button" onClick={useCurrent} className="text-[11px] font-semibold text-muted hover:text-strong">
                Use my location
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange?.(null);
              setShowMap(false);
            }}
            className="rounded-lg p-1.5 text-muted transition hover:bg-ink-2 hover:text-error"
            aria-label={`Clear ${label}`}
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => query.trim().length >= 2 && setOpen(true)}
              placeholder={placeholder}
              className="input-base pl-10 pr-9"
              autoComplete="off"
            />
            {searching ? (
              <Loader2 size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-gold" />
            ) : query ? (
              <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-strong" aria-label="Clear search">
                <X size={14} />
              </button>
            ) : null}

            {open && (results.length > 0 || (!searching && query.trim().length >= 2)) ? (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-card p-1.5 shadow-[0_24px_60px_-20px_rgba(22,78,99,0.16)]">
                {results.length ? (
                  results.map((place) => (
                    <button
                      key={place.id || `${place.lat},${place.lng}`}
                      type="button"
                      onClick={() => select(place)}
                      className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition hover:bg-ink-2"
                    >
                      <MapPin size={15} className="mt-0.5 shrink-0 text-gold" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-strong">{place.label}</span>
                        <span className="mt-0.5 block line-clamp-1 text-xs text-muted">{place.address}</span>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-4 text-center text-xs text-muted">No places found. Try a landmark or pick on the map.</p>
                )}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={useCurrent}
            disabled={geo.loading || resolving}
            className="btn-dark shrink-0 px-3"
            title="Use my current location"
            aria-label="Use my current location"
          >
            {geo.loading || resolving ? <Loader2 size={17} className="animate-spin text-gold" /> : <LocateFixed size={17} className="text-gold" />}
          </button>
          <button
            type="button"
            onClick={() => setShowMap((current) => !current)}
            className="btn-dark shrink-0 px-3"
            title="Pick on map"
            aria-label="Pick on map"
          >
            <MapPin size={17} className="text-gold" />
          </button>
        </div>
      )}

      {geo.error && !value ? <p className="mt-1.5 text-xs text-error">{geo.error}</p> : null}

      {showMap ? (
        <div className="mt-3">
          <MapView
            height={compact ? 220 : 260}
            center={center}
            zoom={15}
            markers={markers}
            onMapClick={({ lat, lng }) => reverseAt(lat, lng)}
            fitKey={`${center.lat},${center.lng}`}
          />
          <p className="mt-1.5 text-[11px] text-muted">
            Tap anywhere on the map to drop a pin. {resolving ? "Resolving address…" : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
