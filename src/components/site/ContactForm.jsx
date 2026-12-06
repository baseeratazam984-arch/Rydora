"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/toast";
import { Input, Select, Textarea, FormError, Field } from "@/components/ui/form";

const TOPICS = [
  { value: "general", label: "General enquiry" },
  { value: "rider", label: "Passenger support" },
  { value: "driver", label: "Driver support" },
  { value: "wallet", label: "Wallet & commission" },
  { value: "safety", label: "Safety concern" },
  { value: "partnership", label: "Partnership" },
];

export default function ContactForm() {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", topic: "general", message: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setErrors({});
    try {
      const data = await api("/api/contact", { method: "POST", body: form });
      setSent(true);
      toast.success(data.message, "Message sent");
      setForm({ name: "", email: "", phone: "", topic: "general", message: "" });
    } catch (err) {
      setError(errorMessage(err));
      if (err.details) setErrors(err.details);
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="card-surface p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-success/10 text-success">
          <Send size={24} />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold text-strong">Message received</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          Thank you for reaching out. The RYDORA team usually replies within one business day.
        </p>
        <button type="button" className="btn-dark btn-sm mt-6" onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card-surface space-y-4 p-5 sm:p-6">
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          required
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
          error={errors.name}
          placeholder="Your name"
          autoComplete="name"
        />
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Phone (optional)"
          value={form.phone}
          onChange={(event) => update("phone", event.target.value)}
          error={errors.phone}
          placeholder="+92 300 1234567"
          autoComplete="tel"
        />
        <Select
          label="Topic"
          value={form.topic}
          onChange={(event) => update("topic", event.target.value)}
          error={errors.topic}
        >
          {TOPICS.map((topic) => (
            <option key={topic.value} value={topic.value}>{topic.label}</option>
          ))}
        </Select>
      </div>
      <Textarea
        label="How can we help?"
        required
        rows={5}
        value={form.message}
        onChange={(event) => update("message", event.target.value)}
        error={errors.message}
        placeholder="Share as much detail as you can — ride number, driver name or wallet request number helps us respond faster."
      />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-muted">We never share your details with third parties.</p>
        <button type="submit" className="btn-gold" disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          Send message
        </button>
      </div>
    </form>
  );
}
