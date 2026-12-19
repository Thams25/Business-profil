import type { DayKey, WeeklyHours } from "@/types/profile";

export function cleanPhone(raw: string): string {
  return (raw || "").replace(/[^\d+]/g, "").slice(0, 20);
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `91${digits.slice(1)}`;
  return digits.slice(0, 15);
}

export function buildWhatsappUrl(phone: string, text: string): string {
  const number = normalizeWhatsappNumber(phone);
  if (!number) {
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function buildUpiUri(upiId: string, payeeName: string, note?: string): string {
  const cleanId = (upiId || "").trim();
  if (!cleanId) return "";
  const params = new URLSearchParams({
    pa: cleanId,
    pn: payeeName.trim().slice(0, 60) || "Business",
    cu: "INR",
  });
  if (note && note.trim()) params.set("tn", note.trim().slice(0, 50));
  return `upi://pay?${params.toString()}`;
}

export function slugifyName(input: string): string {
  return (input || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 42);
}

export function formatInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTime12h(hhmm: string): string {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm;
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function getOpenStatus(hours: WeeklyHours): { isOpen: boolean; label: string } {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 5.5 * 3600000);
  const dayMap: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const todayKey = dayMap[ist.getDay()];
  const today = hours[todayKey];
  if (!today || today.closed) return { isOpen: false, label: "Closed today" };
  const currentMinutes = ist.getHours() * 60 + ist.getMinutes();
  const [oh, om] = today.open.split(":").map(Number);
  const [ch, cm] = today.close.split(":").map(Number);
  const openMinutes = oh * 60 + om;
  const closeMinutes = ch * 60 + cm;
  const isOpen = currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  return {
    isOpen,
    label: isOpen
      ? `Closes ${formatTime12h(today.close)}`
      : `Opens ${formatTime12h(today.open)}`,
  };
}

export function defaultWeeklyHours(): WeeklyHours {
  return {
    mon: { open: "09:30", close: "19:30", closed: false },
    tue: { open: "09:30", close: "19:30", closed: false },
    wed: { open: "09:30", close: "19:30", closed: false },
    thu: { open: "09:30", close: "19:30", closed: false },
    fri: { open: "09:30", close: "19:30", closed: false },
    sat: { open: "09:30", close: "17:00", closed: false },
    sun: { open: "10:00", close: "14:00", closed: true },
  };
}

/**
 * Strict sanitizer for <a href> targets:
 * Allows ONLY https:, http:, or single-slash relative paths.
 * Blocks javascript:, vbscript:, data:, and protocol-relative //evil.com URLs.
 */
export function safeHref(url: string | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Strict sanitizer for <img src> targets:
 * Allows https:, http:, local /uploads/ or /, and inline raster/demo SVG data URIs.
 */
export function safeImageSrc(url: string | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|webp|svg\+xml);/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

/** Backwards-compatible alias for image/href safety */
export function safeUrl(url: string | undefined): string {
  return safeHref(url) || safeImageSrc(url);
}

/** Prevents open-redirect attacks on ?next=... login redirects */
export function safeRedirectPath(input: string | null | undefined, fallback = "/dashboard"): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return fallback;
  return trimmed;
}

export function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
