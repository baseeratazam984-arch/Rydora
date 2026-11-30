import { DEFAULT_PRICING, DEFAULT_VEHICLE_CATEGORIES } from "./constants.js";

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function roundToNearest(value, step = 10) {
  const size = Number(step) || 1;
  return Math.ceil(Number(value) / size) * size;
}

export function getCategory(settings, vehicleType) {
  const categories = settings?.vehicleCategories?.length
    ? settings.vehicleCategories
    : DEFAULT_VEHICLE_CATEGORIES;
  return (
    categories.find((category) => category.id === vehicleType) ||
    categories.find((category) => category.id === "economy") ||
    categories[0]
  );
}

export function calculateSuggestedFare({ distanceKm = 0, durationMin = 0, vehicleType = "economy", settings }) {
  const pricing = { ...DEFAULT_PRICING, ...(settings?.pricing || {}) };
  const category = getCategory(settings, vehicleType);
  const multiplier = Number(category?.multiplier) || 1;

  const base = Number(pricing.baseFare) * multiplier;
  const distance = Number(pricing.perKm) * Math.max(0, Number(distanceKm)) * multiplier;
  const time = Number(pricing.perMinute) * Math.max(0, Number(durationMin)) * multiplier;
  const minimum = Number(pricing.minimumFare) * multiplier;

  const raw = base + distance + time;
  const suggested = roundToNearest(Math.max(minimum, raw), pricing.rounding || 10);

  return {
    suggestedFare: suggested,
    minimumFare: Math.ceil(minimum),
    breakdown: {
      base: roundMoney(base),
      distance: roundMoney(distance),
      time: roundMoney(time),
      multiplier,
      category: category?.name || "Economy",
    },
    range: {
      low: Math.max(Math.ceil(minimum), Math.round(suggested * 0.85)),
      high: Math.round(suggested * 1.2),
    },
  };
}

export function calculateCommission(fare, percent) {
  const rate = Number(percent);
  const safeRate = Number.isFinite(rate) ? Math.min(100, Math.max(0, rate)) : 10;
  const commissionAmount = roundMoney((Number(fare) || 0) * (safeRate / 100));
  const driverEarning = roundMoney((Number(fare) || 0) - commissionAmount);
  return { rate: safeRate, commissionAmount, driverEarning };
}

export function validateOffer(amount, suggestedFare, settings) {
  const value = Number(amount);
  const minimum = Number(settings?.pricing?.minimumFare) || DEFAULT_PRICING.minimumFare;
  const maxMultiplier = Number(settings?.rules?.maxCounterOfferMultiplier) || 2.5;
  if (!Number.isFinite(value)) return "Enter a valid fare amount.";
  if (value < minimum) return `Offer must be at least Rs ${minimum}.`;
  if (value > Math.max(suggestedFare * maxMultiplier, minimum)) {
    return `Offer cannot exceed Rs ${Math.round(suggestedFare * maxMultiplier)} for this trip.`;
  }
  return null;
}
