import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bike,
  Briefcase,
  Bus,
  Car,
  CarFront,
  CheckCircle2,
  Clock,
  HandCoins,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { connectDB } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import { formatCurrency, formatDistance, formatDuration } from "@/lib/format";
import { CITIES } from "@/lib/constants";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Ride from "@/lib/models/Ride";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS = {
  economy: Car,
  comfort: CarFront,
  business: Briefcase,
  van: Bus,
  bike: Bike,
};

async function loadHomeData() {
  try {
    await connectDB();
    const [settings, users, drivers, completedRides, recent] = await Promise.all([
      getPublicSettings(),
      User.countDocuments({ status: "active" }),
      Driver.countDocuments({ verificationStatus: "approved", status: "active" }),
      Ride.countDocuments({ status: "completed" }),
      Ride.find({ status: "completed" })
        .sort({ completedAt: -1 })
        .limit(3)
        .select("pickup destination agreedFare distanceKm durationMin completedAt")
        .lean(),
    ]);
    return { settings, stats: { users, drivers, completedRides, cities: CITIES.length }, recent };
  } catch {
    return {
      settings: null,
      stats: { users: 0, drivers: 0, completedRides: 0, cities: CITIES.length },
      recent: [],
    };
  }
}

export default async function HomePage() {
  const { settings, stats, recent } = await loadHomeData();
  const categories = settings?.vehicleCategories || [];
  const commission = settings?.commissionPercent ?? 10;
  const currency = settings?.currency || "Rs";

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 top-0 h-[32rem] w-[32rem] rounded-full bg-gold/[0.08] blur-[120px]" />
          <div className="absolute -right-32 top-24 h-[26rem] w-[26rem] rounded-full bg-gold/[0.06] blur-[100px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,191,166,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(0,191,166,0.035)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>

        <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="chip-gold">
              <Sparkles size={12} /> Live fare negotiation · No surge games
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-strong sm:text-5xl lg:text-6xl">
              Your city.
              <br />
              <span className="gold-text">Your price.</span>
              <br />
              Your ride.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              RYDORA flips the script on ride-hailing. Passengers name a fair fare, verified drivers accept or
              counter, and you ride when you both agree. Transparent {commission}% commission. No hidden charges.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/app/book" className="btn-gold btn-lg">
                Book a ride <ArrowRight size={18} />
              </Link>
              <Link href="/driver/register" className="btn-outline btn-lg">
                <Car size={18} /> Drive & earn
              </Link>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                { label: "Riders", value: stats.users },
                { label: "Verified drivers", value: stats.drivers },
                { label: "Rides completed", value: stats.completedRides },
              ].map((item) => (
                <div key={item.label}>
                  <p className="font-display text-2xl font-semibold text-strong">
                    {item.value.toLocaleString("en-PK")}
                    <span className="text-gold">+</span>
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live negotiation visual */}
          <div className="animate-fade-up relative mx-auto w-full max-w-md [animation-delay:120ms]">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gold/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-line bg-card shadow-[0_40px_100px_-30px_rgba(22,78,99,0.16)]">
              <div className="flex items-center justify-between border-b border-line bg-ink-2/70 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
                  <p className="text-xs font-semibold text-strong">Live ride request</p>
                </div>
                <span className="chip-gold">Negotiating</span>
              </div>

              <div className="p-5">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-gold-light/15 text-gold-dark">
                      <MapPin size={15} />
                    </span>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted">Pickup</p>
                      <p className="text-sm font-semibold text-strong">Dolmen Mall, Clifton</p>
                    </div>
                  </div>
                  <div className="ml-4 h-5 w-px bg-gradient-to-b from-gold/60 to-line" />
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold">
                      <Navigation size={15} />
                    </span>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted">Drop-off</p>
                      <p className="text-sm font-semibold text-strong">Jinnah International Airport</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-[11px] text-muted">
                  <span className="chip"><Clock size={11} /> 34 min</span>
                  <span className="chip"><Navigation size={11} /> 18.4 km</span>
                  <span className="chip"><Car size={11} /> Comfort</span>
                </div>

                <div className="mt-5 rounded-2xl border border-gold/25 bg-gold/[0.06] p-4">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-gold-dark">Your offer</p>
                      <p className="font-display text-3xl font-bold text-strong">
                        {currency} 1,240
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wide text-muted">Suggested</p>
                      <p className="text-sm font-semibold text-muted line-through">{currency} 1,480</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <span className="flex-1 rounded-lg border border-success/30 bg-success/10 px-2 py-2 text-center text-[11px] font-semibold text-success">
                      Driver accepted
                    </span>
                    <span className="flex-1 rounded-lg border border-line bg-ink-2 px-2 py-2 text-center text-[11px] font-semibold text-muted">
                      Counter {currency} 1,320
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-ink-2 p-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gold/15 font-display text-sm font-bold text-gold-dark">
                    AK
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-strong">Ahmed K. · Toyota Corolla</p>
                    <p className="flex items-center gap-1 text-[11px] text-muted">
                      <Star size={11} className="fill-gold text-gold" /> 4.9 · 1,284 rides · Verified
                    </p>
                  </div>
                  <BadgeCheck size={18} className="text-success" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="border-y border-line bg-ink-2/40">
        <div className="container-x grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: HandCoins, title: "You set the fare", text: "Offer what the trip is worth. Drivers accept or counter — no algorithm surprises." },
            { icon: ShieldCheck, title: "Verified drivers", text: "Every driver passes document and vehicle review before going online." },
            { icon: Wallet, title: "Transparent wallet", text: `A flat ${commission}% commission. Drivers see every debit, credit and pending amount.` },
            { icon: MapPin, title: "Live tracking", text: "Follow your driver in real time from request to drop-off, with in-app chat." },
          ].map((item) => (
            <div key={item.title} className="flex gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold/20 bg-gold/10 text-gold">
                <item.icon size={19} />
              </span>
              <div>
                <h3 className="font-display text-sm font-semibold text-strong">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-16 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-label justify-center">Ride your way</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-strong sm:text-4xl">
            A category for every trip
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Fares adapt to distance, time and vehicle class. Pick the one that fits your day — every category
            uses the same transparent pricing engine.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(categories.length ? categories : [{ id: "economy", name: "Economy", description: "Affordable everyday city rides", seats: 4 }]).map((category) => {
            const Icon = CATEGORY_ICONS[category.id] || Car;
            return (
              <Link
                key={category.id}
                href={`/app/book?vehicle=${category.id}`}
                className="card-surface card-hover group flex items-center gap-4 p-5"
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-gold/20 bg-gold/10 text-gold transition group-hover:scale-105">
                  <Icon size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-strong">{category.name}</h3>
                    <ArrowRight size={15} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-gold" />
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{category.description}</p>
                  <p className="mt-2 text-[11px] font-semibold text-gold-dark">{category.seats} seats · Book now</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-ink-2/40 py-16 lg:py-20">
        <div className="container-x">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-label">How RYDORA works</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-strong sm:text-4xl">
                Three steps to a fair ride
              </h2>
            </div>
            <Link href="/how-it-works" className="link-gold inline-flex items-center gap-1 text-sm">
              See the full journey <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { step: "01", icon: MapPin, title: "Set pickup & destination", text: "Search any address or drop a pin on the map. We calculate distance, duration and a fair suggested fare." },
              { step: "02", icon: HandCoins, title: "Name your fare", text: "Accept the suggestion or make an offer. Nearby verified drivers respond in real time with accepts or counteroffers." },
              { step: "03", icon: Navigation, title: "Ride & pay the driver", text: "Pick your driver, track the approach live, chat in-app and pay the agreed fare directly. No surprises." },
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-line bg-card p-6">
                <span className="absolute right-5 top-4 font-display text-4xl font-bold text-strong/[0.04]">{item.step}</span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold text-[#04332E]">
                  <item.icon size={19} />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-strong">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Driver CTA */}
      <section className="container-x py-16 lg:py-20">
        <div className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-gold/[0.12] via-card to-card p-7 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <span className="chip-gold"><Car size={12} /> For drivers</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-strong sm:text-4xl">
                Keep more of every fare
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                No registration fee. No monthly subscription. Just a flat {commission}% commission on completed
                rides, deducted from a wallet you control. Top up manually, track every transaction, and go
                online whenever you want.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/driver/register" className="btn-gold">
                  Apply as a driver <ArrowRight size={16} />
                </Link>
                <Link href="/driver/login" className="btn-dark">
                  Driver sign in
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Banknote, label: "Commission", value: `${commission}% flat` },
                { icon: Wallet, label: "Wallet", value: "Manual top-up" },
                { icon: Clock, label: "Availability", value: "You decide" },
                { icon: BadgeCheck, label: "Verification", value: "Admin reviewed" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-line bg-ink/60 p-4">
                  <item.icon size={18} className="text-gold" />
                  <p className="mt-3 text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-strong">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recent real activity */}
      {recent.length ? (
        <section className="container-x pb-16">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Recently completed on RYDORA</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {recent.map((ride, index) => (
              <div key={index} className="card-surface flex items-center gap-3 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
                  <CheckCircle2 size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-strong">
                    {ride.pickup?.label || "Pickup"} → {ride.destination?.label || "Destination"}
                  </p>
                  <p className="text-[11px] text-muted">
                    {formatDistance(ride.distanceKm)} · {formatDuration(ride.durationMin)} ·{" "}
                    {formatCurrency(ride.agreedFare, currency)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* FAQ */}
      <section className="border-t border-line bg-ink-2/40 py-16 lg:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="section-label">Good to know</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-strong sm:text-4xl">
              Questions, answered
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Still curious? Our support team is available around the clock.
            </p>
            <Link href="/contact" className="link-gold mt-4 inline-flex items-center gap-1 text-sm">
              Contact support <ArrowRight size={15} />
            </Link>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "How is the suggested fare calculated?",
                a: "Distance, estimated travel time and your chosen vehicle category are combined with the platform's base fare, per-kilometre and per-minute rates. You can always offer a different amount within the allowed range.",
              },
              {
                q: "How does the driver commission work?",
                a: `Drivers keep the cash fare and RYDORA charges a flat ${commission}% commission, deducted from the driver wallet. If the wallet balance is insufficient, the remainder is recorded as pending commission and can be cleared with a top-up.`,
              },
              {
                q: "How do drivers top up their wallet?",
                a: "Drivers submit a manual top-up request with the transfer reference and optional proof. An administrator verifies the transfer and approves it — the wallet is credited only after approval.",
              },
              {
                q: "Is my payment information stored?",
                a: "No card or payment credentials are stored. Fares are paid directly between passenger and driver. Wallet top-ups are verified manually by the RYDORA team.",
              },
              {
                q: "Can I install RYDORA on my phone?",
                a: "Yes. RYDORA is a progressive web app. Open it in a supported browser and use the install prompt or your browser's 'Add to home screen' option.",
              },
            ].map((item) => (
              <details key={item.q} className="group rounded-xl border border-line bg-card px-5 py-4 open:border-gold/30">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-strong">
                  {item.q}
                  <span className="text-gold transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-x py-16">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-card px-6 py-12 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,191,166,0.12),transparent_65%)]" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight text-strong sm:text-4xl">
              Ready to ride on your terms?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Create a free passenger account, set your fare and choose from verified drivers near you.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn-gold btn-lg">
                Create free account <ArrowRight size={17} />
              </Link>
              <Link href="/login" className="btn-dark btn-lg">
                Sign in to your account
              </Link>
            </div>
            <p className="mt-4 text-[11px] text-muted">
              Free for passengers · No subscription · {stats.cities} cities and growing
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
