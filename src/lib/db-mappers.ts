import { createDefaultTemplateConfig } from "@/config/templates";
import { defaultWeeklyHours } from "@/lib/utils";
import type {
  BusinessProfile,
  Enquiry,
  GalleryPhoto,
  ServiceItem,
  TemplateConfig,
  WeeklyHours,
} from "@/types/profile";

function mergeTemplateConfig(raw: unknown): TemplateConfig {
  const base = createDefaultTemplateConfig();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<TemplateConfig>;
  return {
    clinic: { ...base.clinic, ...(r.clinic || {}) },
    service_msme: { ...base.service_msme, ...(r.service_msme || {}) },
    retail_cafe_salon: {
      ...base.retail_cafe_salon,
      ...(r.retail_cafe_salon || {}),
      offerBanner: {
        ...base.retail_cafe_salon.offerBanner,
        ...(r.retail_cafe_salon?.offerBanner || {}),
      },
      onlineStore: {
        ...base.retail_cafe_salon.onlineStore!,
        ...(r.retail_cafe_salon?.onlineStore || {}),
      },
    },
  };
}

function mergeHours(raw: unknown): WeeklyHours {
  const base = defaultWeeklyHours();
  if (!raw || typeof raw !== "object") return base;
  return { ...base, ...(raw as Partial<WeeklyHours>) };
}

export function mapBusinessRow(row: Record<string, unknown>): BusinessProfile {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    slug: String(row.slug),
    shortCode: String(row.short_code),
    templateId: (row.template_id as BusinessProfile["templateId"]) || "clinic",
    defaultLang: row.default_lang === "ml" ? "ml" : "en",
    nameEn: String(row.name_en || ""),
    nameMl: String(row.name_ml || ""),
    taglineEn: String(row.tagline_en || ""),
    taglineMl: String(row.tagline_ml || ""),
    aboutEn: String(row.about_en || ""),
    aboutMl: String(row.about_ml || ""),
    category: String(row.category || ""),
    phone: String(row.phone || ""),
    whatsapp: String(row.whatsapp || ""),
    email: String(row.email || ""),
    instagramUrl: String(row.instagram_url || ""),
    catalogUrl: String(row.catalog_url || ""),
    addressEn: String(row.address_en || ""),
    addressMl: String(row.address_ml || ""),
    mapsUrl: String(row.maps_url || ""),
    googleReviewUrl: String(row.google_review_url || ""),
    logoUrl: String(row.logo_url || ""),
    coverUrl: String(row.cover_url || ""),
    upiId: String(row.upi_id || ""),
    upiQrUrl: String(row.upi_qr_url || ""),
    hours: mergeHours(row.hours),
    hoursNoteEn: String(row.hours_note_en || ""),
    hoursNoteMl: String(row.hours_note_ml || ""),
    templateConfig: mergeTemplateConfig(row.template_config),
    themeColor: String(row.theme_color || "#0f766e"),
    isPublished: Boolean(row.is_published),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function mapServiceRow(row: Record<string, unknown>): ServiceItem {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    nameEn: String(row.name_en || ""),
    nameMl: String(row.name_ml || ""),
    descriptionEn: String(row.description_en || ""),
    descriptionMl: String(row.description_ml || ""),
    priceInr: row.price_inr === null || row.price_inr === undefined ? null : Number(row.price_inr),
    askForQuote: Boolean(row.ask_for_quote),
    imageUrl: String(row.image_url || ""),
    sortOrder: Number(row.sort_order || 0),
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
  };
}

export function mapGalleryRow(row: Record<string, unknown>): GalleryPhoto {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    imageUrl: String(row.image_url || ""),
    captionEn: String(row.caption_en || ""),
    captionMl: String(row.caption_ml || ""),
    tag: String(row.tag || ""),
    sortOrder: Number(row.sort_order || 0),
  };
}

export function mapEnquiryRow(row: Record<string, unknown>): Enquiry {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    customerName: String(row.customer_name || ""),
    customerPhone: String(row.customer_phone || ""),
    serviceId: row.service_id ? String(row.service_id) : null,
    serviceName: String(row.service_name || ""),
    preferredSlot: String(row.preferred_slot || ""),
    message: String(row.message || ""),
    status: (row.status as Enquiry["status"]) || "new",
    notes: String(row.notes || ""),
    source: (row.source as Enquiry["source"]) || "web",
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}
