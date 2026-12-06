import Link from "next/link";
import { ArrowRight, Banknote, CheckCircle2, Clock, HandCoins, MapPin, Navigation, ShieldCheck, Smartphone, Star, Wallet } from "lucide-react";

export const metadata = {
  title: "How it works",
  description: "Learn how RYDORA fare negotiation, live tracking, driver verification, wallets and commission work.",
};

const PASSENGER_STEPS = [
  {
    icon: MapPin,
    title: "Set your route",
    text: "Search for a pickup and destination, or drop pins on the live map. RYDORA calculates the road distance and estimated travel time.",
  },
  {
    icon: HandCoins,
    title: "Name your fare",
    text: "We suggest a fair fare based on distance, time and vehicle class. Accept it or offer your own amount within the allowed range.",
  },
  {
    icon: Star,
    title: "Choose your driver",
    text: "Nearby verified drivers accept your offer or send a counteroffer. Review their rating, vehicle and trip count, then select the best fit.",
  },
  {
    icon: Navigation,
    title: "Track and ride",
    text: "Follow the driver's live location, chat in-app, and see each stage — assigned, on the way, arrived, in progress, completed.",
  },
  {
    icon: CheckCircle2,
    title: "Pay and rate",
    text: "Pay the agreed fare directly to your driver and rate the trip. Your rating keeps the marketplace accountable.",
  },
];

const DRIVER_STEPS = [
  {
    icon: ShieldCheck,
    title: "Apply and verify",
    text: "Register with your vehicle details and upload your driving license, ID and vehicle registration. An administrator reviews every application.",
  },
  {
    icon: Clock,
    title: "Go online",
    text: "After approval, share your live location and toggle online. You only see requests for your registered vehicle category.",
  },
  {
    icon: HandCoins,
    title: "Accept or counter",
    text: "See the passenger's offer, route and distance to pickup. Accept it or counter with your price. You choose which requests to take.",
  },
  {
    icon: Banknote,
    title: "Complete and keep the fare",
    text: "Update each ride stage as you go. You collect the agreed fare directly, then RYDORA records the flat commission in your wallet ledger.",
  },
  {
    icon: Wallet,
    title: "Manage your wallet",
    text: "Top up manually with a transfer reference. Once an administrator verifies it, your balance is credited and pending commission can be settled.",
  },
];

export default function HowItWorksPage() {
  return (
    <div>
      <section className="relative border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,191,166,0.09),transparent_60%)]" />
        <div className="container-x relative py-14 text-center sm:py-20">
          <p className="section-label justify-center">How RYDORA works</p>
          <h1 className="mx-auto max-w-3xl font-display text-4xl font-bold tracking-tight text-strong sm:text-5xl">
            A fair fare, agreed by <span className="gold-text">both sides</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Traditional ride-hailing hides pricing behind an algorithm. RYDORA opens the negotiation: passengers
            make an offer, drivers respond, and the marketplace finds the price that works.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/app/book" className="btn-gold">Book a ride <ArrowRight size={16} /></Link>
            <Link href="/driver/register" className="btn-outline">Become a driver</Link>
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="mb-9 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/10 text-gold"><MapPin size={20} /></span>
          <div>
            <h2 className="font-display text-2xl font-bold text-strong">For passengers</h2>
            <p className="text-sm text-muted">From request to rating in five steps.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PASSENGER_STEPS.map((step, index) => (
            <div key={step.title} className="card-surface relative p-5">
              <span className="absolute right-4 top-4 font-display text-3xl font-bold text-strong/[0.05]">0{index + 1}</span>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><step.icon size={18} /></span>
              <h3 className="mt-3.5 font-display text-base font-semibold text-strong">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-ink-2/40 py-16">
        <div className="container-x">
          <div className="mb-9 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/10 text-gold"><Navigation size={20} /></span>
            <div>
              <h2 className="font-display text-2xl font-bold text-strong">For drivers</h2>
              <p className="text-sm text-muted">Verification, availability, earnings and a wallet you control.</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DRIVER_STEPS.map((step, index) => (
              <div key={step.title} className="card-surface relative p-5">
                <span className="absolute right-4 top-4 font-display text-3xl font-bold text-strong/[0.05]">0{index + 1}</span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><step.icon size={18} /></span>
                <h3 className="mt-3.5 font-display text-base font-semibold text-strong">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-gold/25 bg-gold/[0.05] p-6 lg:col-span-2">
            <span className="chip-gold"><Banknote size={12} /> Transparent economics</span>
            <h2 className="mt-4 font-display text-2xl font-bold text-strong">The 10% commission, explained</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              RYDORA does not charge drivers a registration or monthly fee. On every completed ride, a flat 10%
              platform commission is calculated from the agreed fare. Drivers keep the fare in cash and the
              commission is deducted from their RYDORA wallet.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["Agreed fare", "Rs 1,000"],
                ["Platform commission (10%)", "Rs 100"],
                ["Driver keeps", "Rs 900"],
              ].map(([label, value], index) => (
                <div key={label} className={`rounded-xl border p-4 ${index === 2 ? "border-success/30 bg-success/10" : "border-line bg-ink-2"}`}>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{label}</p>
                  <p className={`mt-1 font-display text-xl font-bold ${index === 2 ? "text-success" : "text-strong"}`}>{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              If the wallet balance cannot cover the commission, the shortfall is recorded as pending commission.
              Platform rules can restrict new rides until the balance is topped up. Every movement is written to an
              immutable ledger.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: ShieldCheck, title: "Verified only", text: "Approved documents and active vehicles are required before a driver can go online." },
              { icon: Smartphone, title: "Installable PWA", text: "Add RYDORA to your home screen for a full-screen, app-like experience with an offline fallback." },
              { icon: Clock, title: "Live status", text: "Socket-powered updates keep both sides in sync without refreshing." },
            ].map((item) => (
              <div key={item.title} className="card-surface flex gap-3 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><item.icon size={18} /></span>
                <div>
                  <h3 className="font-display text-sm font-semibold text-strong">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-ink-2/40 py-14">
        <div className="container-x flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="font-display text-2xl font-bold text-strong">Ready to try it?</h2>
            <p className="mt-1 text-sm text-muted">Book your first negotiated ride in under a minute.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-gold">Create account</Link>
            <Link href="/contact" className="btn-dark">Talk to support</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
