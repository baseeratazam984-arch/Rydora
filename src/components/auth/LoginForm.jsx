"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { FormError, Input } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/form";

function safeNext(next, prefix, fallback) {
  if (!next) return fallback;
  try {
    const decoded = decodeURIComponent(next);
    if (decoded.startsWith(prefix)) return decoded;
  } catch {
    // Ignore malformed next values.
  }
  return fallback;
}

export default function LoginForm({ role = "user", fallback = "/app", nextPrefix = "/app", links = null }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setErrors({});
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: { ...form, role, remember },
      });
      toast.success("Welcome back to RYDORA.", "Signed in");
      const target = safeNext(params.get("next"), nextPrefix, data.redirect || fallback);
      router.replace(target);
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
        label="Email address"
        type="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
        error={errors.email}
      />
      <div>
        <div className="relative">
          <Input
            label="Password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            error={errors.password}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShow((current) => !current)}
            className="absolute right-3 top-[38px] rounded-md p-1.5 text-muted transition hover:text-strong"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Checkbox label="Keep me signed in" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
        <Link href="/contact?topic=general" className="text-xs font-semibold text-gold-dark hover:text-deep">
          Need help?
        </Link>
      </div>

      <button type="submit" className="btn-gold w-full" disabled={loading}>
        {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
        Sign in
      </button>

      {links}
    </form>
  );
}
