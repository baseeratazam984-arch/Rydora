import Link from "next/link";
import { ArrowUpRight, Car, Mail, MapPin, Phone } from "lucide-react";
import Logo from "@/components/ui/Logo";

export default function SiteFooter({ support }) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line bg-ink-2/60">
      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div>
          <Logo size={38} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            A premium ride-hailing marketplace where passengers and drivers agree on the fare. Transparent,
            verified and built for the city.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/app/book" className="btn-gold btn-sm">
              Book a ride <ArrowUpRight size={14} />
            </Link>
            <Link href="/driver/register" className="btn-outline btn-sm">
              <Car size={14} /> Drive with us
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-dark">Platform</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {[
              ["How it works", "/how-it-works"],
              ["About RYDORA", "/about"],
              ["Passenger app", "/app"],
              ["Driver portal", "/driver"],
              ["Safety", "/about#safety"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="transition hover:text-gold">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-dark">Account</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {[
              ["Sign in", "/login"],
              ["Create passenger account", "/register"],
              ["Driver sign in", "/driver/login"],
              ["Driver application", "/driver/register"],
              ["Admin access", "/admin/login"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="transition hover:text-gold">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-dark">Support</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li className="flex items-start gap-2.5">
              <Phone size={15} className="mt-0.5 shrink-0 text-gold" />
              <span>{support?.phone || "+92 300 000 0000"}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail size={15} className="mt-0.5 shrink-0 text-gold" />
              <span className="break-all">{support?.email || "support@rydora.app"}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin size={15} className="mt-0.5 shrink-0 text-gold" />
              <span>{support?.address || "RYDORA House, Karachi, Pakistan"}</span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-muted">{support?.hours || "24/7 rider and driver support"}</p>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted sm:flex-row">
          <p>© {year} RYDORA Mobility. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/contact" className="transition hover:text-gold">Help centre</Link>
            <Link href="/about#terms" className="transition hover:text-gold">Terms</Link>
            <Link href="/about#privacy" className="transition hover:text-gold">Privacy</Link>
            <span className="hidden sm:inline">Built for the city · PWA ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
