import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createDefaultTemplateConfig, TEMPLATE_DEFINITIONS } from "@/config/templates";
import { createSeedStore } from "@/lib/seed";
import { defaultWeeklyHours } from "@/lib/utils";
import type {
  AnalyticsEventType,
  BusinessProfile,
  Enquiry,
  FullBusinessBundle,
  GalleryPhoto,
  LeadStatus,
  ServiceItem,
  StoreSchema,
  TemplateId,
} from "@/types/profile";

// On Vercel serverless, process.cwd() (/var/task) is read-only; use /tmp for ephemeral demo storage.
const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join("/tmp", "linkveda-data")
    : path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const globalForStore = globalThis as unknown as { __lvMemoryStore?: StoreSchema };

function ensureStore(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = globalForStore.__lvMemoryStore || createSeedStore();
      globalForStore.__lvMemoryStore = seed;
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreSchema;
    globalForStore.__lvMemoryStore = parsed;
    return parsed;
  } catch {
    if (!globalForStore.__lvMemoryStore) {
      globalForStore.__lvMemoryStore = createSeedStore();
    }
    return globalForStore.__lvMemoryStore;
  }
}

function saveStore(store: StoreSchema): void {
  globalForStore.__lvMemoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Ephemeral read-only fallback keeps demo running in memory
  }
}

function shortId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

export function generateShortCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function listAllBusinesses(): BusinessProfile[] {
  const store = ensureStore();
  return store.businesses;
}

export function listOwnerBusinesses(ownerId: string, role: "owner" | "admin"): BusinessProfile[] {
  const store = ensureStore();
  if (role === "admin") return store.businesses;
  return store.businesses.filter((b) => b.ownerId === ownerId);
}

