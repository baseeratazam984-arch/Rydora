"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";

const ToastContext = createContext(null);
let counter = 0;

const TONES = {
  success: {
    icon: CheckCircle2,
    ring: "border-success/40",
    iconClass: "text-success",
  },
  error: {
    icon: XCircle,
    ring: "border-error/40",
    iconClass: "text-error",
  },
  warning: {
    icon: TriangleAlert,
    ring: "border-gold/50",
    iconClass: "text-gold",
  },
  info: {
    icon: Info,
    ring: "border-line",
    iconClass: "text-gold",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title) => {
      const id = ++counter;
      setToasts((current) => [...current.slice(-3), { id, type, message, title }]);
      if (typeof window !== "undefined") {
        window.setTimeout(() => dismiss(id), 5200);
      }
      return id;
    },
    [dismiss],
  );

  const toast = useMemo(
    () => ({
      success: (message, title) => push("success", message, title),
      error: (message, title) => push("error", message, title),
      warning: (message, title) => push("warning", message, title),
      info: (message, title) => push("info", message, title),
      dismiss,
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {mounted
        ? createPortal(
            <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[1200] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end">
              {toasts.map((item) => {
                const tone = TONES[item.type] || TONES.info;
                const Icon = tone.icon;
                return (
                  <div
                    key={item.id}
                    role="status"
                    className={`animate-slide-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border ${tone.ring} bg-card/95 px-4 py-3.5 shadow-[0_24px_60px_-20px_rgba(22,78,99,0.16)] backdrop-blur`}
                  >
                    <Icon size={19} className={`mt-0.5 shrink-0 ${tone.iconClass}`} />
                    <div className="min-w-0 flex-1">
                      {item.title ? (
                        <p className="text-sm font-semibold text-strong">{item.title}</p>
                      ) : null}
                      <p className={`text-sm ${item.title ? "mt-0.5 text-muted" : "text-strong/90"}`}>
                        {item.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismiss(item.id)}
                      className="rounded-md p-1 text-muted transition hover:bg-ink-2 hover:text-strong"
                      aria-label="Dismiss notification"
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}
