import { del } from "@vercel/blob";
import { createDefaultTemplateConfig, TEMPLATE_DEFINITIONS } from "@/config/templates";
import {
  mapBusinessRow,
  mapEnquiryRow,
  mapGalleryRow,
  mapServiceRow,
} from "@/lib/db-mappers";
import { getSql, isBlobConfigured, isNeonConfigured } from "@/lib/neon";
import { createSeedStore } from "@/lib/seed";
import * as localStore from "@/lib/store";
import { defaultWeeklyHours } from "@/lib/utils";
import type {
  AnalyticsEventType,
  BusinessProfile,
  Enquiry,
  FullBusinessBundle,
  GalleryPhoto,
  LeadStatus,
  ServiceItem,
  TemplateId,
} from "@/types/profile";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isVercelBlobUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export async function listOwnerBusinessesAsync(
  ownerId: string,
  role: "owner" | "admin"
): Promise<BusinessProfile[]> {
  if (!isNeonConfigured()) return localStore.listOwnerBusinesses(ownerId, role);
  const sql = getSql();
  const rows =
    role === "admin"
      ? await sql`SELECT * FROM public.businesses ORDER BY created_at DESC`
      : await sql`SELECT * FROM public.businesses WHERE owner_id = ${ownerId} ORDER BY created_at DESC`;
  return rows.map((r) => mapBusinessRow(r as Record<string, unknown>));
}

export async function getBusinessBySlugAsync(slug: string): Promise<FullBusinessBundle | null> {
  if (!isNeonConfigured()) return localStore.getBusinessBySlug(slug);
  const sql = getSql();
  const bizRows = await sql`
    SELECT * FROM public.businesses WHERE lower(slug) = ${slug.toLowerCase()} LIMIT 1
  `;
  if (bizRows.length === 0) return null;
  const biz = bizRows[0] as Record<string, unknown>;
  const bizId = String(biz.id);

  const [srvRows, galRows] = await Promise.all([
    sql`SELECT * FROM public.services WHERE business_id = ${bizId} ORDER BY sort_order ASC`,
    sql`SELECT * FROM public.gallery_photos WHERE business_id = ${bizId} ORDER BY sort_order ASC`,
  ]);

  return {
    business: mapBusinessRow(biz),
    services: srvRows.map((r) => mapServiceRow(r as Record<string, unknown>)),
    gallery: galRows.map((r) => mapGalleryRow(r as Record<string, unknown>)),
  };
}

export async function getBusinessByIdAsync(id: string): Promise<FullBusinessBundle | null> {
  if (!isNeonConfigured()) return localStore.getBusinessById(id);
  if (!UUID_RE.test(id)) return null;
  const sql = getSql();
  const bizRows = await sql`SELECT * FROM public.businesses WHERE id = ${id} LIMIT 1`;
  if (bizRows.length === 0) return null;

  const [srvRows, galRows] = await Promise.all([
    sql`SELECT * FROM public.services WHERE business_id = ${id} ORDER BY sort_order ASC`,
    sql`SELECT * FROM public.gallery_photos WHERE business_id = ${id} ORDER BY sort_order ASC`,
  ]);

  return {
    business: mapBusinessRow(bizRows[0] as Record<string, unknown>),
    services: srvRows.map((r) => mapServiceRow(r as Record<string, unknown>)),
    gallery: galRows.map((r) => mapGalleryRow(r as Record<string, unknown>)),
  };
}

