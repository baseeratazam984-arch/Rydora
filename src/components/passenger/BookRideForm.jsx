"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownUp,
  Bike,
  Briefcase,
  Bus,
  Car,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Info,
  Loader2,
  MapPin,
  Navigation,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { PageHeader, Alert, SkeletonCard } from "@/components/ui/data-display";
import { Textarea } from "@/components/ui/form";
import LocationPicker from "@/components/maps/LocationPicker";
import MapView from "@/components/maps/MapView";
import { formatCurrency, formatDistance, formatDuration } from "@/lib/format";

const CATEGORY_ICONS = {
  economy: Car,
  comfort: CarFront,
  business: Briefcase,
  van: Bus,
  bike: Bike,
};

function samePlace(a, b) {
  if (!a || !b) return false;
  return Math.abs(a.lat - b.lat) < 0.0001 && Math.abs(a.lng - b.lng) < 0.0001;
}

export default function BookRideForm() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const { data: settingsData, loading: settingsLoading } = useResource("/api/settings/public");
  const { data: activeData } = useResource("/api/rides/active", { silent: true });

  const settings = settingsData?.settings;
  const categories = settings?.vehicleCategories || [];
  const rules = settings?.rules || {};
  const currency = settings?.currency || "Rs";

  const requestedType = params.get("vehicleType");
  const [pickup, setPickup] = useState(null);
  const [destination, setDestination] = useState(null);
  const [vehicleType, setVehicleType] = useState(requestedType || "economy");
  const [note, setNote] = useState("");
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeError, setRouteError] = useState("");
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [offeredFare, setOfferedFare] = useState("");
  const [fareTouched, setFareTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!categories.length) return;
    if (!categories.some((category) => category.id === vehicleType)) {
      setVehicleType(categories[0].id);
    }
  }, [categories, vehicleType]);

  useEffect(() => {
    if (!pickup || !destination) {
      setRouteInfo(null);
      return undefined;
    }
    if (samePlace(pickup, destination)) {
      setRouteInfo(null);
      setRouteError("Pickup and drop-off cannot be the same place.");
      return undefined;
    }
    let active = true;
    setLoadingRoute(true);
    setRouteError("");
    api("/api/geo/route", {
      method: "POST",
      body: {
        pickup: { lat: pickup.lat, lng: pickup.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        vehicleType,
      },
    })
      .then((data) => {
        if (!active) return;
        setRouteInfo(data);
        if (!fareTouched) setOfferedFare(String(data.fare.suggestedFare));
      })
      .catch((err) => {
        if (active) setRouteError(errorMessage(err, "Could not calculate this route."));
      })
      .finally(() => {
        if (active) setLoadingRoute(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lng, destination?.lat, destination?.lng, vehicleType]);

  const fare = routeInfo?.fare;
  const selectedCategory = categories.find((category) => category.id === vehicleType);
  const offerValue = Number(offeredFare) || 0;
  const minimum = fare?.minimumFare || settings?.pricing?.minimumFare || 0;
  const maxOffer = fare ? Math.max(fare.suggestedFare * (rules.maxCounterOfferMultiplier || 2.5), minimum) : null;

  const offerError = useMemo(() => {
    if (!fare || !offeredFare) return "";
    if (offerValue < minimum) return `Offer must be at least ${formatCurrency(minimum, currency)}.`;
    if (maxOffer && offerValue > maxOffer) return `Offer cannot exceed ${formatCurrency(maxOffer, currency)}.`;
    return "";
  }, [fare, offeredFare, offerValue, minimum, maxOffer, currency]);

  const markers = [];
  if (pickup) markers.push({ id: "pickup", lat: pickup.lat, lng: pickup.lng, kind: "pickup", label: "A" });
  if (destination) markers.push({ id: "destination", lat: destination.lat, lng: destination.lng, kind: "destination", label: "B" });

  const activeRide = activeData?.ride;

  function swap() {
    setPickup(destination);
    setDestination(pickup);
  }

  function chooseCategory(id) {
    setVehicleType(id);
    setFareTouched(false);
    if (fare) setOfferedFare(String(fare.suggestedFare));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!pickup || !destination) {
      setError("Choose both a pickup point and a destination.");
      return;
    }
    if (samePlace(pickup, destination)) {
      setError("Pickup and drop-off cannot be the same place.");
      return;
    }
    if (!fare) {
      setError("Wait for the route and suggested fare to load.");
      return;
    }
    if (offerError) {
      setError(offerError);
      return;
    }

    setSubmitting(true);
    try {
      const data = await api("/api/rides", {
        method: "POST",
        body: {
          pickup,
          destination,
          vehicleType,
          offeredFare: offerValue || fare.suggestedFare,
          note,
        },
      });
      if (data.notifiedDrivers > 0) {
        toast.success(
          `Request sent to ${data.notifiedDrivers} nearby driver${data.notifiedDrivers === 1 ? "" : "s"}.`,
          "Looking for a driver",
        );
      } else {
        toast.info("Your request is live. We will notify drivers as they come online.", "Request published");
      }
      router.push(`/app/ride/${data.ride.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (settingsLoading) {
    return (
      <div>
        <PageHeader title="Book a ride" description="Loading pricing and vehicle options…" backHref="/app" />
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <SkeletonCard rows={7} />
          <SkeletonCard rows={5} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="New request"
        title="Book a ride"
        description="Set your route, pick a vehicle and name your fare. Nearby drivers respond in real time."
        backHref="/app"
        actions={
          <Link href="/app/find-drivers" className="btn-dark btn-sm">
            <Users size={14} /> Browse nearby drivers
          </Link>
        }
      />

      {activeRide ? (
        <Alert tone="gold" title="You already have an active ride" className="mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              {activeRide.rideNumber} · {activeRide.status.replace(/_/g, " ")}
            </span>
            <Link href={`/app/ride/${activeRide.id}`} className="btn-outline btn-sm">
              Open active ride <ChevronRight size={13} />
            </Link>
          </div>
        </Alert>
      ) : null}

      {error ? <Alert tone="error" className="mb-5">{error}</Alert> : null}

      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-5">
          <div className="card-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-strong">Your route</h2>
              <button
                type="button"
                onClick={swap}
                disabled={!pickup && !destination}
                className="btn-dark btn-sm"
                title="Swap pickup and destination"
              >
                <ArrowDownUp size={14} /> Swap
              </button>
            </div>

            <div className="space-y-4">
              <LocationPicker
                label="Pickup point"
                kind="pickup"
                placeholder="Where should the driver meet you?"
                value={pickup}
                onChange={setPickup}
                near={destination}
              />
              <div className="relative flex items-center gap-2">
                <span className="h-px flex-1 bg-line" />
                <span className="rounded-full border border-line bg-ink-2 p-1.5 text-gold">
                  <Navigation size={13} />
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>
              <LocationPicker
                label="Drop-off point"
                kind="destination"
                placeholder="Where are you going?"
                value={destination}
                onChange={setDestination}
                near={pickup}
              />
            </div>

            {routeError ? <p className="mt-3 text-xs font-medium text-error">{routeError}</p> : null}
            {loadingRoute ? (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <Loader2 size={13} className="animate-spin text-gold" /> Calculating distance, duration and fare…
              </p>
            ) : null}
          </div>

          <div className="card-surface p-5">
            <h2 className="font-display text-base font-semibold text-strong">Choose your ride</h2>
            <p className="mt-1 text-xs text-muted">Vehicle type affects the suggested fare and available drivers.</p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {categories.map((category) => {
                const Icon = CATEGORY_ICONS[category.id] || Car;
                const active = category.id === vehicleType;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => chooseCategory(category.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-gold/60 bg-gold/[0.08] ring-1 ring-inset ring-gold/25"
                        : "border-line bg-ink-2 hover:border-gold/30"
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border ${
                        active ? "border-gold/30 bg-gold/15 text-gold" : "border-line bg-card text-muted"
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-strong">{category.name}</span>
                        {active ? <CheckCircle2 size={15} className="text-gold" /> : null}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">{category.description}</span>
                      <span className="mt-1 block text-[11px] text-muted">
                        {category.seats} seat{category.seats === 1 ? "" : "s"} · ×{category.multiplier} fare
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-strong">Name your fare</h2>
                <p className="mt-1 text-xs text-muted">
                  Offer what feels fair. Drivers can accept it or send a counteroffer.
                </p>
              </div>
              {fare ? (
                <span className="chip-gold">
                  <Sparkles size={12} /> Suggested {formatCurrency(fare.suggestedFare, currency)}
                </span>
              ) : null}
            </div>

            <div className="mt-4">
              <label htmlFor="offeredFare" className="label-base">
                Your offer ({currency})
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-gold">
                  {currency}
                </span>
                <input
                  id="offeredFare"
                  type="number"
                  min={minimum || 1}
                  step="1"
                  value={offeredFare}
                  onChange={(event) => {
                    setFareTouched(true);
                    setOfferedFare(event.target.value);
                  }}
                  className="input-base pl-12 text-lg font-semibold"
                  placeholder={fare ? String(fare.suggestedFare) : "0"}
                  disabled={!fare}
                />
              </div>
              {offerError ? <p className="mt-1.5 text-xs font-medium text-error">{offerError}</p> : null}
              {fare && !offerError ? (
                <p className="mt-1.5 text-[11px] text-muted">
                  Minimum {formatCurrency(minimum, currency)}
                  {maxOffer ? ` · maximum ${formatCurrency(maxOffer, currency)}` : ""}
                </p>
              ) : null}

              {fare ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    { label: "Suggested", value: fare.suggestedFare },
                    { label: "Low", value: fare.range?.low },
                    { label: "High", value: fare.range?.high },
                  ]
                    .filter((option) => option.value)
                    .map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        onClick={() => {
                          setFareTouched(true);
                          setOfferedFare(String(option.value));
                        }}
                        className={`chip transition hover:border-gold/40 hover:text-gold ${
                          Number(offeredFare) === Number(option.value) ? "border-gold/50 bg-gold/10 text-gold" : ""
                        }`}
                      >
                        {option.label} · {formatCurrency(option.value, currency)}
                      </button>
                    ))}
                </div>
              ) : null}
            </div>

            <Textarea
              label="Note for the driver (optional)"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. I am at the main gate, please call when you arrive."
              containerClass="mt-4"
              maxLength={280}
            />
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
            <MapView
              height={280}
              center={pickup || { lat: 24.8607, lng: 67.0011 }}
              zoom={14}
              markers={markers}
              route={routeInfo?.route || []}
              fitKey={`${pickup?.lat || ""}-${destination?.lat || ""}`}
            />
            {!pickup && !destination ? (
              <div className="border-t border-line px-4 py-3 text-xs text-muted">
                Pick a pickup and drop-off to preview the route.
              </div>
            ) : null}
          </div>

          <div className="card-surface p-5">
            <h2 className="font-display text-base font-semibold text-strong">Fare summary</h2>
            {fare ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Distance</p>
                    <p className="mt-0.5 text-sm font-semibold text-strong">{formatDistance(routeInfo.distanceKm)}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-ink-2 px-3 py-2.5">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Duration</p>
                    <p className="mt-0.5 text-sm font-semibold text-strong">{formatDuration(routeInfo.durationMin)}</p>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Base fare</dt>
                    <dd className="text-strong">{formatCurrency(fare.breakdown.base, currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Distance</dt>
                    <dd className="text-strong">{formatCurrency(fare.breakdown.distance, currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Time</dt>
                    <dd className="text-strong">{formatCurrency(fare.breakdown.time, currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Vehicle multiplier</dt>
                    <dd className="text-strong">×{fare.breakdown.multiplier}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-line pt-2">
                    <dt className="font-semibold text-strong">Suggested fare</dt>
                    <dd className="font-semibold text-gold">{formatCurrency(fare.suggestedFare, currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Your offer</dt>
                    <dd className="font-semibold text-strong">{formatCurrency(offerValue || 0, currency)}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-ink-2 p-3 text-[11px] leading-relaxed text-muted">
                  <Info size={14} className="mt-0.5 shrink-0 text-gold" />
                  <span>
                    {routeInfo.provider === "osrm"
                      ? "Route calculated with live road data."
                      : "Estimated route — live road data is unavailable right now."}{" "}
                    {selectedCategory ? `${selectedCategory.name} pricing applies.` : ""}
                  </span>
                </div>

                <button type="submit" className="btn-gold mt-5 w-full" disabled={submitting || loadingRoute}>
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  Request ride · {formatCurrency(offerValue || fare.suggestedFare, currency)}
                </button>
                <p className="mt-2 text-center text-[11px] text-muted">
                  Your request is sent to verified drivers within {rules.searchRadiusKm || 12} km.
                </p>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-line bg-ink-2 px-4 py-8 text-center">
                <MapPin size={22} className="mx-auto text-gold" />
                <p className="mt-2 text-sm font-medium text-strong">Choose your route first</p>
                <p className="mt-1 text-xs text-muted">
                  We will calculate distance, duration and a suggested fare automatically.
                </p>
              </div>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
}
