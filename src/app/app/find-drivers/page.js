"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bike,
  Briefcase,
  Bus,
  Car,
  CarFront,
  Crosshair,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useResource } from "@/hooks/useResource";
import { useToast } from "@/components/ui/toast";
import { PageHeader, EmptyState, SkeletonCard, Alert } from "@/components/ui/data-display";
import { Segmented } from "@/components/ui/tabs";
import { Rating, OnlinePill } from "@/components/ui/status";
import Avatar from "@/components/ui/avatar";
import MapView from "@/components/maps/MapView";
import { formatDistance } from "@/lib/format";

const CATEGORY_ICONS = {
  economy: Car,
  comfort: CarFront,
  business: Briefcase,
  van: Bus,
  bike: Bike,
};

export default function FindDriversPage() {
  const toast = useToast();
  const geo = useGeolocation();
  const { data: settingsData } = useResource("/api/settings/public", { silent: true });
  const categories = settingsData?.settings?.vehicleCategories || [];
  const [vehicleType, setVehicleType] = useState("all");
  const [radius, setRadius] = useState(12);

  const coords = geo.coords;
  const path =
    coords && Number.isFinite(coords.lat)
      ? `/api/drivers/nearby?lat=${coords.lat}&lng=${coords.lng}&radius=${radius}${
          vehicleType === "all" ? "" : `&vehicleType=${vehicleType}`
        }`
      : null;

  const { data, loading, error, refresh } = useResource(path, { enabled: Boolean(path) });

  useEffect(() => {
    geo.request().catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drivers = data?.drivers || [];
  const markers = useMemo(
    () =>
      drivers
        .filter((driver) => driver.location?.lat)
        .map((driver) => ({
          id: driver.id,
          lat: driver.location.lat,
          lng: driver.location.lng,
          kind: "driver",
          label: "",
        })),
    [drivers],
  );

  const filterOptions = useMemo(
    () => [
      { value: "all", label: "All" },
      ...categories.map((category) => ({ value: category.id, label: category.name })),
    ],
    [categories],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Live availability"
        title="Nearby drivers"
        description="See verified drivers around your location, compare vehicles and book the ride that suits you."
        backHref="/app"
        actions={
          <button
            type="button"
            className="btn-dark btn-sm"
            onClick={() => {
              geo.request().catch((err) => toast.error(err.message));
              refresh?.({ silent: true });
            }}
            disabled={geo.loading}
          >
            {geo.loading ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
            Update location
          </button>
        }
      />

      {geo.error ? (
        <Alert tone="error" className="mb-5" title="Location needed">
          {geo.error}{" "}
          <Link href="/app/book" className="font-semibold underline">
            You can still book by searching an address.
          </Link>
        </Alert>
      ) : null}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented options={filterOptions} value={vehicleType} onChange={setVehicleType} />
        <div className="flex items-center gap-2">
          <label htmlFor="radius" className="text-xs font-semibold text-muted">
            Radius
          </label>
          <select
            id="radius"
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            className="input-base w-auto py-2 text-xs"
          >
            {[5, 8, 12, 20, 35, 50].map((value) => (
              <option key={value} value={value}>
                {value} km
              </option>
            ))}
          </select>
          <button type="button" onClick={() => refresh?.()} className="btn-dark btn-sm" disabled={!path || loading}>
            {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            Refresh
          </button>
        </div>
      </div>

      {error ? <Alert tone="error" className="mb-5">{error}</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
          <MapView
            height={420}
            center={coords || { lat: 24.8607, lng: 67.0011 }}
            zoom={13}
            markers={markers}
            radiusKm={coords ? radius : undefined}
            fitKey={`${coords?.lat || ""}-${coords?.lng || ""}-${vehicleType}-${radius}`}
          />
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              {data?.count ?? drivers.length} online driver{(data?.count ?? drivers.length) === 1 ? "" : "s"} in{" "}
              {data?.radiusKm ?? radius} km
            </span>
            {coords ? (
              <span className="flex items-center gap-1 text-muted">
                <Crosshair size={12} className="text-gold" /> {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </span>
            ) : null}
          </div>
        </div>

        <div>
          {!coords && !geo.loading ? (
            <EmptyState
              icon={LocateFixed}
              title="Turn on location access"
              description="We use your location to find verified drivers near you. You can also book by searching for an address."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn-gold btn-sm" onClick={() => geo.request().catch(() => null)}>
                    <LocateFixed size={14} /> Share my location
                  </button>
                  <Link href="/app/book" className="btn-dark btn-sm">
                    <Search size={14} /> Search an address
                  </Link>
                </div>
              }
            />
          ) : loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <SkeletonCard key={index} rows={3} />
              ))}
            </div>
          ) : drivers.length ? (
            <div className="space-y-3">
              {drivers.map((driver) => {
                const Icon = CATEGORY_ICONS[driver.vehicle?.category] || Car;
                return (
                  <div key={driver.id} className="card-surface card-hover p-4">
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <Avatar src={driver.profileImage} name={driver.name} size="md" online={driver.isOnline} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-strong">{driver.name}</p>
                          <OnlinePill online={driver.isOnline} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <Rating value={driver.rating?.average} count={driver.rating?.count} size={11} />
                          <span className="text-line">·</span>
                          <span>{driver.totalRides || 0} rides</span>
                          {driver.distanceKm !== null && driver.distanceKm !== undefined ? (
                            <>
                              <span className="text-line">·</span>
                              <span className="flex items-center gap-1 text-gold">
                                <Navigation size={11} /> {formatDistance(driver.distanceKm)} away
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft bg-ink-2 px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs text-strong">
                        <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold/20 bg-gold/10 text-gold">
                          <Icon size={15} />
                        </span>
                        <span>
                          <span className="block font-semibold">
                            {driver.vehicle?.make} {driver.vehicle?.model}
                          </span>
                          <span className="text-[11px] text-muted">
                            {driver.vehicle?.color} · {driver.vehicle?.plateNumber} · {driver.vehicle?.seats} seats
                          </span>
                        </span>
                      </div>
                      <Link
                        href={`/app/book?vehicleType=${driver.vehicle?.category || "economy"}`}
                        className="btn-outline btn-sm"
                      >
                        Book {driver.vehicle?.category || "ride"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="No drivers nearby right now"
              description="Try a wider radius, another vehicle type, or place a ride request so drivers can respond."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn-dark btn-sm" onClick={() => setRadius(50)}>
                    <MapPin size={14} /> Widen to 50 km
                  </button>
                  <Link href="/app/book" className="btn-gold btn-sm">
                    Request a ride
                  </Link>
                </div>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