export async function getBusinessByShortCodeAsync(
  shortCode: string
): Promise<BusinessProfile | null> {
  if (!isNeonConfigured()) return localStore.getBusinessByShortCode(shortCode);
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM public.businesses WHERE lower(short_code) = ${shortCode.toLowerCase()} LIMIT 1
  `;
  return rows.length > 0 ? mapBusinessRow(rows[0] as Record<string, unknown>) : null;
}

export async function isSlugAvailableAsync(
  slug: string,
  excludeBusinessId?: string
): Promise<boolean> {
  if (!isNeonConfigured()) return localStore.isSlugAvailable(slug, excludeBusinessId);
  const sql = getSql();
  const rows =
    excludeBusinessId && UUID_RE.test(excludeBusinessId)
      ? await sql`SELECT id FROM public.businesses WHERE lower(slug) = ${slug.toLowerCase()} AND id <> ${excludeBusinessId} LIMIT 1`
      : await sql`SELECT id FROM public.businesses WHERE lower(slug) = ${slug.toLowerCase()} LIMIT 1`;
  return rows.length === 0;
}

export async function createBusinessFromOnboardingAsync(input: {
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
}): Promise<FullBusinessBundle> {
  if (!isNeonConfigured()) return localStore.createBusinessFromOnboarding(input);
  const sql = getSql();

  const available = await isSlugAvailableAsync(input.slug);
  if (!available) throw new Error("That link name is already taken. Please pick another.");

  const tpl = TEMPLATE_DEFINITIONS[input.templateId];
  const cfg = createDefaultTemplateConfig();
  if (input.doctorName) cfg.clinic.doctorName = input.doctorName;
  if (input.serviceAreasEn) cfg.service_msme.serviceAreasEn = input.serviceAreasEn;
  if (input.offerTitleEn) {
    cfg.retail_cafe_salon.offerBanner.enabled = true;
    cfg.retail_cafe_salon.offerBanner.titleEn = input.offerTitleEn;
  }

  let shortCode = localStore.generateShortCode();
  for (let i = 0; i < 5; i++) {
    if (!(await getBusinessByShortCodeAsync(shortCode))) break;
    shortCode = localStore.generateShortCode();
  }

  const hoursJson = JSON.stringify(defaultWeeklyHours());
  const cfgJson = JSON.stringify(cfg);

  const bizRows = await sql`
    INSERT INTO public.businesses (
      owner_id, slug, short_code, template_id, default_lang,
      name_en, name_ml, tagline_en, tagline_ml, category,
      phone, whatsapp, instagram_url, address_en, maps_url,
      google_review_url, upi_id, hours, template_config, theme_color, is_published
    ) VALUES (
      ${input.ownerId}, ${input.slug.toLowerCase()}, ${shortCode}, ${input.templateId}, ${input.defaultLang},
      ${input.nameEn}, ${input.nameMl || ""}, ${tpl.shortEn}, ${tpl.shortMl}, ${input.category || tpl.nameEn},
      ${input.phone}, ${input.whatsapp}, ${input.instagramUrl || ""}, ${input.addressEn || ""}, ${input.mapsUrl || ""},
      ${input.googleReviewUrl || ""}, ${input.upiId || ""}, ${hoursJson}::jsonb, ${cfgJson}::jsonb, ${tpl.defaultAccent}, true
    )
    RETURNING *
  `;
  const bizRow = bizRows[0] as Record<string, unknown>;
  const bizId = String(bizRow.id);

  await sql`
    INSERT INTO public.qr_codes (short_code, business_id, target_type, is_active)
    VALUES (${shortCode}, ${bizId}, 'profile', true)
  `;

  const createdServices: ServiceItem[] = [];
  for (const [idx, s] of (input.firstServices || []).entries()) {
    const srvRows = await sql`
      INSERT INTO public.services (business_id, name_en, price_inr, ask_for_quote, sort_order, is_active)
      VALUES (${bizId}, ${s.nameEn}, ${s.askForQuote ? null : (s.priceInr ?? null)}, ${Boolean(s.askForQuote)}, ${idx}, true)
      RETURNING *
    `;
    createdServices.push(mapServiceRow(srvRows[0] as Record<string, unknown>));
  }

  return {
    business: mapBusinessRow(bizRow),
    services: createdServices,
    gallery: [],
  };
}

export async function updateBusinessAsync(
  businessId: string,
  patch: Partial<Omit<BusinessProfile, "id" | "ownerId" | "shortCode" | "createdAt">>
): Promise<BusinessProfile | null> {
  if (!isNeonConfigured()) return localStore.updateBusiness(businessId, patch);
  if (!UUID_RE.test(businessId)) return null;
  const sql = getSql();

  const existing = await sql`SELECT * FROM public.businesses WHERE id = ${businessId} LIMIT 1`;
  if (existing.length === 0) return null;
  const cur = mapBusinessRow(existing[0] as Record<string, unknown>);

  if (patch.slug && patch.slug.toLowerCase() !== cur.slug.toLowerCase()) {
    const ok = await isSlugAvailableAsync(patch.slug, businessId);
    if (!ok) throw new Error("That link name is already taken.");
  }

  const next = { ...cur, ...patch };
  const hoursJson = JSON.stringify(next.hours);
  const cfgJson = JSON.stringify(next.templateConfig);

  const rows = await sql`
    UPDATE public.businesses SET
      slug = ${next.slug.toLowerCase()},
      template_id = ${next.templateId},
      default_lang = ${next.defaultLang},
      name_en = ${next.nameEn},
      name_ml = ${next.nameMl},
      tagline_en = ${next.taglineEn},
      tagline_ml = ${next.taglineMl},
      about_en = ${next.aboutEn},
      about_ml = ${next.aboutMl},
      category = ${next.category},
      phone = ${next.phone},
      whatsapp = ${next.whatsapp},
      email = ${next.email},
      instagram_url = ${next.instagramUrl},
      catalog_url = ${next.catalogUrl},
      address_en = ${next.addressEn},
      address_ml = ${next.addressMl},
      maps_url = ${next.mapsUrl},
      google_review_url = ${next.googleReviewUrl},
      logo_url = ${next.logoUrl},
      cover_url = ${next.coverUrl},
      upi_id = ${next.upiId},
      upi_qr_url = ${next.upiQrUrl},
      hours = ${hoursJson}::jsonb,
      hours_note_en = ${next.hoursNoteEn},
      hours_note_ml = ${next.hoursNoteMl},
      template_config = ${cfgJson}::jsonb,
      theme_color = ${next.themeColor},
      is_published = ${next.isPublished},
      updated_at = now()
    WHERE id = ${businessId}
    RETURNING *
  `;
  return rows.length > 0 ? mapBusinessRow(rows[0] as Record<string, unknown>) : null;
}

export async function replaceServicesAsync(
  businessId: string,
  items: Omit<ServiceItem, "businessId">[]
): Promise<ServiceItem[]> {
  if (!isNeonConfigured()) return localStore.replaceServices(businessId, items);
  const sql = getSql();

  await sql`DELETE FROM public.services WHERE business_id = ${businessId}`;
  const out: ServiceItem[] = [];
  for (const [idx, item] of items.entries()) {
    const rows = await sql`
      INSERT INTO public.services (
        business_id, name_en, name_ml, description_en, description_ml,
        price_inr, ask_for_quote, image_url, sort_order, is_active
      ) VALUES (
        ${businessId}, ${item.nameEn}, ${item.nameMl || ""}, ${item.descriptionEn || ""}, ${item.descriptionMl || ""},
        ${item.askForQuote ? null : (item.priceInr ?? null)}, ${Boolean(item.askForQuote)}, ${item.imageUrl || ""}, ${idx}, ${item.isActive}
      )
      RETURNING *
    `;
    out.push(mapServiceRow(rows[0] as Record<string, unknown>));
  }
  await sql`UPDATE public.businesses SET updated_at = now() WHERE id = ${businessId}`;
  return out;
}

export async function replaceGalleryAsync(
  businessId: string,
  items: Omit<GalleryPhoto, "businessId">[]
): Promise<GalleryPhoto[]> {
  if (!isNeonConfigured()) return localStore.replaceGallery(businessId, items);
  const sql = getSql();

  await sql`DELETE FROM public.gallery_photos WHERE business_id = ${businessId}`;
  const out: GalleryPhoto[] = [];
  for (const [idx, item] of items.entries()) {
    const rows = await sql`
      INSERT INTO public.gallery_photos (
        business_id, image_url, caption_en, caption_ml, tag, sort_order
      ) VALUES (
        ${businessId}, ${item.imageUrl}, ${item.captionEn || ""}, ${item.captionMl || ""}, ${item.tag || ""}, ${idx}
      )
      RETURNING *
    `;
    out.push(mapGalleryRow(rows[0] as Record<string, unknown>));
  }
  await sql`UPDATE public.businesses SET updated_at = now() WHERE id = ${businessId}`;
  return out;
}

export async function createEnquiryAsync(input: {
  businessId: string;
  customerName: string;
  customerPhone: string;
  serviceId?: string | null;
  serviceName?: string;
  preferredSlot?: string;
  message?: string;
  source?: Enquiry["source"];
}): Promise<Enquiry> {
  if (!isNeonConfigured()) return localStore.createEnquiry(input);
  const sql = getSql();

  const srvId = input.serviceId && UUID_RE.test(input.serviceId) ? input.serviceId : null;
  const rows = await sql`
    INSERT INTO public.enquiries (
      business_id, customer_name, customer_phone, service_id, service_name,
      preferred_slot, message, status, notes, source
    ) VALUES (
      ${input.businessId}, ${input.customerName}, ${input.customerPhone}, ${srvId}, ${input.serviceName || ""},
      ${input.preferredSlot || ""}, ${input.message || ""}, 'new', '', ${input.source || "web"}
    )
    RETURNING *
  `;

  await sql`
    INSERT INTO public.analytics_events (business_id, event_type, source)
    VALUES (${input.businessId}, 'enquiry_submit', ${input.source || "web"})
  `;

  return mapEnquiryRow(rows[0] as Record<string, unknown>);
}

export async function listEnquiriesAsync(businessId: string): Promise<Enquiry[]> {
  if (!isNeonConfigured()) return localStore.listEnquiries(businessId);
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM public.enquiries WHERE business_id = ${businessId} ORDER BY created_at DESC
  `;
  return rows.map((r) => mapEnquiryRow(r as Record<string, unknown>));
}

