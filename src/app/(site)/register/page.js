import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import RegisterUserForm from "@/components/auth/RegisterUserForm";

export const metadata = {
  title: "Create account",
  description: "Create a free RYDORA passenger account and start booking negotiated rides.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Free passenger account"
      title="Create your account"
      subtitle="No subscription, no booking fee. Just set your fare and choose a verified driver."
      footer={
        <div className="space-y-4">
          <p className="text-center text-sm text-muted">
            Already have an account? <Link href="/login" className="link-gold">Sign in</Link>
          </p>
          <div className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-center text-xs text-muted">
            Want to earn instead?{" "}
            <Link href="/driver/register" className="font-semibold text-gold hover:text-gold-light">
              Apply as a driver
            </Link>
          </div>
        </div>
      }
    >
      <RegisterUserForm />
    </AuthShell>
  );
}
