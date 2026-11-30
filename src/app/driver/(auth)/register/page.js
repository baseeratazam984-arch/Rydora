import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import DriverRegisterForm from "@/components/auth/DriverRegisterForm";

export const metadata = {
  title: "Become a driver",
  description: "Apply to drive with RYDORA. Upload your vehicle and verification documents for admin review.",
};

export default function DriverRegisterPage() {
  return (
    <AuthShell
      wide
      eyebrow="Driver application"
      title="Drive with RYDORA"
      subtitle="No registration fee. No monthly subscription. A flat 10% commission on completed rides."
      footer={
        <p className="text-center text-sm text-muted">
          Already registered? <Link href="/driver/login" className="link-gold">Driver sign in</Link>
        </p>
      }
    >
      <DriverRegisterForm />
    </AuthShell>
  );
}