export async function updateEnquiryAsync(
  enquiryId: string,
  businessId: string,
  patch: { status?: LeadStatus; notes?: string }
): Promise<Enquiry | null> {
  if (!isNeonConfigured()) return localStore.updateEnquiry(enquiryId, businessId, patch);
  if (!UUID_RE.test(enquiryId)) return null;
  const sql = getSql();

  const existing = await sql`
    SELECT * FROM public.enquiries WHERE id = ${enquiryId} AND business_id = ${businessId} LIMIT 1
  `;
  if (existing.length === 0) return null;
  const cur = existing[0] as Record<string, unknown>;
  const nextStatus = patch.status ?? String(cur.status);
  const nextNotes = patch.notes ?? String(cur.notes || "");

  const rows = await sql`
    UPDATE public.enquiries SET status = ${nextStatus}, notes = ${nextNotes}
    WHERE id = ${enquiryId} AND business_id = ${businessId}
    RETURNING *
  `;
  return rows.length > 0 ? mapEnquiryRow(rows[0] as Record<string, unknown>) : null;
}

export async function recordAnalyticsEventAsync(
  businessId: string,
  eventType: AnalyticsEventType,
  source = "web"
): Promise<void> {
  if (!isNeonConfigured()) {
    localStore.recordAnalyticsEvent(businessId, eventType, source);
    return;
  }
  const sql = getSql();
  await sql`
    INSERT INTO public.analytics_events (business_id, event_type, source)
    VALUES (${businessId}, ${eventType}, ${source})
  `;
}

