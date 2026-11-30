"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useGeolocation({ immediate = false } = {}) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const watchId = useRef(null);

  const request = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        const message = "Location is not supported by this browser.";
        setError(message);
        reject(new Error(message));
        return;
      }
      setLoading(true);
      setError("");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const next = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setCoords(next);
          setLoading(false);
          resolve(next);
        },
        (geoError) => {
          const message =
            geoError.code === 1
              ? "Location permission was denied. Enable it in your browser settings or pick a spot on the map."
              : geoError.code === 3
                ? "Location request timed out. Try again or pick a spot on the map."
                : "We could not read your location. Pick a spot on the map instead.";
          setError(message);
          setLoading(false);
          reject(new Error(message));
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
      );
    });
  }, []);

  const watch = useCallback(
    (onChange) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) return;
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          const next = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setCoords(next);
          onChange?.(next);
        },
        () => null,
        { enableHighAccuracy: true, maximumAge: 8000 },
      );
    },
    [],
  );

  const stop = useCallback(() => {
    if (watchId.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
  }, []);

  useEffect(() => {
    if (immediate) request().catch(() => null);
    return () => stop();
  }, [immediate, request, stop]);

  return { coords, error, loading, request, watch, stop };
}
