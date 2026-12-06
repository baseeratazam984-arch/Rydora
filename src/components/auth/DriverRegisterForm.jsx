"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Car, FileCheck2, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useResource } from "@/hooks/useResource";
import { useToast } from "@/components/ui/toast";
import { Checkbox, FormError, Input, Select } from "@/components/ui/form";
import FileUpload from "@/components/ui/file-upload";
import { DOCUMENT_TYPES } from "@/lib/constants";

const EMPTY_DOCS = Object.fromEntries(DOCUMENT_TYPES.map((doc) => [doc.id, null]));

export default function DriverRegisterForm() {
  const router = useRouter();
  const toast = useToast();
  const { data: settingsData } = useResource("/api/settings/public", { silent: true });
  const categories = settingsData?.settings?.vehicleCategories || [];
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    vehicle: {
      category: "economy",
      make: "",
      model: "",
      year: String(new Date().getFullYear() - 3),
      color: "",
      plateNumber: "",
      seats: "4",
    },
  });
  const [docs, setDocs] = useState(EMPTY_DOCS);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function updateVehicle(key, value) {
    setForm((current) => ({ ...current, vehicle: { ...current.vehicle, [key]: value } }));
  }

  const uploadedDocs = Object.entries(docs)
    .filter(([, value]) => value?.url)
    .map(([type, value]) => ({
      type,
      label: DOCUMENT_TYPES.find((doc) => doc.id === type)?.label || type,
      url: value.url,
      publicId: value.publicId || "",
    }));

  const missingRequired = DOCUMENT_TYPES.filter(
    (doc) => doc.required && !docs[doc.id]?.url,
  );

  async function submit(event) {
    event.preventDefault();
    setError("");
    setErrors({});
    if (form.password !== form.confirm) {
      setErrors({ confirm: "Passwords do not match." });
      return;
    }
    if (!agree) {
      setError("Please accept the driver terms to continue.");
      return;
    }
    setLoading(true);
    try {
      await api("/api/auth/register/driver", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          vehicle: {
            ...form.vehicle,
            year: Number(form.vehicle.year),
            seats: Number(form.vehicle.seats),
          },
          documents: uploadedDocs,
        },
      });
      toast.success(
        "Application submitted. Our team will review your documents.",
        "Welcome to RYDORA",
      );
      router.replace("/driver/verification");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      if (err.details) setErrors(err.details);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <FormError message={error} />

      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><UserPlus size={16} /></span>
          <div>
            <h3 className="font-display text-sm font-semibold text-strong">Driver account</h3>
            <p className="text-[11px] text-muted">Your personal and sign-in details.</p>
          </div>
        </div>
        <Input
          label="Full name"
          required
          autoComplete="name"
          placeholder="e.g. Ahmed Khan"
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
            placeholder="driver@example.com"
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters with a number"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            error={errors.password}
          />
          <Input
            label="Confirm password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={form.confirm}
            onChange={(event) => update("confirm", event.target.value)}
            error={errors.confirm}
          />
        </div>
      </section>

      <div className="divider" />

      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><Car size={16} /></span>
          <div>
            <h3 className="font-display text-sm font-semibold text-strong">Vehicle details</h3>
            <p className="text-[11px] text-muted">Requests are matched to your vehicle category.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Vehicle category"
            value={form.vehicle.category}
            onChange={(event) => updateVehicle("category", event.target.value)}
            error={errors["vehicle.category"]}
          >
            {(categories.length ? categories : [{ id: "economy", name: "Economy" }]).map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </Select>
          <Input
            label="Registration number"
            required
            placeholder="e.g. ABC-1234"
            value={form.vehicle.plateNumber}
            onChange={(event) => updateVehicle("plateNumber", event.target.value)}
            error={errors["vehicle.plateNumber"]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Make"
            required
            placeholder="Toyota"
            value={form.vehicle.make}
            onChange={(event) => updateVehicle("make", event.target.value)}
            error={errors["vehicle.make"]}
          />
          <Input
            label="Model"
            required
            placeholder="Corolla"
            value={form.vehicle.model}
            onChange={(event) => updateVehicle("model", event.target.value)}
            error={errors["vehicle.model"]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Year"
            type="number"
            required
            min={1980}
            max={2100}
            value={form.vehicle.year}
            onChange={(event) => updateVehicle("year", event.target.value)}
            error={errors["vehicle.year"]}
          />
          <Input
            label="Colour"
            required
            placeholder="White"
            value={form.vehicle.color}
            onChange={(event) => updateVehicle("color", event.target.value)}
            error={errors["vehicle.color"]}
          />
          <Input
            label="Seats"
            type="number"
            required
            min={1}
            max={20}
            value={form.vehicle.seats}
            onChange={(event) => updateVehicle("seats", event.target.value)}
            error={errors["vehicle.seats"]}
          />
        </div>
      </section>

      <div className="divider" />

      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><FileCheck2 size={16} /></span>
          <div>
            <h3 className="font-display text-sm font-semibold text-strong">Verification documents</h3>
            <p className="text-[11px] text-muted">JPG, PNG or PDF up to 5 MB each. Uploads are private.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {DOCUMENT_TYPES.map((doc) => (
            <FileUpload
              key={doc.id}
              label={`${doc.label}${doc.required ? " *" : " (optional)"}`}
              type="document"
              accept="image/*,application/pdf"
              maxSizeMb={5}
              value={docs[doc.id]?.url || ""}
              onChange={(file) => setDocs((current) => ({ ...current, [doc.id]: file }))}
              hint="JPG, PNG or PDF · max 5 MB"
            />
          ))}
        </div>
        {missingRequired.length ? (
          <p className="rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-2.5 text-xs text-gold-dark">
            Missing required documents: {missingRequired.map((doc) => doc.label).join(", ")}. You can also add them
            later from your verification page, but approval requires them.
          </p>
        ) : null}
      </section>

      <Checkbox
        label={
          <>
            I confirm the information and documents are accurate, and I accept the{" "}
            <Link href="/about#terms" className="text-gold-dark hover:text-deep">driver terms</Link> and the flat
            platform commission shown in the driver wallet.
          </>
        }
        checked={agree}
        onChange={(event) => setAgree(event.target.checked)}
      />

      <button type="submit" className="btn-gold w-full" disabled={loading}>
        {loading ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
        Submit driver application
      </button>
      <p className="text-center text-[11px] leading-relaxed text-muted">
        Applications are reviewed manually. You cannot go online until an administrator approves your documents.
      </p>
    </form>
  );
}