export async function getBusinessMetricsAsync(businessId: string) {
  if (!isNeonConfigured()) return localStore.getBusinessMetrics(businessId);
  const sql = getSql();

  const [evtRows, enqRows] = await Promise.all([
    sql`SELECT event_type, COUNT(*)::int AS cnt FROM public.analytics_events WHERE business_id = ${businessId} GROUP BY event_type`,
    sql`SELECT status, COUNT(*)::int AS cnt FROM public.enquiries WHERE business_id = ${businessId} GROUP BY status`,
  ]);

  const evtMap = new Map<string, number>();
  evtRows.forEach((r) => evtMap.set(String((r as Record<string, unknown>).event_type), Number((r as Record<string, unknown>).cnt)));
  let totalEnq = 0;
  let newEnq = 0;
  enqRows.forEach((r) => {
    const cnt = Number((r as Record<string, unknown>).cnt);
    totalEnq += cnt;
    if ((r as Record<string, unknown>).status === "new") newEnq = cnt;
  });

  return {
    pageViews: evtMap.get("page_view") || 0,
    qrScans: evtMap.get("qr_scan") || 0,
    callTaps: evtMap.get("call_tap") || 0,
    whatsappTaps: evtMap.get("whatsapp_tap") || 0,
    mapTaps: evtMap.get("map_tap") || 0,
    reviewTaps: evtMap.get("review_tap") || 0,
    instagramTaps: evtMap.get("instagram_tap") || 0,
    enquiriesTotal: totalEnq,
    enquiriesNew: newEnq,
  };
}

