"use client";

import { forwardRef, useId } from "react";

export function Field({ label, error, hint, htmlFor, required, children, className = "" }) {
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={htmlFor} className="label-base">
          {label}
          {required ? <span className="ml-1 text-gold">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-error">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { label, error, hint, className = "", containerClass = "", required, ...props },
  ref,
) {
  const id = useId();
  const inputId = props.id || id;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} required={required} className={containerClass}>
      <input
        ref={ref}
        id={inputId}
        className={`input-base ${error ? "border-error/70" : ""} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className = "", containerClass = "", required, rows = 4, ...props },
  ref,
) {
  const id = useId();
  const inputId = props.id || id;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} required={required} className={containerClass}>
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={`input-base resize-y ${error ? "border-error/70" : ""} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className = "", containerClass = "", required, children, ...props },
  ref,
) {
  const id = useId();
  const inputId = props.id || id;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} required={required} className={containerClass}>
      <select
        ref={ref}
        id={inputId}
        className={`input-base appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%23a3a3a3%22 stroke-width=%222%22><path d=%22M4 6l4 4 4-4%22/></svg>')] bg-[right_1rem_center] bg-no-repeat pr-10 ${error ? "border-error/70" : ""} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
});

export function Checkbox({ label, error, className = "", ...props }) {
  return (
    <label className={`flex cursor-pointer items-start gap-2.5 text-sm text-muted ${className}`}>
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#00BFA6]"
        {...props}
      />
      <span>
        {label}
        {error ? <span className="mt-1 block text-xs text-error">{error}</span> : null}
      </span>
    </label>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
      {message}
    </div>
  );
}
