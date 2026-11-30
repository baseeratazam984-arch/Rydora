import { Suspense } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/data-display";

export const metadata = {
  title: "Driver sign in",
  description: "Sign in to the RYDORA driver portal to manage requests, rides, earnings and your wallet.",
};

export default function DriverLoginPage() {
  return (
    <AuthShell
      eyebrow="Driver portal"
      title="Driver sign in"
      subtitle="Go online, respond to ride requests and track your earnings and commission."
      footer={
        <div className="space-y-4">
          <p className="text-center text-sm text-muted">
            Not a RYDORA driver yet?{" "}
            <Link href="/driver/register" className="link-gold">Apply now</Link>
          </p>
          <div className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-center text-xs">
            <Link href="/login" className="font-semibold text-gold hover:text-gold-light">Passenger sign in</Link>
            <span className="mx-2 text-line">·</span>
            <Link href="/admin/login" className="text-muted hover:text-white">Administrator</Link>
          </div>
        </div>
      }
    >
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LoginForm
          role="driver"
          fallback="/driver"
          nextPrefix="/driver"
          links={
            <p className="text-center text-[11px] text-muted">
              Your account must be approved before you can go online.
            </p>
          }
        />
      </Suspense>
    </AuthShell>
  );
}
