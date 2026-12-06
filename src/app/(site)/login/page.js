import { Suspense } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/data-display";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your RYDORA passenger account to book rides and negotiate fares.",
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Passenger access"
      title="Welcome back"
      subtitle="Sign in to book a ride, track your driver and manage your trips."
      footer={
        <div className="space-y-4">
          <p className="text-center text-sm text-muted">
            New to RYDORA?{" "}
            <Link href="/register" className="link-gold">Create a free account</Link>
          </p>
          <div className="rounded-xl border border-line bg-ink-2 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Other portals</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              <Link href="/driver/login" className="font-semibold text-gold-dark hover:text-deep">Driver sign in</Link>
              <Link href="/driver/register" className="text-muted hover:text-strong">Become a driver</Link>
              <Link href="/admin/login" className="text-muted hover:text-strong">Administrator</Link>
            </div>
          </div>
        </div>
      }
    >
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LoginForm
          role="user"
          fallback="/app"
          nextPrefix="/app"
          links={
            <p className="text-center text-[11px] text-muted">
              Protected by signed, HTTP-only sessions. Never share your password.
            </p>
          }
        />
      </Suspense>
    </AuthShell>
  );
}