export async function exportBusinessDataAsync(businessId: string) {
  if (!isNeonConfigured()) return localStore.exportBusinessData(businessId);
  const bundle = await getBusinessByIdAsync(businessId);
  if (!bundle) return null;
  const sql = getSql();
  const [enqRows, evtRows] = await Promise.all([
    sql`SELECT * FROM public.enquiries WHERE business_id = ${businessId} ORDER BY created_at DESC`,
    sql`SELECT * FROM public.analytics_events WHERE business_id = ${businessId} ORDER BY created_at DESC LIMIT 2000`,
  ]);
  return {
    exportedAt: new Date().toISOString(),
    business: bundle.business,
    services: bundle.services,
    gallery: bundle.gallery,
    enquiries: enqRows.map((r) => mapEnquiryRow(r as Record<string, unknown>)),
    analytics: evtRows,
  };
}

export async function deleteBusinessAsync(businessId: string): Promise<boolean> {
  if (!isNeonConfigured()) return localStore.deleteBusiness(businessId);
  if (!UUID_RE.test(businessId)) return false;
  const sql = getSql();

  // Best-effort cleanup of uploaded Vercel Blob assets owned by this business
  if (isBlobConfigured()) {
    const bundle = await getBusinessByIdAsync(businessId);
    if (bundle) {
      const urls: string[] = [];
      const add = (u?: string) => {
        if (isVercelBlobUrl(u)) urls.push(u);
      };
      add(bundle.business.logoUrl);
      add(bundle.business.coverUrl);
      add(bundle.business.upiQrUrl);
      bundle.services.forEach((s) => add(s.imageUrl));
      bundle.gallery.forEach((g) => add(g.imageUrl));
      if (urls.length > 0) {
        await del(urls).catch(() => {});
      }
    }
  }

  const deleted = await sql`DELETE FROM public.businesses WHERE id = ${businessId} RETURNING id`;
  return deleted.length > 0;
}

export interface AdminBusinessSummary {
  id: string;
  slug: string;
  shortCode: string;
  nameEn: string;
  templateId: TemplateId;
  isPublished: boolean;
  ownerName: string;
  ownerEmail: string;
  leadsCount: number;
  createdAt: string;
}

