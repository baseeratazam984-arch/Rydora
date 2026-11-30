"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

export function useResource(path, { enabled = true, deps = [], initial = null, silent = false } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(Boolean(enabled) && !silent);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const key = JSON.stringify(deps);

  const load = useCallback(
    async (options = {}) => {
      if (!path || !enabled) return null;
      if (!options.silent) setLoading(true);
      setError("");
      try {
        const result = await api(path);
        if (mounted.current) setData(result);
        return result;
      } catch (err) {
        if (mounted.current) setError(err.message);
        return null;
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [path, enabled, key], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    mounted.current = true;
    if (enabled) load({ silent });
    else setLoading(false);
    return () => {
      mounted.current = false;
    };
  }, [load, enabled, silent]);

  return { data, loading, error, refresh: load, setData };
}

export function useInterval(callback, delay) {
  const saved = useRef(callback);
  useEffect(() => {
    saved.current = callback;
  }, [callback]);
  useEffect(() => {
    if (!delay) return undefined;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
