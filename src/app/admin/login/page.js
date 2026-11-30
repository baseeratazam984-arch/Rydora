import { Suspense } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/data-display";

export const metadata = {
  title: "Administrator sign in",
  description: "Restricted RYDORA administration portal.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <AuthShell
      eyebrow="Restricted access"
      title="Administrator sign in"
      subtitle="This portal is for authorised RYDORA staff only. All actions are logged against your admin account."
      footer={
        <div className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-center text-xs text-muted">
          Not staff? <Link href="/login" className="font-semibold text-gold hover:text-gold-light">Passenger sign in</Link>
          <span className="mx-2 text-line">·</span>
          <Link href="/driver/login" className="text-muted hover:text-white">Driver sign in</Link>
        </div>
      }
    >
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LoginForm
          role="admin"
          fallback="/admin"
          nextPrefix="/admin"
          links={
            <p className="text-center text-[11px] leading-relaxed text-muted">
              Admin accounts are provisioned by the platform owner. There is no public admin registration.
            </p>
          }
        />
      </Suspense>
    </AuthShell>
  );
}
