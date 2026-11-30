import Link from "next/link";
import { ArrowLeft, BadgeCheck, HandCoins, MapPin, ShieldCheck } from "lucide-react";
import Logo from "@/components/ui/Logo";

export default function AuthShell({ children, eyebrow, title, subtitle, footer, compact = false, wide = false }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-line bg-ink-2 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-gold/[0.09] blur-[100px]" />
          <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-gold/[0.07] blur-[90px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(214,168,79,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(214,168,79,0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        </div>

        <div className="relative p-10 xl:p-14">
          <Link href="/" aria-label="RYDORA home">
            <Logo size={42} />
          </Link>
          <h1 className="mt-16 max-w-md font-display text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
            Your city.
            <br />
            <span className="gold-text">Your price.</span>
            <br />
            Your ride.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Join a ride-hailing marketplace where passengers and verified drivers agree on the fare — with live
            tracking, transparent commission and a wallet ledger you can audit.
          </p>

          <ul className="mt-8 space-y-3.5">
            {[
              { icon: HandCoins, text: "Offer your fare, or accept the suggestion" },
              { icon: ShieldCheck, text: "Document-verified drivers only" },
              { icon: MapPin, text: "Live location from request to drop-off" },
              { icon: BadgeCheck, text: "Flat 10% commission, no subscriptions" },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-sm text-muted">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/20 bg-gold/10 text-gold">
                  <item.icon size={16} />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative border-t border-line px-10 py-5 text-xs text-muted xl:px-14">
          © {new Date().getFullYear()} RYDORA Mobility · Built for the city
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="lg:hidden" aria-label="RYDORA home">
            <Logo size={34} />
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-gold"
          >
            <ArrowLeft size={14} /> Back to home
          </Link>
        </div>

        <div className={`flex flex-1 items-center justify-center px-5 pb-12 sm:px-8 ${compact ? "" : "py-4"}`}>
          <div className={`w-full ${wide ? "max-w-2xl" : "max-w-md"}`}>
            {eyebrow ? <p className="section-label">{eyebrow}</p> : null}
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h2>
            {subtitle ? <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p> : null}
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </div>
      </main>
    </div>
  );
}
