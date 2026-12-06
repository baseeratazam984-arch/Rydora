"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { uploadFile } from "@/lib/client";
import { useToast } from "./toast";

export default function FileUpload({
  label,
  hint,
  type = "avatar",
  value,
  onChange,
  accept = "image/*",
  maxSizeMb = 8,
  className = "",
  preview = true,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  const isImage = accept.includes("image") && value && !value.toLowerCase().endsWith(".pdf");

  async function handleFile(file) {
    if (!file) return;
    setError("");
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`File must be smaller than ${maxSizeMb} MB.`);
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const uploaded = await uploadFile(file, { type, onProgress: setProgress });
      onChange?.(uploaded);
      toast.success("File uploaded.", "Upload complete");
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <div className={className}>
      {label ? <p className="label-base">{label}</p> : null}
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-ink-2 p-3">
          {preview && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Uploaded preview" className="h-14 w-14 rounded-lg border border-line object-cover" />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-lg border border-line bg-card text-gold">
              <FileText size={22} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 size={13} /> Uploaded
            </p>
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 block truncate text-xs text-muted underline-offset-2 hover:text-gold hover:underline"
            >
              View file
            </a>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-muted transition hover:bg-error/10 hover:text-error"
            onClick={() => onChange?.(null)}
            aria-label="Remove file"
            disabled={disabled || busy}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-ink-2 px-4 py-6 text-center transition hover:border-gold/50 hover:bg-card disabled:opacity-60 ${error ? "border-error/60" : ""}`}
        >
          {busy ? (
            <>
              <Loader2 size={22} className="animate-spin text-gold" />
              <span className="text-xs font-semibold text-gold">Uploading… {progress}%</span>
              <span className="h-1 w-32 overflow-hidden rounded-full bg-line">
                <span className="block h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
              </span>
            </>
          ) : (
            <>
              <Upload size={22} className="text-gold" />
              <span className="text-sm font-semibold text-strong">Click to upload</span>
              <span className="text-xs text-muted">{hint || `PNG, JPG or PDF up to ${maxSizeMb} MB`}</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          handleFile(file);
        }}
      />
      {error ? <p className="mt-1.5 text-xs font-medium text-error">{error}</p> : null}
    </div>
  );
}
