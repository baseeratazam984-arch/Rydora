import { connectDB } from "./db.js";
import PlatformSettings from "./models/PlatformSettings.js";
import { DEFAULT_SETTINGS } from "./constants.js";

const cacheKey = "__rydoraSettingsCache";
if (!globalThis[cacheKey]) globalThis[cacheKey] = { data: null, at: 0 };

function deepMerge(defaults, value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return defaults;
  if (typeof defaults !== "object" || Array.isArray(defaults)) return value;
  const result = { ...defaults };
  for (const key of Object.keys(value)) {
    result[key] = deepMerge(defaults[key], value[key]);
  }
  return result;
}

export function normalizeSettings(doc) {
  if (!doc) return structuredClone(DEFAULT_SETTINGS);
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const merged = deepMerge(structuredClone(DEFAULT_SETTINGS), plain);
  delete merged.__v;
  delete merged.key;
  return merged;
}

export async function getSettings({ fresh = false } = {}) {
  const cache = globalThis[cacheKey];
  if (!fresh && cache.data && Date.now() - cache.at < 20000) {
    return cache.data;
  }
  await connectDB();
  let doc = await PlatformSettings.findOne({ key: "platform" });
  if (!doc) {
    try {
      doc = await PlatformSettings.create({ key: "platform", ...DEFAULT_SETTINGS });
    } catch (error) {
      if (error?.code === 11000) {
        doc = await PlatformSettings.findOne({ key: "platform" });
      } else {
        throw error;
      }
    }
  }
  const normalized = normalizeSettings(doc);
  cache.data = normalized;
  cache.at = Date.now();
  return normalized;
}

export function clearSettingsCache() {
  globalThis[cacheKey] = { data: null, at: 0 };
}

export async function getPublicSettings() {
  const settings = await getSettings();
  return {
    currency: settings.currency,
    pricing: settings.pricing,
    commissionPercent: settings.commissionPercent,
    vehicleCategories: settings.vehicleCategories,
    rules: {
      searchRadiusKm: settings.rules.searchRadiusKm,
      requestTtlMinutes: settings.rules.requestTtlMinutes,
      maxCounterOfferMultiplier: settings.rules.maxCounterOfferMultiplier,
      maxPendingCommission: settings.rules.maxPendingCommission,
    },
    support: settings.support,
    app: settings.app,
  };
}

export async function getDriverSettings() {
  const settings = await getSettings();
  return {
    ...(await getPublicSettings()),
    paymentInstructions: settings.paymentInstructions,
  };
}
