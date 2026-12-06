import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, HandCoins, HeartHandshake, MapPinned, ShieldCheck, Sparkles, Users } from "lucide-react";
import { CITIES } from "@/lib/constants";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About",
  description: "RYDORA's mission, values, safety commitments, terms and privacy approach.",
};

export default async function AboutPage() {
  let settings = null;
  try {
    settings = await getPublicSettings();
  } catch {
    settings = null;
  }
  const app = settings?.app || {};
  const commission = settings?.commissionPercent ?? 10;

  return (
    <div>
      <section className="relative border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(0,191,166,0.1),transparent_60%)]" />
        <div className="container-x relative py-14 sm:py-20">
          <span className="chip-gold"><Sparkles size={12} /> About RYDORA</span>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold tracking-tight text-strong sm:text-5xl">
            Ride-hailing that respects <span className="gold-text">both sides</span> of the fare
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            {app.description ||
              "RYDORA is a premium ride-hailing marketplace where passengers and drivers agree on the fare."}{" "}
            We built it around a simple belief: a fair price is one that a passenger is willing to offer and a
            driver is willing to accept — not one an algorithm decides behind closed doors.
          </p>
          <div className="mt-8 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ["Cities", CITIES.length],
              ["Commission", `${commission}%`],
              ["Registration fee", "Rs 0"],
              ["Subscription", "None"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-line bg-card p-4">
                <p className="font-display text-xl font-bold text-strong">{value}</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-muted">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="section-label">Our mission</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-strong">
              Make every trip a negotiation, not a gamble
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-muted">
            <p>
              Surge pricing, opaque fares and unpredictable earnings erode trust on both sides of a ride. RYDORA
              replaces that with a transparent marketplace: a fare engine that shows its inputs, real-time offers
              and counteroffers, and a ledger that records every commission movement.
            </p>
            <p>
              Passengers get control over what they pay. Drivers get control over which trips they accept and full
              visibility of their earnings. RYDORA earns a flat {commission}% commission on completed rides — no
              registration fee, no monthly subscription, no hidden deductions.
            </p>
            <p>
              We are building for cities where trust matters most: verified drivers, document review by real
              administrators, in-app contact, live tracking and an auditable wallet system.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-ink-2/40 py-16">
        <div className="container-x">
          <p className="section-label">What we stand for</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-strong">Principles, not slogans</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: HandCoins, title: "Fair by design", text: "Both sides see the same fare and the same commission rules. No dark patterns." },
              { icon: ShieldCheck, title: "Verified trust", text: "Drivers cannot go online until their documents and vehicle are approved." },
              { icon: Users, title: "Human support", text: "Manual wallet review and a contact channel staffed by real people." },
              { icon: MapPinned, title: "Built local", text: "Designed around Pakistani cities, landmarks, payment habits and roads." },
            ].map((item) => (
              <div key={item.title} className="card-surface p-5">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/10 text-gold"><item.icon size={19} /></span>
                <h3 className="mt-4 font-display text-base font-semibold text-strong">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="safety" className="container-x scroll-mt-24 py-16">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-success/10 text-success"><ShieldCheck size={20} /></span>
            <h2 className="mt-4 font-display text-2xl font-bold text-strong">Safety & verification</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {[
                "Every driver application is reviewed by an administrator before approval.",
                "Driving license, national ID and vehicle registration are required.",
                "Vehicles must be active and match the ride category before receiving requests.",
                "Suspended accounts are blocked from signing in and from receiving rides.",
                "Ride chat and live location stay inside the platform — no phone number exposure by default.",
                "Administrators can review rides, cancel in-progress trips and audit wallet movements.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <BadgeCheck size={15} className="mt-0.5 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-card p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><Building2 size={18} /></span>
              <h2 className="mt-3 font-display text-lg font-semibold text-strong">The company</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                RYDORA Mobility builds marketplace software for urban transport. The platform is operated locally,
                with support, verification and wallet approvals handled by the RYDORA team.
              </p>
              <p className="mt-3 text-xs text-muted">{settings?.support?.address || "RYDORA House, Karachi, Pakistan"}</p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><HeartHandshake size={18} /></span>
              <h2 className="mt-3 font-display text-lg font-semibold text-strong">Community commitments</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Respectful conduct is required from passengers and drivers. Ratings, ride reports and support
                tickets feed into account reviews. Safety concerns are prioritised.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-ink-2/40 py-16">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div id="terms" className="scroll-mt-24">
            <p className="section-label">Terms</p>
            <h2 className="font-display text-2xl font-bold text-strong">Terms of use</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              <p>
                RYDORA connects passengers with independent drivers. The agreed fare is payable directly to the
                driver. RYDORA charges drivers a platform commission on completed rides as displayed in the driver
                wallet.
              </p>
              <p>
                Accounts must provide accurate information. Fraudulent documents, fake top-up references or abusive
                conduct may result in suspension. Fares and commission rules are displayed before a ride is
                confirmed.
              </p>
              <p>
                Wallet top-ups are verified manually. A top-up is credited only after administrator approval and is
                recorded in the wallet ledger. Duplicate transaction references are rejected.
              </p>
            </div>
          </div>
          <div id="privacy" className="scroll-mt-24">
            <p className="section-label">Privacy</p>
            <h2 className="font-display text-2xl font-bold text-strong">Privacy approach</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              <p>
                We collect the information needed to operate rides: account details, vehicle and document data for
                drivers, ride history, ratings and wallet records. Passwords are stored as bcrypt hashes; sessions
                use signed, HTTP-only cookies.
              </p>
              <p>
                Documents are served through authenticated endpoints. The service worker never caches private app
                routes, API responses or session data. Location is used for matching, tracking and safety.
              </p>
              <p>
                We do not sell personal data. Contact{" "}
                <a href={`mailto:${settings?.support?.email || "support@rydora.app"}`} className="link-gold">
                  {settings?.support?.email || "support@rydora.app"}
                </a>{" "}
                for privacy requests.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <div className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-gold/25 bg-gold/[0.05] p-7 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="font-display text-xl font-bold text-strong">Want to shape how RYDORA works?</h2>
            <p className="mt-1 text-sm text-muted">Tell us what would make rides fairer for you.</p>
          </div>
          <Link href="/contact" className="btn-gold">Get in touch <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}
