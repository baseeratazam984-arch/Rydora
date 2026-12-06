"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Car,
  FileCheck2,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, Alert, KeyValue } from "@/components/ui/data-display";
import { Input, Select, FormError } from "@/components/ui/form";
import FileUpload from "@/components/ui/file-upload";
import Avatar from "@/components/ui/avatar";
import { VerificationPill } from "@/components/ui/status";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency, formatDate } from "@/lib/format";

export default function DriverProfilePage() {
  const { account, wallet, refresh } = useAuth();
  const toast = useToast();
  const { data: settingsData } = useResource("/api/settings/public", { silent: true });
  const categories = settingsData?.settings?.vehicleCategories || [];

  const [form, setForm] = useState({
    name: "",
    phone: "",
    profileImage: "",
    currentAddress: "",
    vehicle: {
      category: "economy",
      make: "",
      model: "",
      year: "",
      color: "",
      plateNumber: "",
      seats: "4",
      photo: "",
    },
  });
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
      currentAddress: account.currentAddress || "",
      vehicle: {
        category: account.vehicle?.category || "economy",
        make: account.vehicle?.make || "",
        model: account.vehicle?.model || "",
        year: account.vehicle?.year ? String(account.vehicle.year) : "",
        color: account.vehicle?.color || "",
        plateNumber: account.vehicle?.plateNumber || "",
        seats: account.vehicle?.seats ? String(account.vehicle.seats) : "4",
        photo: account.vehicle?.photo || "",
      },
    });
  }, [account]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function updateVehicle(key, value) {
    setForm((current) => ({ ...current, vehicle: { ...current.vehicle, [key]: value } }));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError("");
    try {
      await api("/api/driver/profile", {
        method: "PATCH",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          profileImage: form.profileImage,
          currentAddress: form.currentAddress.trim(),
          vehicle: {
            ...form.vehicle,
            year: form.vehicle.year ? Number(form.vehicle.year) : undefined,
            seats: form.vehicle.seats ? Number(form.vehicle.seats) : undefined,
          },
        },
      });
      await refresh?.({ silent: true });
      toast.success("Profile and vehicle details updated.", "Saved");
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
      await api("/api/driver/password", {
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
        title="Profile & vehicle"
        description="Keep your contact details, vehicle information and password up to date."
        actions={
          <>
            <VerificationPill status={account?.verificationStatus} />
            <Link href="/driver/verification" className="btn-dark btn-sm">
              <FileCheck2 size={14} /> Documents
            </Link>
          </>
        }
      />

      {account?.status === "suspended" ? (
        <Alert tone="error" title="Account suspended" className="mb-5">
          Your driver account is suspended. Contact RYDORA support to resolve this before accepting rides.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <form onSubmit={save} className="card-surface p-5 sm:p-6" noValidate>
            <SectionTitle
              title="Driver profile"
              description="Your name and photo are shown to passengers after they confirm a ride."
            />

            <div className="mb-5 flex flex-wrap items-center gap-4">
              <Avatar src={form.profileImage} name={form.name || account?.name} size="2xl" ring />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-strong">{account?.name || "Driver"}</p>
                <p className="text-xs text-muted">{account?.email}</p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                  <Star size={12} className="fill-gold text-gold" />
                  <span className="font-semibold text-strong">{(account?.rating?.average || 5).toFixed(1)}</span>
                  <span>· {account?.completedRides || 0} completed rides</span>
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
              />
              <Input
                label="Phone number"
                required
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                error={errors.phone}
                autoComplete="tel"
              />
              <Input label="Email address" value={account?.email || ""} readOnly disabled />
              <Input
                label="Current address"
                value={form.currentAddress}
                onChange={(event) => update("currentAddress", event.target.value)}
                error={errors.currentAddress}
                placeholder="Area, city"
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

            <div className="my-5 divider" />

            <SectionTitle
              title="Vehicle details"
              description="Passengers see this vehicle when you are assigned to their ride."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Vehicle category"
                value={form.vehicle.category}
                onChange={(event) => updateVehicle("category", event.target.value)}
                error={errors["vehicle.category"]}
              >
                {(categories.length ? categories : [{ id: "economy", name: "Economy" }]).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Registration number"
                required
                value={form.vehicle.plateNumber}
                onChange={(event) => updateVehicle("plateNumber", event.target.value)}
                error={errors["vehicle.plateNumber"]}
              />
              <Input
                label="Make"
                required
                value={form.vehicle.make}
                onChange={(event) => updateVehicle("make", event.target.value)}
                error={errors["vehicle.make"]}
              />
              <Input
                label="Model"
                required
                value={form.vehicle.model}
                onChange={(event) => updateVehicle("model", event.target.value)}
                error={errors["vehicle.model"]}
              />
              <Input
                label="Year"
                type="number"
                min={1980}
                max={2100}
                value={form.vehicle.year}
                onChange={(event) => updateVehicle("year", event.target.value)}
                error={errors["vehicle.year"]}
              />
              <Input
                label="Colour"
                required
                value={form.vehicle.color}
                onChange={(event) => updateVehicle("color", event.target.value)}
                error={errors["vehicle.color"]}
              />
              <Input
                label="Seats"
                type="number"
                min={1}
                max={20}
                value={form.vehicle.seats}
                onChange={(event) => updateVehicle("seats", event.target.value)}
                error={errors["vehicle.seats"]}
              />
            </div>

            <div className="mt-4">
              <FileUpload
                label="Vehicle photo (optional)"
                type="vehicle"
                accept="image/*"
                value={form.vehicle.photo}
                onChange={(file) => updateVehicle("photo", file?.url || "")}
                hint="A clear photo of your vehicle, JPG or PNG up to 5 MB"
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
            <SectionTitle title="Change password" description="Use at least 8 characters with a letter and a number." />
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
              <Car size={16} className="text-gold" /> Vehicle summary
            </h3>
            {account?.vehicle ? (
              <>
                {account.vehicle.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={account.vehicle.photo}
                    alt="Vehicle"
                    className="mt-3 h-32 w-full rounded-xl border border-line object-cover"
                  />
                ) : null}
                <dl className="mt-3 grid gap-3">
                  <KeyValue
                    label="Vehicle"
                    value={`${account.vehicle.make} ${account.vehicle.model} · ${account.vehicle.year}`}
                  />
                  <KeyValue label="Plate" value={account.vehicle.plateNumber} />
                  <KeyValue
                    label="Category"
                    value={<span className="capitalize">{account.vehicle.category}</span>}
                  />
                  <KeyValue label="Colour & seats" value={`${account.vehicle.color} · ${account.vehicle.seats} seats`} />
                </dl>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted">Add your vehicle details above to complete your profile.</p>
            )}
          </div>

          <div className="card-surface p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-strong">
              <ShieldCheck size={16} className="text-gold" /> Account
            </h3>
            <dl className="mt-3 grid gap-3">
              <KeyValue label="Verification" value={<VerificationPill status={account?.verificationStatus} />} />
              <KeyValue label="Joined" value={formatDate(account?.createdAt)} />
              <KeyValue label="Total earned" value={formatCurrency(wallet?.totalEarned || 0)} />
              <KeyValue label="Wallet balance" value={formatCurrency(wallet?.balance || 0)} />
            </dl>
            <Link href="/driver/wallet" className="btn-dark btn-sm mt-4 w-full">
              <Wallet size={13} /> Wallet ledger
            </Link>
          </div>

          <div className="rounded-xl border border-line bg-ink-2 p-4 text-[11px] leading-relaxed text-muted">
            <p className="font-semibold text-strong">Profile tips</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Use a clear, recent profile photo so passengers recognise you.</li>
              <li>Keep your phone number current — passengers may call about pickup.</li>
              <li>Changing your plate number requires the matching registration document.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
