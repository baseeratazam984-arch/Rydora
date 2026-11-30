"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import Logo from "@/components/ui/Logo";
import Avatar from "@/components/ui/avatar";
import { useResource } from "@/hooks/useResource";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data } = useResource("/api/auth/me?role=user", { silent: true });
  const account = data?.authenticated ? data.account : null;

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-ink/85 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Link href="/" className="shrink-0" aria-label="RYDORA home">
          <Logo size={34} />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active ? "bg-white/5 text-gold" : "text-muted hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 sm:flex">
          {account ? (
            <Link href="/app" className="btn-dark btn-sm">
              <Avatar src={account.profileImage} name={account.name} size="xs" />
              <span className="max-w-[9rem] truncate">{account.name.split(" ")[0]}</span>
              <LayoutDashboard size={14} className="text-gold" />
            </Link>
          ) : (
            <Link href="/login" className="btn-ghost btn-sm">
              <LogIn size={15} /> Sign in
            </Link>
          )}
          <Link href="/app/book" className="btn-gold btn-sm">
            Book a ride <ArrowRight size={15} />
          </Link>
        </div>

        <button
          type="button"
          className="rounded-lg border border-line p-2 text-muted transition hover:text-white sm:hidden"
          onClick={() => setOpen((current) => !current)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-line bg-ink px-4 pb-5 pt-3 sm:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href={account ? "/app" : "/login"} onClick={() => setOpen(false)} className="btn-dark btn-sm">
              {account ? "My account" : "Sign in"}
            </Link>
            <Link href="/app/book" onClick={() => setOpen(false)} className="btn-gold btn-sm">
              Book a ride
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
