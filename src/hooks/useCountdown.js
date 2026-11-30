"use client";

import { useEffect, useState } from "react";

export function useCountdown(target) {
  const [remaining, setRemaining] = useState(() => {
    if (!target) return 0;
    return Math.max(0, new Date(target).getTime() - Date.now());
  });

  useEffect(() => {
    if (!target) {
      setRemaining(0);
      return undefined;
    }
    const tick = () => setRemaining(Math.max(0, new Date(target).getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  const totalSeconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return {
    remaining,
    expired: remaining <= 0,
    label: `${minutes}:${String(seconds).padStart(2, "0")}`,
  };
}
