"use client";

import Link from "next/link";
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Headphones,
  MapPin,
  PlusCircle,
  Radar,
  Route,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, StatCard, SkeletonGrid, EmptyState, Alert } from "@/components/ui/data-display";
import { RideStatusPill } from "@/components/ui/status";
import RideListItem from "@/components/panel/RideListItem";
import RideMap from "@/components/maps/RideMap";
import { formatCurrency, formatDistance, formatDuration } from "@/lib/format";

export default function PassengerDashboardPage() {
  const { account } = useAuth();
  const { data, loading, error } = useResource("/api/users/me/stats");
  const { data: settingsData } = useResource("/api/settings/public", { silent: true });

  const stats = data?.stats || {};
  const activeRide = data?.activeRide || null;
  const recentRides = data?.recentRides || [];
  const support = settingsData?.settings?.support;
  const unrated = recentRides.filter((ride) => ride.status === "completed" && !ride.isRated);

  return (
    <div>
      <PageHeader
        eyebrow="Passenger dashboard"
        title={`Welcome back, ${account?.name?.split(" ")[0] || "rider"}`}
        description="Book a ride at your price, track your driver live and manage every trip in one place."
        actions={
          <Link href="/app/book" className="btn-gold">
            <PlusCircle size={16} /> Book a ride
          </Link>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      ) : null}

      {activeRide ? (
        <div className="mb-6 overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/[0.09] via-card to-card">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <RideStatusPill status={activeRide.status} />
                <span className="chip">{activeRide.rideNumber}</span>
                {activeRide.status === "searching" ? (
                  <span className="chip-gold">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
                    Collecting offers
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold text-strong">
                {activeRide.status === "searching"
                  ? "Finding the best driver for you"
                  : `Your ride with ${activeRide.driver?.name || "your driver"}`}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {activeRide.pickup?.label || "Pickup"} → {activeRide.destination?.label || "Destination"}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Fare</p>
                  <p className="mt-0.5 text-sm font-semibold text-gold">
                    {formatCurrency(activeRide.agreedFare || activeRide.offeredFare)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Distance</p>
                  <p className="mt-0.5 text-sm font-semibold text-strong">{formatDistance(activeRide.distanceKm)}</p>
                </div>
                <div className="rounded-xl border border-line bg-ink-2/70 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Duration</p>
                  <p className="mt-0.5 text-sm font-semibold text-strong">{formatDuration(activeRide.durationMin)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href={`/app/ride/${activeRide.id}`} className="btn-gold btn-sm">
                  {activeRide.status === "searching" ? "View offers" : "Track live ride"} <ArrowRight size={14} />
                </Link>
                <Link href="/app/history" className="btn-dark btn-sm">
                  Ride history
                </Link>
              </div>
            </div>
            <div className="min-h-[220px] border-t border-line/70 lg:border-l lg:border-t-0">
              <RideMap ride={activeRide} height={260} className="h-full rounded-none border-0" />
            </div>
          </div>
        </div>
      ) : null}

      {unrated.length ? (
        <Alert tone="gold" title="Rate your last ride" className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              {unrated[0].driver?.name || "Your driver"} is waiting for feedback on ride{" "}
              {unrated[0].rideNumber}.
            </span>
            <Link href={`/app/ride/${unrated[0].id}`} className="btn-outline btn-sm">
              <Star size={14} /> Leave a rating
            </Link>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total rides" value={stats.total ?? 0} icon={Car} hint="All requests" />
          <StatCard
            label="Completed"
            value={stats.completed ?? 0}
            icon={CheckCircle2}
            tone="success"
            hint={`${stats.active ?? 0} active now`}
          />
          <StatCard
            label="Total spent"
            value={formatCurrency(stats.totalSpent)}
            icon={Wallet}
            hint={`${formatDistance(stats.totalDistanceKm)} travelled`}
          />
          <StatCard
            label="Reviews given"
            value={stats.reviewsGiven ?? 0}
            icon={Star}
            tone="neutral"
            hint={`${stats.cancelled ?? 0} cancelled trips`}
          />
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { href: "/app/book", label: "Book a ride", detail: "Set your pickup, drop-off and fare", icon: PlusCircle },
          { href: "/app/find-drivers", label: "Nearby drivers", detail: "See verified drivers around you", icon: Radar },
          { href: "/app/history", label: "Ride history", detail: "Receipts, ratings and cancellations", icon: Clock },
          { href: "/app/profile", label: "Profile", detail: "Avatar, phone and password", icon: ShieldCheck },
        ].map((action) => (
          <Link key={action.href} href={action.href} className="card-surface card-hover flex items-start gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
              <action.icon size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-strong">{action.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{action.detail}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <SectionTitle
            title="Recent rides"
            description="Your last five trips and their latest status."
            action={
              <Link href="/app/history" className="text-xs font-semibold text-gold hover:text-gold-dark">
                View all
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-3">
              <div className="skeleton h-28 w-full" />
              <div className="skeleton h-28 w-full" />
            </div>
          ) : recentRides.length ? (
            <div className="space-y-3">
              {recentRides.map((ride) => (
                <RideListItem key={ride.id} ride={ride} href={`/app/ride/${ride.id}`} counterpart="driver" />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MapPin}
              title="No rides yet"
              description="Book your first RYDORA ride and your trip history will appear here."
              action={
                <Link href="/app/book" className="btn-gold btn-sm">
                  <PlusCircle size={14} /> Book a ride
                </Link>
              }
            />
          )}
        </section>

        <aside className="space-y-4">
          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Headphones size={17} className="text-gold" /> Need help?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {support?.hours || "Our support team is available around the clock."}
            </p>
            <div className="mt-3 space-y-1.5 text-sm">
              {support?.phone ? (
                <a href={`tel:${support.phone.replace(/\s+/g, "")}`} className="block font-medium text-strong hover:text-gold">
                  {support.phone}
                </a>
              ) : null}
              {support?.email ? (
                <a href={`mailto:${support.email}`} className="block text-muted hover:text-gold">
                  {support.email}
                </a>
              ) : null}
            </div>
            <Link href="/contact" className="btn-outline btn-sm mt-4 w-full">
              Contact support <ArrowRight size={13} />
            </Link>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <Route size={17} className="text-gold" /> How fares work
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                We suggest a fare based on distance, time and vehicle type.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                You can offer your own price and drivers can accept or counter.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                The agreed fare is locked when you choose a driver.
              </li>
            </ul>
            <Link href="/how-it-works" className="link-gold mt-3 inline-block text-xs">
              Learn more
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
