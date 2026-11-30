"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { Checkbox, FormError, Input } from "@/components/ui/form";

export default function RegisterUserForm() {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setErrors({});
    if (form.password !== form.confirm) {
      setErrors({ confirm: "Passwords do not match." });
      return;
    }
    if (!agree) {
      setError("Please accept the terms of use and privacy policy to continue.");
      return;
    }
    setLoading(true);
    try {
      await api("/api/auth/register/user", {
        method: "POST",
        body: { name: form.name, email: form.email, phone: form.phone, password: form.password },
      });
      toast.success("Your passenger account is ready.", "Welcome to RYDORA");
      router.replace("/app");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      if (err.details) setErrors(err.details);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormError message={error} />
      <Input
        label="Full name"
        required
        autoComplete="name"
        placeholder="e.g. Ayesha Khan"
        value={form.name}
        onChange={(event) => update("name", event.target.value)}
        error={errors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
        />
        <Input
          label="Phone"
          required
          autoComplete="tel"
          placeholder="+92 300 1234567"
          value={form.phone}
          onChange={(event) => update("phone", event.target.value)}
          error={errors.phone}
        />
      </div>
      <div className="relative">
        <Input
          label="Password"
          type={show ? "text" : "password"}
          required
          autoComplete="new-password"
          placeholder="At least 8 characters with a number"
          value={form.password}
          onChange={(event) => update("password", event.target.value)}
          error={errors.password}
          className="pr-11"
        />
        <button
          type="button"
          onClick={() => setShow((current) => !current)}
          className="absolute right-3 top-[38px] rounded-md p-1.5 text-muted transition hover:text-white"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <Input
        label="Confirm password"
        type={show ? "text" : "password"}
        required
        autoComplete="new-password"
        placeholder="Repeat your password"
        value={form.confirm}
        onChange={(event) => update("confirm", event.target.value)}
        error={errors.confirm}
      />
      <Checkbox
        label={
          <>
            I agree to the{" "}
            <Link href="/about#terms" className="text-gold hover:text-gold-light">terms of use</Link> and{" "}
            <Link href="/about#privacy" className="text-gold hover:text-gold-light">privacy policy</Link>.
          </>
        }
        checked={agree}
        onChange={(event) => setAgree(event.target.checked)}
      />
      <button type="submit" className="btn-gold w-full" disabled={loading}>
        {loading ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
        Create passenger account
      </button>
    </form>
  );
}
