import { z } from "zod";
import { RESERVED_SLUGS } from "@/config/site";

export const templateIdSchema = z.enum(["clinic", "service_msme", "retail_cafe_salon"]);
export const langSchema = z.enum(["en", "ml"]);
export const leadStatusSchema = z.enum(["new", "contacted", "won", "lost"]);

const optionalHrefSchema = z
  .string()
  .trim()
  .max(400)
  .refine((val) => {
    if (!val) return true;
    try {
      const u = new URL(val);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Must be a valid http(s) URL")
  .optional()
  .default("");

const optionalImageSchema = z
  .string()
  .trim()
  .max(400)
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith("/uploads/") && !val.includes("..")) return true;
    if (/^data:image\/(png|jpeg|webp);/i.test(val)) return true;
    if (/^data:image\/svg\+xml;/i.test(val)) {
      // Allow harmless inline SVG placeholders while blocking script/event payloads
      const decoded = val.toLowerCase();
      if (
        decoded.includes("<script") ||
        decoded.includes("javascript:") ||
        decoded.includes("onerror=") ||
        decoded.includes("onload=") ||
        decoded.includes("foreignobject")
      ) {
        return false;
      }
      return true;
    }
    try {
      const u = new URL(val);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Invalid or unsafe image URL")
  .optional()
  .default("");

const phoneFieldSchema = (label: string) =>
  z
    .string()
    .trim()
    .max(24, `${label} is too long (max 24 characters)`)
    .refine((val) => {
      if (val.includes("@")) return false;
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, `${label} must be a valid 10–15 digit phone number (not an email)`);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters")
  .max(48, "Slug must be under 48 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use only lowercase letters, numbers, and hyphens")
  .refine((val) => !RESERVED_SLUGS.has(val), "This link name is reserved");

export const dayHoursSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean(),
});

export const weeklyHoursSchema = z.object({
  mon: dayHoursSchema,
  tue: dayHoursSchema,
  wed: dayHoursSchema,
  thu: dayHoursSchema,
  fri: dayHoursSchema,
  sat: dayHoursSchema,
  sun: dayHoursSchema,
});

export const templateConfigSchema = z.object({
  clinic: z.object({
    doctorName: z.string().max(120).optional().default(""),
    specializationEn: z.string().max(140).optional().default(""),
    specializationMl: z.string().max(140).optional().default(""),
    registrationNote: z.string().max(100).optional().default(""),
    slotOptions: z.array(z.string().max(60)).max(6).default([]),
    emergencyDisclaimer: z.boolean().default(true),
  }),
  service_msme: z.object({
    serviceAreasEn: z.string().max(200).optional().default(""),
    serviceAreasMl: z.string().max(200).optional().default(""),
    quotePromptEn: z.string().max(240).optional().default(""),
    quotePromptMl: z.string().max(240).optional().default(""),
    yearsExperience: z.string().max(40).optional().default(""),
    showPortfolioFirst: z.boolean().default(true),
    defaultAskForQuote: z.boolean().default(true),
  }),
  retail_cafe_salon: z.object({
    offerBanner: z.object({
      enabled: z.boolean().default(false),
      badgeEn: z.string().max(40).default(""),
      badgeMl: z.string().max(40).default(""),
      titleEn: z.string().max(120).default(""),
      titleMl: z.string().max(120).default(""),
      subtitleEn: z.string().max(200).default(""),
      subtitleMl: z.string().max(200).default(""),
      code: z.string().max(32).default(""),
      validUntil: z.string().max(30).default(""),
      whatsappText: z.string().max(260).default(""),
    }),
    highlightReviewBooster: z.boolean().default(true),
    showInstagramCard: z.boolean().default(true),
    reviewIncentiveNoteEn: z.string().max(200).optional().default(""),
    reviewIncentiveNoteMl: z.string().max(200).optional().default(""),
    onlineStore: z
      .object({
        enabled: z.boolean().default(false),
        headlineEn: z.string().max(120).default(""),
        headlineMl: z.string().max(120).default(""),
        deliveryNoteEn: z.string().max(260).default(""),
        deliveryNoteMl: z.string().max(260).default(""),
        acceptCod: z.boolean().default(true),
        acceptUpi: z.boolean().default(true),
        facebookUrl: optionalHrefSchema,
        youtubeUrl: optionalHrefSchema,
      })
      .optional(),
  }),
});

export const serviceInputSchema = z.object({
  id: z.string().max(64).optional(),
  nameEn: z.string().trim().min(1, "Service name required").max(120),
  nameMl: z.string().trim().max(120).optional().default(""),
  descriptionEn: z.string().trim().max(300).optional().default(""),
  descriptionMl: z.string().trim().max(300).optional().default(""),
  priceInr: z.number().int().min(0).max(10000000).nullable().optional().default(null),
  askForQuote: z.boolean().optional().default(false),
  imageUrl: optionalImageSchema,
  sortOrder: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const galleryInputSchema = z.object({
  id: z.string().max(64).optional(),
  imageUrl: optionalImageSchema.refine((v) => v.length > 0, "Image URL required"),
  captionEn: z.string().trim().max(160).optional().default(""),
  captionMl: z.string().trim().max(160).optional().default(""),
  tag: z.string().trim().max(40).optional().default(""),
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const businessUpdateSchema = z.object({
  slug: slugSchema.optional(),
  templateId: templateIdSchema.optional(),
  defaultLang: langSchema.optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  nameMl: z.string().trim().max(120).optional(),
  taglineEn: z.string().trim().max(180).optional(),
  taglineMl: z.string().trim().max(180).optional(),
  aboutEn: z.string().trim().max(1000).optional(),
  aboutMl: z.string().trim().max(1000).optional(),
  category: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(24).optional(),
  whatsapp: z.string().trim().max(24).optional(),
  email: z.string().trim().max(140).optional(),
  instagramUrl: optionalHrefSchema.optional(),
  catalogUrl: optionalHrefSchema.optional(),
  addressEn: z.string().trim().max(260).optional(),
  addressMl: z.string().trim().max(260).optional(),
  mapsUrl: optionalHrefSchema.optional(),
  googleReviewUrl: optionalHrefSchema.optional(),
  logoUrl: optionalImageSchema.optional(),
  coverUrl: optionalImageSchema.optional(),
  upiId: z
    .string()
    .trim()
    .max(120)
    .refine(
      (v) => !v || /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(v),
      "Enter a valid UPI ID (e.g., name@okaxis)"
    )
    .optional(),
  upiQrUrl: optionalImageSchema.optional(),
  hours: weeklyHoursSchema.optional(),
  hoursNoteEn: z.string().trim().max(160).optional(),
  hoursNoteMl: z.string().trim().max(160).optional(),
  templateConfig: templateConfigSchema.optional(),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  isPublished: z.boolean().optional(),
});

export const createEnquirySchema = z.object({
  businessId: z.string().min(1).max(64),
  customerName: z.string().trim().min(2, "Please enter your name").max(100),
  customerPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(20),
  serviceId: z.string().max(64).nullable().optional().default(null),
  serviceName: z.string().trim().max(140).optional().default(""),
  preferredSlot: z.string().trim().max(100).optional().default(""),
  message: z.string().trim().max(600).optional().default(""),
  source: z
    .enum(["web", "qr", "whatsapp_quote", "appointment", "offer"])
    .optional()
    .default("web"),
  /** Honeypot — must remain empty */
  website: z.string().max(0).optional().default(""),
});

export const updateEnquirySchema = z.object({
  status: leadStatusSchema.optional(),
  notes: z.string().max(600).optional(),
});

export const onboardingSchema = z.object({
  templateId: templateIdSchema,
  defaultLang: langSchema.default("en"),
  nameEn: z.string().trim().min(2, "Business name is required").max(120),
  nameMl: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  phone: phoneFieldSchema("Call Phone"),
  whatsapp: phoneFieldSchema("WhatsApp Number"),
  slug: slugSchema,
  addressEn: z.string().trim().max(260).optional().default(""),
  mapsUrl: optionalHrefSchema,
  upiId: z
    .string()
    .trim()
    .max(120)
    .refine(
      (v) => !v || /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(v),
      "Enter a valid UPI ID (e.g., name@okaxis)"
    )
    .optional()
    .default(""),
  instagramUrl: optionalHrefSchema,
  googleReviewUrl: optionalHrefSchema,
  doctorName: z.string().trim().max(120).optional().default(""),
  offerTitleEn: z.string().trim().max(120).optional().default(""),
  serviceAreasEn: z.string().trim().max(180).optional().default(""),
  firstServices: z
    .array(
      z.object({
        nameEn: z.string().trim().min(1).max(120),
        priceInr: z.number().int().min(0).max(10000000).nullable().optional().default(null),
        askForQuote: z.boolean().optional().default(false),
      })
    )
    .max(6)
    .optional()
    .default([]),
});
