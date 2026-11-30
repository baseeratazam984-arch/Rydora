"use client";

import MapView from "./MapView";

export default function RideMap({
  ride,
  driverLocation,
  height = 300,
  className = "",
  showRadius,
  radiusKm,
  onMapClick,
  center,
  zoom,
}) {
  const pickup = ride?.pickup;
  const destination = ride?.destination;
  const markers = [];

  if (pickup) {
    markers.push({
      id: "pickup",
      lat: pickup.lat,
      lng: pickup.lng,
      kind: "pickup",
      label: "A",
    });
  }
  if (destination) {
    markers.push({
      id: "destination",
      lat: destination.lat,
      lng: destination.lng,
      kind: "destination",
      label: "B",
    });
  }
  const driver = driverLocation || ride?.driver?.location;
  if (driver?.lat && driver?.lng) {
    markers.push({
      id: "driver",
      lat: driver.lat,
      lng: driver.lng,
      kind: "driver",
      label: ride?.driver?.vehicle?.category === "bike" ? "B" : "D",
    });
  }

  const fallbackCenter = pickup || center || { lat: 24.8607, lng: 67.0011 };

  return (
    <MapView
      className={className}
      height={height}
      center={fallbackCenter}
      zoom={zoom || 14}
      markers={markers}
      route={ride?.route || []}
      radiusKm={showRadius ? radiusKm : undefined}
      onMapClick={onMapClick}
      fitKey={`${ride?.id || ""}-${pickup?.lat || ""}-${destination?.lat || ""}-${driver?.lat || ""}`}
    />
  );
}