export async function getAdminOverviewAsync(): Promise<{
  totalUsers: number;
  totalBusinesses: number;
  publishedBusinesses: number;
  totalLeads: number;
  businesses: AdminBusinessSummary[];
}> {
  if (!isNeonConfigured()) {
    const localBusinesses = localStore.listAllBusinesses();
    const summaries: AdminBusinessSummary[] = localBusinesses.map((b) => ({
      id: b.id,
      slug: b.slug,
      shortCode: b.shortCode,
      nameEn: b.nameEn,
      templateId: b.templateId,
      isPublished: b.isPublished,
      ownerName: "Demo Owner",
      ownerEmail: b.email || "local-demo",
      leadsCount: localStore.listEnquiries(b.id).length,
      createdAt: b.createdAt,
    }));
    return {
      totalUsers: 1,
      totalBusinesses: summaries.length,
      publishedBusinesses: summaries.filter((b) => b.isPublished).length,
      totalLeads: summaries.reduce((acc, b) => acc + b.leadsCount, 0),
      businesses: summaries,
    };
  }

  const sql = getSql();
  const [userCntRows, leadCntRows, bizRows] = await Promise.all([
    sql`SELECT COUNT(*)::int AS cnt FROM public.users`,
    sql`SELECT COUNT(*)::int AS cnt FROM public.enquiries`,
    sql`
      SELECT
        b.id,
        b.slug,
        b.short_code,
        b.name_en,
        b.template_id,
        b.is_published,
        b.created_at,
        u.name AS owner_name,
        u.email AS owner_email,
        (SELECT COUNT(*)::int FROM public.enquiries e WHERE e.business_id = b.id) AS leads_count
      FROM public.businesses b
      LEFT JOIN public.users u ON u.id = b.owner_id
      ORDER BY b.created_at DESC
    `,
  ]);

  const businesses: AdminBusinessSummary[] = bizRows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: String(row.id),
      slug: String(row.slug),
      shortCode: String(row.short_code),
      nameEn: String(row.name_en),
      templateId: (row.template_id as TemplateId) || "clinic",
      isPublished: Boolean(row.is_published),
      ownerName: String(row.owner_name || "Owner"),
      ownerEmail: String(row.owner_email || ""),
      leadsCount: Number(row.leads_count || 0),
      createdAt: String(row.created_at || ""),
    };
  });

  return {
    totalUsers: Number((userCntRows[0] as Record<string, unknown>)?.cnt || 0),
    totalBusinesses: businesses.length,
    publishedBusinesses: businesses.filter((b) => b.isPublished).length,
    totalLeads: Number((leadCntRows[0] as Record<string, unknown>)?.cnt || 0),
    businesses,
  };
}

export interface DirectoryEntry {
  business: BusinessProfile;
  serviceKeywords: string[];
}

export async function listPublishedDirectoryAsync(): Promise<DirectoryEntry[]> {
  if (!isNeonConfigured()) {
    const all = localStore.listAllBusinesses().filter((b) => b.isPublished);
    return all.map((b) => {
      const bundle = localStore.getBusinessById(b.id);
      const keywords = (bundle?.services || [])
        .filter((s) => s.isActive)
        .map((s) => `${s.nameEn} ${s.nameMl}`.trim())
        .filter(Boolean);
      return { business: b, serviceKeywords: keywords };
    });
  }

  const sql = getSql();
  const [bizRows, srvRows] = await Promise.all([
    sql`SELECT * FROM public.businesses WHERE is_published = true ORDER BY updated_at DESC`,
    sql`SELECT business_id, name_en, name_ml FROM public.services WHERE is_active = true`,
  ]);

  const srvMap = new Map<string, string[]>();
  for (const r of srvRows) {
    const row = r as Record<string, unknown>;
    const bid = String(row.business_id);
    const list = srvMap.get(bid) || [];
    const text = `${String(row.name_en || "")} ${String(row.name_ml || "")}`.trim();
    if (text) list.push(text);
    srvMap.set(bid, list);
  }

  return bizRows.map((r) => {
    const business = mapBusinessRow(r as Record<string, unknown>);
    return {
      business,
      serviceKeywords: srvMap.get(business.id) || [],
    };
  });
}

/**
 * Seeds the 3 Thrissur demo profiles into Neon Postgres for a signed-in owner.
 */
