"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const TILES = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

function pinIcon(kind, label) {
  const safeLabel = String(label || "").replace(/[<>&"]/g, "");
  const classes = {
    pickup: "rydora-pin rydora-pin--pickup",
    destination: "rydora-pin rydora-pin--drop",
    driver: "rydora-pin rydora-pin--driver",
  };
  const glyph =
    kind === "driver"
      ? `<span>${safeLabel || "●"}</span>`
      : `<span>${safeLabel || (kind === "destination" ? "B" : "A")}</span>`;
  return L.divIcon({
    className: `rydora-marker ${kind === "driver" ? "rydora-driver-halo" : ""}`,
    html: `<div class="${classes[kind] || classes.pickup}">${glyph}</div>`,
    iconSize: kind === "driver" ? [38, 38] : [38, 38],
    iconAnchor: kind === "driver" ? [19, 19] : [19, 36],
    popupAnchor: [0, -30],
  });
}

const ICON_CACHE = new Map();

function ClickCatcher({ onMapClick }) {
  useMapEvents({
    click(event) {
      onMapClick?.({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function ViewController({ center, zoom, route, markers, fitKey }) {
  const map = useMap();

  useEffect(() => {
    if (route && route.length > 1) {
      const bounds = L.latLngBounds(route.map((point) => [point.lat, point.lng]));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
    } else if (markers && markers.length > 1) {
      const bounds = L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    } else if (center) {
      map.setView([center.lat, center.lng], zoom || 14, { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 220);
    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

function ResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const element = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export default function MapCanvas({
  center = { lat: 24.8607, lng: 67.0011 },
  zoom = 13,
  markers = [],
  route = [],
  radiusKm,
  onMapClick,
  interactive = true,
  className = "h-full w-full",
  fitKey = "",
}) {
  const getIcon = (marker) => {
    const key = `${marker.kind || "pickup"}|${marker.label || ""}`;
    if (!ICON_CACHE.has(key)) ICON_CACHE.set(key, pinIcon(marker.kind, marker.label));
    return ICON_CACHE.get(key);
  };

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      className={className}
      zoomControl={interactive}
      dragging={interactive}
      scrollWheelZoom={interactive}
      doubleClickZoom={interactive}
      attributionControl
    >
      <TileLayer url={TILES} attribution={ATTRIBUTION} subdomains="abcd" maxZoom={19} />
      <ResizeHandler />
      <ViewController center={center} zoom={zoom} route={route} markers={markers} fitKey={fitKey} />
      {onMapClick ? <ClickCatcher onMapClick={onMapClick} /> : null}
      {radiusKm && center ? (
        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: "#00BFA6", weight: 1, opacity: 0.45, fillColor: "#00BFA6", fillOpacity: 0.05 }}
        />
      ) : null}
      {route.length > 1 ? (
        <>
          <Polyline positions={route.map((point) => [point.lat, point.lng])} pathOptions={{ color: "#164e63", weight: 8, opacity: 0.25 }} />
          <Polyline positions={route.map((point) => [point.lat, point.lng])} pathOptions={{ color: "#00BFA6", weight: 4, opacity: 0.95 }} />
        </>
      ) : null}
      {markers.map((marker, index) => (
        <Marker
          key={marker.id || `${marker.kind}-${index}`}
          position={[marker.lat, marker.lng]}
          icon={getIcon(marker)}
          eventHandlers={
            marker.onClick
              ? {
                  click: () => marker.onClick(marker),
                }
              : undefined
          }
        />
      ))}
    </MapContainer>
  );
}
