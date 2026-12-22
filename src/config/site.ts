export const SITE_CONFIG = {
  /** Change this single value when your final domain/brand is locked in */
  name: "LinkVeda",
  taglineEn: "Mini-website & WhatsApp lead engine for Kerala businesses",
  taglineMl: "കേരള ബിസിനസുകൾക്കായി മിനി വെബ്സൈറ്റും വാട്സ്ആപ്പ് ലീഡ് സിസ്റ്റവും",
  domainLabel: "linkveda.in",
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supportWhatsapp: "919847000000",
  pilotDistrict: "Thrissur",
  pilotPriceInr: 1499,
  regularPriceInr: 2999,
} as const;

export const RESERVED_SLUGS = new Set([
  "login",
  "onboarding",
  "dashboard",
  "builder",
  "q",
  "api",
  "admin",
  "privacy",
  "terms",
  "en",
  "ml",
  "static",
  "assets",
  "uploads",
  "manifest",
  "favicon",
  "robots",
  "sitemap",
  "_next",
  "demo",
  "templates",
  "directory",
  "stores",
  "explore",
  "verify-email",
  "auth",
]);

export const ACCENT_PRESETS = [
  { id: "emerald", label: "Kerala Emerald", hex: "#047857", soft: "#ecfdf5", ring: "#a7f3d0" },
  { id: "teal", label: "Clinic Teal", hex: "#0f766e", soft: "#f0fdfa", ring: "#99f6e4" },
  { id: "indigo", label: "Studio Indigo", hex: "#4338ca", soft: "#eef2ff", ring: "#c7d2fe" },
  { id: "amber", label: "Onam Gold", hex: "#b45309", soft: "#fffbeb", ring: "#fde68a" },
  { id: "rose", label: "Salon Rose", hex: "#be123c", soft: "#fff1f2", ring: "#fecdd3" },
  { id: "slate", label: "Modern Slate", hex: "#1e293b", soft: "#f8fafc", ring: "#cbd5e1" },
] as const;

export function getAccentPreset(hex?: string) {
  return (
    ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === (hex || "").toLowerCase()) ||
    ACCENT_PRESETS[0]
  );
}