export function getBusinessBySlug(slug: string): FullBusinessBundle | null {
  const store = ensureStore();
  const business = store.businesses.find(
    (b) => b.slug.toLowerCase() === slug.toLowerCase()
  );
  if (!business) return null;
  const services = store.services
    .filter((s) => s.businessId === business.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const gallery = store.gallery
    .filter((g) => g.businessId === business.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return { business, services, gallery };
}

export function getBusinessById(id: string): FullBusinessBundle | null {
  const store = ensureStore();
  const business = store.businesses.find((b) => b.id === id);
  if (!business) return null;
  const services = store.services
    .filter((s) => s.businessId === business.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const gallery = store.gallery
    .filter((g) => g.businessId === business.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return { business, services, gallery };
}

export function getBusinessByShortCode(shortCode: string): BusinessProfile | null {
  const store = ensureStore();
  return (
    store.businesses.find((b) => b.shortCode.toLowerCase() === shortCode.toLowerCase()) ||
    null
  );
}

export function isSlugAvailable(slug: string, excludeBusinessId?: string): boolean {
  const store = ensureStore();
  return !store.businesses.some(
    (b) =>
      b.slug.toLowerCase() === slug.toLowerCase() &&
      b.id !== excludeBusinessId
  );
}

export function findOrCreateUserByPhone(phone: string, name?: string) {
  const store = ensureStore();
  const normalized = phone.trim();
  let user = store.users.find((u) => u.phone === normalized);
  if (!user) {
    user = {
      id: shortId("user"),
      phone: normalized,
      email: "",
      name: name?.trim() || "Business Owner",
      role: "owner",
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    saveStore(store);
  }
  return user;
}

export function createBusinessFromOnboarding(input: {
  ownerId: string;
  templateId: TemplateId;
  defaultLang: "en" | "ml";
  nameEn: string;
  nameMl?: string;
  category?: string;
  phone: string;
  whatsapp: string;
  slug: string;
  addressEn?: string;
  mapsUrl?: string;
  upiId?: string;
  instagramUrl?: string;
  googleReviewUrl?: string;
  doctorName?: string;
  offerTitleEn?: string;
  serviceAreasEn?: string;
  firstServices?: Array<{ nameEn: string; priceInr?: number | null; askForQuote?: boolean }>;
}): FullBusinessBundle {
  const store = ensureStore();
  if (store.businesses.some((b) => b.slug.toLowerCase() === input.slug.toLowerCase())) {
    throw new Error("That link name is already taken. Please pick another.");
  }
  const tpl = TEMPLATE_DEFINITIONS[input.templateId];
  const cfg = createDefaultTemplateConfig();
  if (input.doctorName) cfg.clinic.doctorName = input.doctorName;
  if (input.serviceAreasEn) cfg.service_msme.serviceAreasEn = input.serviceAreasEn;
  if (input.offerTitleEn) {
    cfg.retail_cafe_salon.offerBanner.enabled = true;
    cfg.retail_cafe_salon.offerBanner.titleEn = input.offerTitleEn;
  }

  let code = generateShortCode();
  while (store.businesses.some((b) => b.shortCode === code)) {
    code = generateShortCode();
  }

  const now = new Date().toISOString();
  const business: BusinessProfile = {
    id: shortId("biz"),
    ownerId: input.ownerId,
    slug: input.slug.toLowerCase(),
    shortCode: code,
    templateId: input.templateId,
    defaultLang: input.defaultLang,
    nameEn: input.nameEn,
    nameMl: input.nameMl || "",
    taglineEn: tpl.shortEn,
    taglineMl: tpl.shortMl,
    aboutEn: "",
    aboutMl: "",
    category: input.category || tpl.nameEn,
    phone: input.phone,
    whatsapp: input.whatsapp,
    email: "",
    instagramUrl: input.instagramUrl || "",
    catalogUrl: "",
    addressEn: input.addressEn || "",
    addressMl: "",
    mapsUrl: input.mapsUrl || "",
    googleReviewUrl: input.googleReviewUrl || "",
    logoUrl: "",
    coverUrl: "",
    upiId: input.upiId || "",
    upiQrUrl: "",
    hours: defaultWeeklyHours(),
    hoursNoteEn: "",
    hoursNoteMl: "",
    templateConfig: cfg,
    themeColor: tpl.defaultAccent,
    isPublished: true,
    createdAt: now,
    updatedAt: now,
  };

  store.businesses.push(business);

  const createdServices: ServiceItem[] = [];
  (input.firstServices || []).forEach((s, idx) => {
    const item: ServiceItem = {
      id: shortId("srv"),
      businessId: business.id,
      nameEn: s.nameEn,
      nameMl: "",
      descriptionEn: "",
      descriptionMl: "",
      priceInr: s.askForQuote ? null : (s.priceInr ?? null),
      askForQuote: Boolean(s.askForQuote),
      imageUrl: "",
      sortOrder: idx,
      isActive: true,
    };
    store.services.push(item);
    createdServices.push(item);
  });

  saveStore(store);
  return { business, services: createdServices, gallery: [] };
}

export function updateBusiness(
  businessId: string,
  patch: Partial<Omit<BusinessProfile, "id" | "ownerId" | "shortCode" | "createdAt">>
): BusinessProfile | null {
  const store = ensureStore();
  const idx = store.businesses.findIndex((b) => b.id === businessId);
  if (idx === -1) return null;

  if (patch.slug && patch.slug.toLowerCase() !== store.businesses[idx].slug.toLowerCase()) {
    const taken = store.businesses.some(
      (b) => b.id !== businessId && b.slug.toLowerCase() === patch.slug!.toLowerCase()
    );
    if (taken) throw new Error("That link name is already taken.");
  }

  const updated: BusinessProfile = {
    ...store.businesses[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  store.businesses[idx] = updated;
  saveStore(store);
  return updated;
}

export function replaceServices(businessId: string, items: Omit<ServiceItem, "businessId">[]): ServiceItem[] {
  const store = ensureStore();
  // Only preserve client-supplied IDs that already belong to THIS business (prevents cross-tenant ID collisions)
  const ownedIds = new Set(
    store.services.filter((s) => s.businessId === businessId).map((s) => s.id)
  );
  store.services = store.services.filter((s) => s.businessId !== businessId);
  const next: ServiceItem[] = items.map((item, idx) => ({
    ...item,
    id: item.id && ownedIds.has(item.id) ? item.id : shortId("srv"),
    businessId,
    sortOrder: idx,
  }));
  store.services.push(...next);
  const bIdx = store.businesses.findIndex((b) => b.id === businessId);
  if (bIdx !== -1) store.businesses[bIdx].updatedAt = new Date().toISOString();
  saveStore(store);
  return next;
}

export function replaceGallery(businessId: string, items: Omit<GalleryPhoto, "businessId">[]): GalleryPhoto[] {
  const store = ensureStore();
  const ownedIds = new Set(
    store.gallery.filter((g) => g.businessId === businessId).map((g) => g.id)
  );
  store.gallery = store.gallery.filter((g) => g.businessId !== businessId);
  const next: GalleryPhoto[] = items.map((item, idx) => ({
    ...item,
    id: item.id && ownedIds.has(item.id) ? item.id : shortId("gal"),
    businessId,
    sortOrder: idx,
  }));
  store.gallery.push(...next);
  const bIdx = store.businesses.findIndex((b) => b.id === businessId);
  if (bIdx !== -1) store.businesses[bIdx].updatedAt = new Date().toISOString();
  saveStore(store);
  return next;
}

export function createEnquiry(input: {
  businessId: string;
  customerName: string;
  customerPhone: string;
  serviceId?: string | null;
  serviceName?: string;
  preferredSlot?: string;
  message?: string;
  source?: Enquiry["source"];
}): Enquiry {
  const store = ensureStore();
  const business = store.businesses.find((b) => b.id === input.businessId);
  if (!business) throw new Error("Business not found");

  const enquiry: Enquiry = {
    id: shortId("enq"),
    businessId: input.businessId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    serviceId: input.serviceId || null,
    serviceName: input.serviceName || "",
    preferredSlot: input.preferredSlot || "",
    message: input.message || "",
    status: "new",
    notes: "",
    source: input.source || "web",
    createdAt: new Date().toISOString(),
  };
  store.enquiries.unshift(enquiry);
  store.analytics.push({
    id: shortId("evt"),
    businessId: input.businessId,
    eventType: "enquiry_submit",
    source: input.source || "web",
    createdAt: enquiry.createdAt,
  });
  saveStore(store);
  return enquiry;
}

export function listEnquiries(businessId: string): Enquiry[] {
  const store = ensureStore();
  return store.enquiries
    .filter((e) => e.businessId === businessId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function updateEnquiry(
  enquiryId: string,
  businessId: string,
  patch: { status?: LeadStatus; notes?: string }
): Enquiry | null {
  const store = ensureStore();
  const idx = store.enquiries.findIndex((e) => e.id === enquiryId && e.businessId === businessId);
  if (idx === -1) return null;
  store.enquiries[idx] = {
    ...store.enquiries[idx],
    ...patch,
  };
  saveStore(store);
  return store.enquiries[idx];
}

export function recordAnalyticsEvent(
  businessId: string,
  eventType: AnalyticsEventType,
  source = "web"
): void {
  const store = ensureStore();
  store.analytics.push({
    id: shortId("evt"),
    businessId,
    eventType,
    source,
    createdAt: new Date().toISOString(),
  });
  // Keep file bounded during long local runs
  if (store.analytics.length > 5000) {
    store.analytics = store.analytics.slice(-4000);
  }
  saveStore(store);
}

export function getBusinessMetrics(businessId: string) {
  const store = ensureStore();
  const events = store.analytics.filter((e) => e.businessId === businessId);
  const enquiries = store.enquiries.filter((e) => e.businessId === businessId);
  const count = (type: AnalyticsEventType) =>
    events.filter((e) => e.eventType === type).length;

  return {
    pageViews: count("page_view"),
    qrScans: count("qr_scan"),
    callTaps: count("call_tap"),
    whatsappTaps: count("whatsapp_tap"),
    mapTaps: count("map_tap"),
    reviewTaps: count("review_tap"),
    instagramTaps: count("instagram_tap"),
    enquiriesTotal: enquiries.length,
    enquiriesNew: enquiries.filter((e) => e.status === "new").length,
  };
}

export function exportBusinessData(businessId: string) {
  const store = ensureStore();
  const business = store.businesses.find((b) => b.id === businessId);
  if (!business) return null;
  return {
    exportedAt: new Date().toISOString(),
    business,
    services: store.services.filter((s) => s.businessId === businessId),
    gallery: store.gallery.filter((g) => g.businessId === businessId),
    enquiries: store.enquiries.filter((e) => e.businessId === businessId),
    analytics: store.analytics.filter((e) => e.businessId === businessId),
  };
}

export function deleteBusiness(businessId: string): boolean {
  const store = ensureStore();
  const target = store.businesses.find((b) => b.id === businessId);
  if (!target) return false;

  // Collect local uploaded assets referenced exclusively by this business
  const candidateUrls = new Set<string>();
  const addUrl = (u?: string) => {
    if (u && u.startsWith("/uploads/")) candidateUrls.add(u);
  };
  addUrl(target.logoUrl);
  addUrl(target.coverUrl);
  addUrl(target.upiQrUrl);
  store.services.filter((s) => s.businessId === businessId).forEach((s) => addUrl(s.imageUrl));
  store.gallery.filter((g) => g.businessId === businessId).forEach((g) => addUrl(g.imageUrl));

  store.businesses = store.businesses.filter((b) => b.id !== businessId);
  store.services = store.services.filter((s) => s.businessId !== businessId);
  store.gallery = store.gallery.filter((g) => g.businessId !== businessId);
  store.enquiries = store.enquiries.filter((e) => e.businessId !== businessId);
  store.analytics = store.analytics.filter((e) => e.businessId !== businessId);
  saveStore(store);

  // Safely unlink unreferenced upload files (containment check prevents traversal)
  const stillReferenced = new Set<string>();
  const mark = (u?: string) => {
    if (u && u.startsWith("/uploads/")) stillReferenced.add(u);
  };
  store.businesses.forEach((b) => {
    mark(b.logoUrl);
    mark(b.coverUrl);
    mark(b.upiQrUrl);
  });
  store.services.forEach((s) => mark(s.imageUrl));
  store.gallery.forEach((g) => mark(g.imageUrl));

  const uploadRoot = path.resolve(process.cwd(), "public", "uploads");
  for (const url of candidateUrls) {
    if (stillReferenced.has(url)) continue;
    const base = path.basename(url);
    const full = path.resolve(uploadRoot, base);
    if (full.startsWith(uploadRoot + path.sep) && fs.existsSync(full)) {
      try {
        fs.unlinkSync(full);
      } catch {
        // Ignore cleanup failures
      }
    }
  }
  return true;
}
