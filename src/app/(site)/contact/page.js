import { Clock, Headphones, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import ContactForm from "@/components/site/ContactForm";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact",
  description: "Reach RYDORA support for passenger help, driver questions, wallet issues or safety concerns.",
};

export default async function ContactPage() {
  let support = null;
  try {
    support = (await getPublicSettings()).support;
  } catch {
    support = null;
  }

  const items = [
    { icon: Phone, label: "Call support", value: support?.phone || "+92 300 000 0000", href: `tel:${(support?.phone || "").replace(/\s+/g, "")}` },
    { icon: Mail, label: "Email", value: support?.email || "support@rydora.app", href: `mailto:${support?.email || "support@rydora.app"}` },
    { icon: MessageCircle, label: "WhatsApp", value: support?.whatsapp || "+92 300 000 0000", href: `https://wa.me/${(support?.whatsapp || "").replace(/[^0-9]/g, "")}` },
    { icon: MapPin, label: "Office", value: support?.address || "RYDORA House, Karachi, Pakistan" },
  ];

  return (
    <div>
      <section className="relative border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,191,166,0.09),transparent_60%)]" />
        <div className="container-x relative py-14 text-center sm:py-18">
          <p className="section-label justify-center">Contact</p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-strong sm:text-5xl">
            We are here to <span className="gold-text">help</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Ride issue, wallet question, driver application or safety concern — send a message and a real person
            will get back to you.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-muted">
            <Clock size={14} className="text-gold" /> {support?.hours || "24/7 rider and driver support"}
          </p>
        </div>
      </section>

      <section className="container-x grid gap-8 py-14 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-3">
          {items.map((item) => {
            const content = (
              <div className="card-surface card-hover flex items-start gap-3.5 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
                  <item.icon size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{item.label}</p>
                  <p className="mt-0.5 break-words text-sm font-medium text-strong">{item.value}</p>
                </div>
              </div>
            );
            return item.href ? (
              <a key={item.label} href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="block">
                {content}
              </a>
            ) : (
              <div key={item.label}>{content}</div>
            );
          })}

          <div className="rounded-2xl border border-line bg-ink-2 p-5">
            <Headphones size={18} className="text-gold" />
            <h2 className="mt-2.5 font-display text-sm font-semibold text-strong">Fastest route to a resolution</h2>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>• Include your ride number (RYD-…) for trip issues.</li>
              <li>• Include the top-up request number (TOP-…) for wallet issues.</li>
              <li>• Never share your password or card details with anyone.</li>
            </ul>
          </div>
        </div>

        <div>
          <h2 className="mb-4 font-display text-xl font-semibold text-strong">Send us a message</h2>
          <ContactForm />
        </div>
      </section>
    </div>
  );
}
