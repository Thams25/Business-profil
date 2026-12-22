export type Lang = "en" | "ml";

export type TemplateId = "clinic" | "service_msme" | "retail_cafe_salon";

export type LeadStatus = "new" | "contacted" | "won" | "lost";

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface DayHours {
  open: string; // "09:30"
  close: string; // "19:30"
  closed: boolean;
}

export type WeeklyHours = Record<DayKey, DayHours>;

export interface ServiceItem {
  id: string;
  businessId: string;
  nameEn: string;
  nameMl: string;
  descriptionEn: string;
  descriptionMl: string;
  priceInr: number | null;
  askForQuote: boolean;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface GalleryPhoto {
  id: string;
  businessId: string;
  imageUrl: string;
  captionEn: string;
  captionMl: string;
  tag: string;
  sortOrder: number;
}

export interface ClinicTemplateConfig {
  doctorName?: string;
  specializationEn?: string;
  specializationMl?: string;
  registrationNote?: string;
  slotOptions: string[];
  emergencyDisclaimer: boolean;
}

export interface ServiceMsmeTemplateConfig {
  serviceAreasEn?: string;
  serviceAreasMl?: string;
  quotePromptEn?: string;
  quotePromptMl?: string;
  yearsExperience?: string;
  showPortfolioFirst: boolean;
  defaultAskForQuote: boolean;
}

export interface OfferBannerConfig {
  enabled: boolean;
  badgeEn: string;
  badgeMl: string;
  titleEn: string;
  titleMl: string;
  subtitleEn: string;
  subtitleMl: string;
  code: string;
  validUntil: string;
  whatsappText: string;
}

export interface OnlineStoreConfig {
  enabled: boolean;
  headlineEn: string;
  headlineMl: string;
  deliveryNoteEn: string;
  deliveryNoteMl: string;
  acceptCod: boolean;
  acceptUpi: boolean;
  facebookUrl: string;
  youtubeUrl: string;
}

export interface RetailCafeSalonTemplateConfig {
  offerBanner: OfferBannerConfig;
  highlightReviewBooster: boolean;
  showInstagramCard: boolean;
  reviewIncentiveNoteEn?: string;
  reviewIncentiveNoteMl?: string;
  onlineStore?: OnlineStoreConfig;
}

export interface TemplateConfig {
  clinic: ClinicTemplateConfig;
  service_msme: ServiceMsmeTemplateConfig;
  retail_cafe_salon: RetailCafeSalonTemplateConfig;
}

export interface BusinessProfile {
  id: string;
  ownerId: string;
  slug: string;
  shortCode: string;
  templateId: TemplateId;
  defaultLang: Lang;
  nameEn: string;
  nameMl: string;
  taglineEn: string;
  taglineMl: string;
  aboutEn: string;
  aboutMl: string;
  category: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagramUrl: string;
  catalogUrl: string;
  addressEn: string;
  addressMl: string;
  mapsUrl: string;
  googleReviewUrl: string;
  logoUrl: string;
  coverUrl: string;
  upiId: string;
  upiQrUrl: string;
  hours: WeeklyHours;
  hoursNoteEn: string;
  hoursNoteMl: string;
  templateConfig: TemplateConfig;
  themeColor: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  businessId: string;
  customerName: string;
  customerPhone: string;
  serviceId: string | null;
  serviceName: string;
  preferredSlot: string;
  message: string;
  status: LeadStatus;
  notes: string;
  source: "web" | "qr" | "whatsapp_quote" | "appointment" | "offer";
  createdAt: string;
}

export type AnalyticsEventType =
  | "page_view"
  | "qr_scan"
  | "call_tap"
  | "whatsapp_tap"
  | "map_tap"
  | "review_tap"
  | "instagram_tap"
  | "catalog_tap"
  | "upi_view"
  | "enquiry_submit";

export interface AnalyticsEvent {
  id: string;
  businessId: string;
  eventType: AnalyticsEventType;
  source: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  phone: string;
  email: string;
  name: string;
  role: "owner" | "admin";
  createdAt: string;
}

export interface FullBusinessBundle {
  business: BusinessProfile;
  services: ServiceItem[];
  gallery: GalleryPhoto[];
}

export interface StoreSchema {
  users: UserAccount[];
  businesses: BusinessProfile[];
  services: ServiceItem[];
  gallery: GalleryPhoto[];
  enquiries: Enquiry[];
  analytics: AnalyticsEvent[];
}
