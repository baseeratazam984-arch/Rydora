"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldAlert,
  Star,
  User,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { PageHeader, SectionTitle, Alert, KeyValue } from "@/components/ui/data-display";
import { Input, FormError } from "@/components/ui/form";
import FileUpload from "@/components/ui/file-upload";
import Avatar from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatDate, formatNumber } from "@/lib/format";

export default function PassengerProfilePage() {
  const { account, refresh } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ name: "", phone: "", profileImage: "" });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    if (!account) return;
    setForm({
      name: account.name || "",
      phone: account.phone || "",
      profileImage: account.profileImage || "",
    });
  }, [account]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError("");
    try {
      await api("/api/users/me", {
        method: "PATCH",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          profileImage: form.profileImage,
        },
      });
      await refresh?.({ silent: true });
      toast.success("Your profile has been updated.", "Saved");
    } catch (error) {
      setFormError(errorMessage(error));
      if (error.details) setErrors(error.details);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordErrors({});
    if (password.newPassword !== password.confirm) {
      setPasswordErrors({ confirm: "Passwords do not match." });
      return;
    }
    setPasswordSaving(true);
    try {
      await api("/api/users/me/password", {
        method: "POST",
        body: {
          currentPassword: password.currentPassword,
          newPassword: password.newPassword,
        },
      });
      setPassword({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Your password was changed.", "Password updated");
    } catch (error) {
      setPasswordError(errorMessage(error));
      if (error.details) setPasswordErrors(error.details);
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Keep your contact details up to date so drivers can reach you when it matters."
        actions={
          <Link href="/app/history" className="btn-dark btn-sm">
            View ride history
          </Link>
        }
      />

      {account?.status === "suspended" ? (
        <Alert tone="error" title="Account suspended" className="mb-5">
          Your account is currently suspended. Contact support to resolve this before booking new rides.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <form onSubmit={saveProfile} className="card-surface p-5 sm:p-6" noValidate>
            <SectionTitle title="Personal details" description="This information is shared with your assigned driver." />

            <div className="mb-5 flex flex-wrap items-center gap-4">
              <Avatar src={form.profileImage} name={form.name || account?.name} size="2xl" ring />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-strong">{account?.name || "Rider"}</p>
                <p className="text-xs text-muted">Passenger account</p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                  <Star size={12} className="fill-gold text-gold" />
                  <span className="font-semibold text-strong">
                    {(account?.rating?.average || 5).toFixed(1)}
                  </span>
                  <span>· {account?.totalRides || 0} rides</span>
                </div>
              </div>
            </div>

            <FormError message={formError} />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                error={errors.name}
                autoComplete="name"
                minLength={2}
                maxLength={80}
              />
              <Input
                label="Phone number"
                required
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                error={errors.phone}
                autoComplete="tel"
                placeholder="+92 300 0000000"
              />
              <Input
                label="Email address"
                value={account?.email || ""}
                readOnly
                disabled
                hint="Email cannot be changed. Contact support if needed."
              />
              <Input
                label="Member since"
                value={formatDate(account?.createdAt)}
                readOnly
                disabled
              />
            </div>

            <div className="mt-4">
              <FileUpload
                label="Profile photo"
                type="avatar"
                accept="image/*"
                value={form.profileImage}
                onChange={(file) => update("profileImage", file?.url || "")}
                hint="Square JPG or PNG up to 5 MB"
              />
            </div>

            <div className="mt-5 flex justify-end">
              <button type="submit" className="btn-gold" disabled={saving}>
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save changes
              </button>
            </div>
          </form>

          <form onSubmit={changePassword} className="card-surface p-5 sm:p-6" noValidate>
            <SectionTitle
              title="Change password"
              description="Use at least 8 characters with a letter and a number."
            />

            <FormError message={passwordError} />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Current password"
                type="password"
                required
                value={password.currentPassword}
                onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))}
                error={passwordErrors.currentPassword}
                autoComplete="current-password"
                containerClass="sm:col-span-2"
              />
              <Input
                label="New password"
                type="password"
                required
                value={password.newPassword}
                onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))}
                error={passwordErrors.newPassword}
                autoComplete="new-password"
                minLength={8}
              />
              <Input
                label="Confirm new password"
                type="password"
                required
                value={password.confirm}
                onChange={(event) => setPassword((current) => ({ ...current, confirm: event.target.value }))}
                error={passwordErrors.confirm}
                autoComplete="new-password"
                minLength={8}
              />
            </div>

            <div className="mt-5 flex justify-end">
              <button type="submit" className="btn-outline" disabled={passwordSaving}>
                {passwordSaving ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                Update password
              </button>
            </div>
          </form>
        </div>

        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <User size={16} className="text-gold" /> Account summary
            </h3>
            <dl className="mt-4 grid gap-4">
              <KeyValue
                label="Status"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    {account?.status === "suspended" ? (
                      <ShieldAlert size={13} className="text-error" />
                    ) : (
                      <CheckCircle2 size={13} className="text-success" />
                    )}
                    {account?.status === "suspended" ? "Suspended" : "Active"}
                  </span>
                }
              />
              <KeyValue label="Rides completed" value={formatNumber(account?.totalRides || 0)} />
              <KeyValue label="Rating" value={`${(account?.rating?.average || 5).toFixed(1)} / 5`} />
              <KeyValue label="Joined" value={formatDate(account?.createdAt)} />
              <KeyValue
                label="Last login"
                value={account?.lastLoginAt ? formatDate(account.lastLoginAt, { hour: "numeric", minute: "2-digit" }) : "—"}
              />
            </dl>
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <BadgeCheck size={16} className="text-gold" /> Trust & safety
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex gap-2">
                <Mail size={13} className="mt-0.5 shrink-0 text-gold" />
                Your email is used for sign-in and receipts only.
              </li>
              <li className="flex gap-2">
                <Phone size={13} className="mt-0.5 shrink-0 text-gold" />
                Your phone number is revealed only to a confirmed driver.
              </li>
              <li className="flex gap-2">
                <CalendarDays size={13} className="mt-0.5 shrink-0 text-gold" />
                We never share your data with third-party advertisers.
              </li>
            </ul>
            <Link href="/about#privacy" className="link-gold mt-3 inline-block text-xs">
              Read privacy policy
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
