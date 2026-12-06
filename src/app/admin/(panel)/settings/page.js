"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Car,
  CreditCard,
  Gauge,
  Loader2,
  Percent,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PageHeader, SectionTitle, Alert, SkeletonCard } from "@/components/ui/data-display";
import { Input, Textarea, Checkbox, FormError } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency } from "@/lib/format";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function Card({ icon: Icon, title, description, children, action }) {
  return (
    <section className="card-surface p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/20 bg-gold/10 text-gold">
            <Icon size={18} />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-strong">{title}</h2>
            {description ? <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted">{description}</p> : null}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function AdminSettingsPage() {
  const toast = useToast();
  const { data, loading, error, refresh } = useResource("/api/admin/settings");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (data?.settings) setForm(clone(data.settings));
  }, [data]);

  const pricingPreview = useMemo(() => {
    if (!form) return null;
    const distanceKm = 8;
    const durationMin = 22;
    const base = Number(form.pricing?.baseFare) || 0;
    const perKm = Number(form.pricing?.perKm) || 0;
    const perMinute = Number(form.pricing?.perMinute) || 0;
    const minimum = Number(form.pricing?.minimumFare) || 0;
    const raw = base + perKm * distanceKm + perMinute * durationMin;
    return Math.max(minimum, raw);
  }, [form]);

  function update(section, key, value) {
    setForm((current) => ({
      ...current,
      [section]: { ...(current?.[section] || {}), [key]: value },
    }));
  }

  function updateTop(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateAccount(index, key, value) {
    setForm((current) => {
      const accounts = [...(current.paymentInstructions?.accounts || [])];
      accounts[index] = { ...accounts[index], [key]: value };
      return {
        ...current,
        paymentInstructions: { ...current.paymentInstructions, accounts },
      };
    });
  }

  function addAccount() {
    setForm((current) => ({
      ...current,
      paymentInstructions: {
        ...current.paymentInstructions,
        accounts: [
          ...(current.paymentInstructions?.accounts || []),
          { method: "", accountTitle: "", accountNumber: "", bankName: "", note: "" },
        ],
      },
    }));
  }

  function removeAccount(index) {
    setForm((current) => ({
      ...current,
      paymentInstructions: {
        ...current.paymentInstructions,
        accounts: (current.paymentInstructions?.accounts || []).filter((_, i) => i !== index),
      },
    }));
  }

  function updateCategory(index, key, value) {
    setForm((current) => {
      const vehicleCategories = [...(current.vehicleCategories || [])];
      vehicleCategories[index] = { ...vehicleCategories[index], [key]: value };
      return { ...current, vehicleCategories };
    });
  }

  function addCategory() {
    setForm((current) => ({
      ...current,
      vehicleCategories: [
        ...(current.vehicleCategories || []),
        {
          id: "",
          name: "",
          description: "",
          multiplier: 1,
          seats: 4,
          icon: "car",
        },
      ],
    }));
  }

  function removeCategory(index) {
    setForm((current) => ({
      ...current,
      vehicleCategories: (current.vehicleCategories || []).filter((_, i) => i !== index),
    }));
  }

  async function save(event) {
    event.preventDefault();
    if (!form) return;
    setSaveError("");

    const accounts = (form.paymentInstructions?.accounts || []).filter(
      (account) => account.method || account.accountTitle || account.accountNumber,
    );
    const incompleteAccount = accounts.find(
      (account) => !account.method?.trim() || !account.accountTitle?.trim() || !account.accountNumber?.trim(),
    );
    if (incompleteAccount) {
      setSaveError("Every payment account needs a method, account title and account number.");
      return;
    }

    const categories = (form.vehicleCategories || []).map((category) => ({
      id: String(category.id || "").trim().toLowerCase(),
      name: String(category.name || "").trim(),
      description: String(category.description || "").trim(),
      multiplier: Number(category.multiplier) || 1,
      seats: Number(category.seats) || 4,
      icon: String(category.icon || "car").trim() || "car",
    }));
    if (!categories.length || categories.some((category) => !category.id || !category.name)) {
      setSaveError("Add at least one vehicle category, and give every category an ID and name.");
      return;
    }
    if (new Set(categories.map((category) => category.id)).size !== categories.length) {
      setSaveError("Vehicle category IDs must be unique.");
      return;
    }

    const payload = {
      currency: String(form.currency || "Rs").trim() || "Rs",
      pricing: {
        baseFare: Number(form.pricing?.baseFare) || 0,
        perKm: Number(form.pricing?.perKm) || 0,
        perMinute: Number(form.pricing?.perMinute) || 0,
        minimumFare: Number(form.pricing?.minimumFare) || 0,
        rounding: Math.max(1, Number(form.pricing?.rounding) || 10),
      },
      commissionPercent: Number(form.commissionPercent) || 0,
      rules: {
        searchRadiusKm: Number(form.rules?.searchRadiusKm) || 12,
        requestTtlMinutes: Number(form.rules?.requestTtlMinutes) || 20,
        maxCounterOfferMultiplier: Number(form.rules?.maxCounterOfferMultiplier) || 2.5,
        minimumWalletBalance: Number(form.rules?.minimumWalletBalance) || 0,
        maxPendingCommission: Number(form.rules?.maxPendingCommission) || 0,
        requireDocumentsApproval: Boolean(form.rules?.requireDocumentsApproval),
        allowPassengerCancelAfterAccept: Boolean(form.rules?.allowPassengerCancelAfterAccept),
      },
      support: {
        phone: String(form.support?.phone || "").trim(),
        email: String(form.support?.email || "").trim(),
        whatsapp: String(form.support?.whatsapp || "").trim(),
        address: String(form.support?.address || "").trim(),
        hours: String(form.support?.hours || "").trim(),
      },
      app: {
        name: String(form.app?.name || "RYDORA").trim() || "RYDORA",
        tagline: String(form.app?.tagline || "").trim(),
        description: String(form.app?.description || "").trim(),
      },
      maintenance: {
        enabled: Boolean(form.maintenance?.enabled),
        message: String(form.maintenance?.message || "").trim(),
      },
      paymentInstructions: {
        title: String(form.paymentInstructions?.title || "Wallet top-up instructions").trim(),
        note: String(form.paymentInstructions?.note || "").trim(),
        accounts: accounts.map((account) => ({
          method: account.method.trim(),
          accountTitle: account.accountTitle.trim(),
          accountNumber: account.accountNumber.trim(),
          bankName: String(account.bankName || "").trim(),
          note: String(account.note || "").trim(),
        })),
      },
      vehicleCategories: categories,
    };

    setSaving(true);
    try {
      const result = await api("/api/admin/settings", { method: "PUT", body: payload });
      if (result?.settings) setForm(clone(result.settings));
      toast.success(
        "Pricing, commission, rules and payment instructions are live across the platform.",
        "Settings saved",
      );
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <div>
        <PageHeader eyebrow="Platform" title="Settings" />
        {error ? (
          <Alert tone="error" className="mb-5">
            {error}{" "}
            <button type="button" onClick={() => refresh()} className="font-semibold underline">
              Retry
            </button>
          </Alert>
        ) : null}
        <div className="grid gap-5 xl:grid-cols-2">
          <SkeletonCard rows={7} />
          <SkeletonCard rows={7} />
        </div>
      </div>
    );
  }

  const currency = form.currency || "Rs";

  return (
    <form onSubmit={save} className="pb-24">
      <PageHeader
        eyebrow="Platform"
        title="Platform settings"
        description="Pricing, commission, ride rules, wallet instructions, support details and maintenance mode — changes apply instantly."
        actions={
          <>
            <button type="button" className="btn-dark btn-sm" onClick={() => refresh()} disabled={saving}>
              Discard changes
            </button>
            <button type="submit" className="btn-gold btn-sm" disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Save settings
            </button>
          </>
        }
      />

      {saveError ? <FormError message={saveError} /> : null}

      <div className="mt-4 grid gap-5 xl:grid-cols-2">
        <Card
          icon={Gauge}
          title="Pricing engine"
          description="Fare = base + per km + per minute, rounded and clamped to the minimum fare."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Currency symbol"
              value={form.currency || ""}
              onChange={(event) => updateTop("currency", event.target.value)}
              maxLength={8}
              required
            />
            <Input
              label="Base fare"
              type="number"
              min="0"
              step="1"
              value={form.pricing?.baseFare ?? ""}
              onChange={(event) => update("pricing", "baseFare", event.target.value)}
              required
            />
            <Input
              label="Per kilometre"
              type="number"
              min="0"
              step="1"
              value={form.pricing?.perKm ?? ""}
              onChange={(event) => update("pricing", "perKm", event.target.value)}
              required
            />
            <Input
              label="Per minute"
              type="number"
              min="0"
              step="0.5"
              value={form.pricing?.perMinute ?? ""}
              onChange={(event) => update("pricing", "perMinute", event.target.value)}
              required
            />
            <Input
              label="Minimum fare"
              type="number"
              min="0"
              step="1"
              value={form.pricing?.minimumFare ?? ""}
              onChange={(event) => update("pricing", "minimumFare", event.target.value)}
              required
            />
            <Input
              label="Rounding step"
              type="number"
              min="1"
              step="1"
              value={form.pricing?.rounding ?? ""}
              onChange={(event) => update("pricing", "rounding", event.target.value)}
              hint="Fares are rounded to the nearest multiple of this value."
              required
            />
          </div>
          <div className="mt-4 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3 text-xs text-gold-dark/90">
            Sample 8 km · 22 min trip:{" "}
            <strong className="font-semibold">
              {pricingPreview !== null ? formatCurrency(pricingPreview, currency) : "—"}
            </strong>{" "}
            before vehicle multiplier and passenger offer.
          </div>
        </Card>

        <Card
          icon={Percent}
          title="Commission"
          description="Platform commission is deducted from the driver wallet after every completed ride."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Commission percent"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={form.commissionPercent ?? ""}
              onChange={(event) => updateTop("commissionPercent", event.target.value)}
              hint={`Drivers keep ${100 - (Number(form.commissionPercent) || 0)}% of the agreed fare.`}
              required
            />
            <Input
              label="Max pending commission debt"
              type="number"
              min="0"
              step="10"
              value={form.rules?.maxPendingCommission ?? ""}
              onChange={(event) => update("rules", "maxPendingCommission", event.target.value)}
              hint="Drivers above this debt are blocked from receiving rides."
              required
            />
          </div>
          <div className="mt-4 rounded-xl border border-line bg-ink-2 px-3.5 py-3 text-xs leading-relaxed text-muted">
            A {Number(form.commissionPercent) || 0}% commission on a{" "}
            {formatCurrency(1000, currency)} ride is{" "}
            <strong className="text-gold">
              {formatCurrency(((Number(form.commissionPercent) || 0) / 100) * 1000, currency)}
            </strong>
            . If the wallet balance is too low, the shortfall is recorded as pending debt.
          </div>
        </Card>

        <Card
          icon={ShieldCheck}
          title="Ride rules"
          description="Matching radius, request expiry, counteroffer limits and wallet eligibility rules."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Search radius (km)"
              type="number"
              min="1"
              max="100"
              step="1"
              value={form.rules?.searchRadiusKm ?? ""}
              onChange={(event) => update("rules", "searchRadiusKm", event.target.value)}
              required
            />
            <Input
              label="Request expiry (minutes)"
              type="number"
              min="2"
              max="180"
              step="1"
              value={form.rules?.requestTtlMinutes ?? ""}
              onChange={(event) => update("rules", "requestTtlMinutes", event.target.value)}
              required
            />
            <Input
              label="Max counteroffer multiplier"
              type="number"
              min="1"
              max="10"
              step="0.1"
              value={form.rules?.maxCounterOfferMultiplier ?? ""}
              onChange={(event) => update("rules", "maxCounterOfferMultiplier", event.target.value)}
              hint="Counteroffers cannot exceed suggested fare × this value."
              required
            />
            <Input
              label="Minimum wallet balance"
              type="number"
              min="0"
              step="10"
              value={form.rules?.minimumWalletBalance ?? ""}
              onChange={(event) => update("rules", "minimumWalletBalance", event.target.value)}
              hint="Drivers below this balance cannot go online."
              required
            />
          </div>
          <div className="mt-4 space-y-3">
            <Checkbox
              label="Require admin document approval before drivers can go online"
              checked={Boolean(form.rules?.requireDocumentsApproval)}
              onChange={(event) => update("rules", "requireDocumentsApproval", event.target.checked)}
            />
            <Checkbox
              label="Allow passengers to cancel after a driver has accepted"
              checked={Boolean(form.rules?.allowPassengerCancelAfterAccept)}
              onChange={(event) => update("rules", "allowPassengerCancelAfterAccept", event.target.checked)}
            />
          </div>
        </Card>

        <Card
          icon={Car}
          title="Vehicle categories"
          description="Categories passengers can choose from. The multiplier scales the suggested fare."
          action={
            <button type="button" className="btn-dark btn-sm" onClick={addCategory}>
              <Plus size={13} /> Add category
            </button>
          }
        >
          <div className="space-y-3">
            {(form.vehicleCategories || []).map((category, index) => (
              <div key={index} className="rounded-xl border border-line bg-ink-2 p-3.5">
                <div className="grid gap-3 sm:grid-cols-[1fr_1.3fr_0.7fr_0.6fr]">
                  <Input
                    label="ID"
                    value={category.id || ""}
                    onChange={(event) => updateCategory(index, "id", event.target.value)}
                    placeholder="economy"
                    required
                  />
                  <Input
                    label="Name"
                    value={category.name || ""}
                    onChange={(event) => updateCategory(index, "name", event.target.value)}
                    placeholder="Economy"
                    required
                  />
                  <Input
                    label="Multiplier"
                    type="number"
                    min="0.1"
                    max="10"
                    step="0.05"
                    value={category.multiplier ?? ""}
                    onChange={(event) => updateCategory(index, "multiplier", event.target.value)}
                    required
                  />
                  <Input
                    label="Seats"
                    type="number"
                    min="1"
                    max="20"
                    step="1"
                    value={category.seats ?? ""}
                    onChange={(event) => updateCategory(index, "seats", event.target.value)}
                    required
                  />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <Input
                    label="Description"
                    value={category.description || ""}
                    onChange={(event) => updateCategory(index, "description", event.target.value)}
                    maxLength={160}
                    containerClass="flex-1"
                  />
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => removeCategory(index)}
                    disabled={(form.vehicleCategories || []).length <= 1}
                    aria-label={`Remove ${category.name || "category"}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          icon={CreditCard}
          title="Wallet payment instructions"
          description="Shown to drivers on the top-up page. Drivers transfer manually and submit a reference for approval."
          action={
            <button type="button" className="btn-dark btn-sm" onClick={addAccount}>
              <Plus size={13} /> Add account
            </button>
          }
        >
          <div className="grid gap-4">
            <Input
              label="Instructions title"
              value={form.paymentInstructions?.title || ""}
              onChange={(event) => update("paymentInstructions", "title", event.target.value)}
              maxLength={120}
            />
            <Textarea
              label="Instructions note"
              rows={3}
              value={form.paymentInstructions?.note || ""}
              onChange={(event) => update("paymentInstructions", "note", event.target.value)}
              maxLength={1000}
              hint="Explain that the wallet is credited only after an admin verifies the transfer."
            />
          </div>

          <div className="mt-4 space-y-3">
            {(form.paymentInstructions?.accounts || []).length ? (
              (form.paymentInstructions.accounts || []).map((account, index) => (
                <div key={index} className="rounded-xl border border-line bg-ink-2 p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Method"
                      value={account.method || ""}
                      onChange={(event) => updateAccount(index, "method", event.target.value)}
                      placeholder="Bank transfer / JazzCash / EasyPaisa"
                      required
                    />
                    <Input
                      label="Account title"
                      value={account.accountTitle || ""}
                      onChange={(event) => updateAccount(index, "accountTitle", event.target.value)}
                      placeholder="RYDORA Mobility"
                      required
                    />
                    <Input
                      label="Account number / IBAN"
                      value={account.accountNumber || ""}
                      onChange={(event) => updateAccount(index, "accountNumber", event.target.value)}
                      placeholder="PK00 RYDR 0000 0000 0000 0000"
                      required
                    />
                    <Input
                      label="Bank name"
                      value={account.bankName || ""}
                      onChange={(event) => updateAccount(index, "bankName", event.target.value)}
                      placeholder="Meezan Bank"
                    />
                  </div>
                  <div className="mt-3 flex items-end gap-2">
                    <Input
                      label="Note"
                      value={account.note || ""}
                      onChange={(event) => updateAccount(index, "note", event.target.value)}
                      placeholder="Include the request number in the transfer description."
                      containerClass="flex-1"
                      maxLength={240}
                    />
                    <button
                      type="button"
                      className="btn-danger btn-sm"
                      onClick={() => removeAccount(index)}
                      aria-label="Remove payment account"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line bg-ink-2 px-4 py-6 text-center text-xs text-muted">
                No payment accounts configured. Drivers will not be able to top up until you add one.
              </p>
            )}
          </div>
        </Card>

        <Card icon={Building2} title="Support details" description="Contact information shown across the public site and panels.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Support phone"
              value={form.support?.phone || ""}
              onChange={(event) => update("support", "phone", event.target.value)}
              maxLength={40}
            />
            <Input
              label="Support email"
              type="email"
              value={form.support?.email || ""}
              onChange={(event) => update("support", "email", event.target.value)}
              maxLength={120}
            />
            <Input
              label="WhatsApp"
              value={form.support?.whatsapp || ""}
              onChange={(event) => update("support", "whatsapp", event.target.value)}
              maxLength={40}
            />
            <Input
              label="Support hours"
              value={form.support?.hours || ""}
              onChange={(event) => update("support", "hours", event.target.value)}
              maxLength={120}
            />
            <Input
              label="Office address"
              value={form.support?.address || ""}
              onChange={(event) => update("support", "address", event.target.value)}
              maxLength={240}
              containerClass="sm:col-span-2"
            />
          </div>
        </Card>

        <Card icon={Settings} title="App identity" description="Name and copy used in metadata, the PWA manifest and the public site.">
          <div className="grid gap-4">
            <Input
              label="App name"
              value={form.app?.name || ""}
              onChange={(event) => update("app", "name", event.target.value)}
              maxLength={40}
            />
            <Input
              label="Tagline"
              value={form.app?.tagline || ""}
              onChange={(event) => update("app", "tagline", event.target.value)}
              maxLength={160}
            />
            <Textarea
              label="Description"
              rows={3}
              value={form.app?.description || ""}
              onChange={(event) => update("app", "description", event.target.value)}
              maxLength={600}
            />
          </div>
        </Card>

        <Card
          icon={Wrench}
          title="Maintenance mode"
          description="Temporarily pause new bookings while keeping existing rides accessible."
        >
          <div className="space-y-4">
            <Checkbox
              label="Enable maintenance mode on the booking flow"
              checked={Boolean(form.maintenance?.enabled)}
              onChange={(event) => update("maintenance", "enabled", event.target.checked)}
            />
            <Textarea
              label="Maintenance message"
              rows={3}
              value={form.maintenance?.message || ""}
              onChange={(event) => update("maintenance", "message", event.target.value)}
              placeholder="We are upgrading the booking engine and will be back shortly."
              maxLength={300}
            />
            {form.maintenance?.enabled ? (
              <Alert tone="gold">
                Maintenance mode is currently enabled. Passengers will see your message instead of the booking form.
              </Alert>
            ) : null}
          </div>
        </Card>
      </div>

      <div className="sticky bottom-4 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-[0_20px_60px_-20px_rgba(22,78,99,0.16)] backdrop-blur">
        <p className="text-xs text-muted">
          Changes apply immediately to new bookings, driver eligibility and top-up instructions.
        </p>
        <button type="submit" className="btn-gold btn-sm" disabled={saving}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
