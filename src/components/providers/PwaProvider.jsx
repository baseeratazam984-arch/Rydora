"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

const PwaContext = createContext(null);

export function PwaProvider({ children }) {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      const register = () => {
        navigator.serviceWorker.register("/sw.js").catch(() => null);
      };
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (standalone) setInstalled(true);

    const onPrompt = (event) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return false;
    promptEvent.prompt();
    const choice = await promptEvent.userChoice.catch(() => null);
    setPromptEvent(null);
    if (choice?.outcome === "accepted") setInstalled(true);
    return choice?.outcome === "accepted";
  }, [promptEvent]);

  const value = useMemo(
    () => ({
      canInstall: Boolean(promptEvent) && !installed && !dismissed,
      installed,
      install,
      dismiss: () => setDismissed(true),
    }),
    [promptEvent, installed, dismissed, install],
  );

  return (
    <PwaContext.Provider value={value}>
      {children}
      {value.canInstall ? (
        <div className="fixed inset-x-4 bottom-4 z-[1000] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-gold/30 bg-card/95 p-3.5 shadow-[0_24px_60px_-20px_rgba(22,78,99,0.16)] backdrop-blur sm:left-auto sm:right-6 sm:mx-0">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
            <Smartphone size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-strong">Install RYDORA</p>
            <p className="text-xs text-muted">Faster access, full-screen and offline-ready.</p>
          </div>
          <button type="button" onClick={install} className="btn-gold btn-sm shrink-0">
            <Download size={14} /> Install
          </button>
          <button
            type="button"
            onClick={value.dismiss}
            className="rounded-lg p-1.5 text-muted hover:bg-ink-2 hover:text-strong"
            aria-label="Dismiss install prompt"
          >
            <X size={15} />
          </button>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const context = useContext(PwaContext);
  if (!context) throw new Error("usePwa must be used inside PwaProvider");
  return context;
}