export async function seedDemoProfilesForUserAsync(ownerId: string): Promise<number> {
  if (!isNeonConfigured()) return 0;
  const sql = getSql();
  const seed = createSeedStore();
  let created = 0;

  for (const demoBiz of seed.businesses) {
    const slug = (await isSlugAvailableAsync(demoBiz.slug))
      ? demoBiz.slug
      : `${demoBiz.slug}-${localStore.generateShortCode().slice(0, 4)}`;
    let shortCode = demoBiz.shortCode;
    if (await getBusinessByShortCodeAsync(shortCode)) {
      shortCode = localStore.generateShortCode();
    }

    const bizRows = await sql`
      INSERT INTO public.businesses (
        owner_id, slug, short_code, template_id, default_lang,
        name_en, name_ml, tagline_en, tagline_ml, about_en, about_ml,
        category, phone, whatsapp, email, instagram_url, catalog_url,
        address_en, address_ml, maps_url, google_review_url,
        logo_url, cover_url, upi_id, upi_qr_url,
        hours, hours_note_en, hours_note_ml, template_config, theme_color, is_published
      ) VALUES (
        ${ownerId}, ${slug}, ${shortCode}, ${demoBiz.templateId}, ${demoBiz.defaultLang},
        ${demoBiz.nameEn}, ${demoBiz.nameMl}, ${demoBiz.taglineEn}, ${demoBiz.taglineMl}, ${demoBiz.aboutEn}, ${demoBiz.aboutMl},
        ${demoBiz.category}, ${demoBiz.phone}, ${demoBiz.whatsapp}, ${demoBiz.email}, ${demoBiz.instagramUrl}, ${demoBiz.catalogUrl},
        ${demoBiz.addressEn}, ${demoBiz.addressMl}, ${demoBiz.mapsUrl}, ${demoBiz.googleReviewUrl},
        ${demoBiz.logoUrl}, ${demoBiz.coverUrl}, ${demoBiz.upiId}, ${demoBiz.upiQrUrl},
        ${JSON.stringify(demoBiz.hours)}::jsonb, ${demoBiz.hoursNoteEn}, ${demoBiz.hoursNoteMl}, ${JSON.stringify(demoBiz.templateConfig)}::jsonb, ${demoBiz.themeColor}, true
      )
      RETURNING id
    `;
    const bizId = String((bizRows[0] as Record<string, unknown>).id);
    created += 1;

    await sql`
      INSERT INTO public.qr_codes (short_code, business_id, target_type, is_active)
      VALUES (${shortCode}, ${bizId}, 'profile', true)
    `;

    for (const [idx, s] of seed.services.filter((x) => x.businessId === demoBiz.id).entries()) {
      await sql`
        INSERT INTO public.services (
          business_id, name_en, name_ml, description_en, description_ml,
          price_inr, ask_for_quote, image_url, sort_order, is_active
        ) VALUES (
          ${bizId}, ${s.nameEn}, ${s.nameMl}, ${s.descriptionEn}, ${s.descriptionMl},
          ${s.priceInr}, ${s.askForQuote}, ${s.imageUrl}, ${idx}, ${s.isActive}
        )
      `;
    }

    for (const [idx, g] of seed.gallery.filter((x) => x.businessId === demoBiz.id).entries()) {
      await sql`
        INSERT INTO public.gallery_photos (
          business_id, image_url, caption_en, caption_ml, tag, sort_order
        ) VALUES (
          ${bizId}, ${g.imageUrl}, ${g.captionEn}, ${g.captionMl}, ${g.tag}, ${idx}
        )
      `;
    }

    for (const e of seed.enquiries.filter((x) => x.businessId === demoBiz.id)) {
      await sql`
        INSERT INTO public.enquiries (
          business_id, customer_name, customer_phone, service_id, service_name,
          preferred_slot, message, status, notes, source
        ) VALUES (
          ${bizId}, ${e.customerName}, ${e.customerPhone}, ${null}, ${e.serviceName},
          ${e.preferredSlot}, ${e.message}, ${e.status}, ${e.notes}, ${e.source}
        )
      `;
    }
  }

  return created;
}
