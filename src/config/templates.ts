import type { Lang, TemplateConfig, TemplateId } from "@/types/profile";

export interface TemplateDefinition {
  id: TemplateId;
  nameEn: string;
  nameMl: string;
  shortEn: string;
  shortMl: string;
  examplesEn: string;
  examplesMl: string;
  highlightsEn: string[];
  highlightsMl: string[];
  defaultAccent: string;
  badgeEn: string;
  badgeMl: string;
  primaryCtaEn: string;
  primaryCtaMl: string;
  demoSlug: string;
  sectionOrder: Array<
    | "offer_banner"
    | "review_booster"
    | "social_links"
    | "doctor_bar"
    | "appointment_cta"
    | "quote_cta"
    | "portfolio"
    | "services"
    | "about"
    | "hours"
    | "upi"
    | "enquiry"
    | "review_footer"
  >;
}

export const TEMPLATE_DEFINITIONS: Record<TemplateId, TemplateDefinition> = {
  clinic: {
    id: "clinic",
    nameEn: "Clinics & Healthcare",
    nameMl: "ക്ലിനിക്കുകളും ഡോക്ടർമാരും",
    shortEn: "Consultation timings, appointment requests, Google reviews & UPI QR.",
    shortMl: "പരിശോധനാ സമയവും അപ്പോയിന്റ്മെന്റ് ബുക്കിംഗും റിവ്യൂ ലിങ്കും യുപിഐ ക്യുആറും.",
    examplesEn: "Dental, Skin, Ayurveda, Diagnostics, Independent Doctors",
    examplesMl: "ഡെന്റൽ, സ്കിൻ, ആയുർവേദ, ഡയഗ്നോസ്റ്റിക്സ്, ഡോക്ടർമാർ",
    highlightsEn: [
      "Doctor & specialization header",
      "Preferred-slot appointment request",
      "Consultation hours & Google review link",
    ],
    highlightsMl: [
      "ഡോക്ടറുടെയും വിഭാഗത്തിന്റെയും വിവരങ്ങൾ",
      "സമയം തിരഞ്ഞെടുത്തുള്ള അപ്പോയിന്റ്മെന്റ് അഭ്യർത്ഥന",
      "പ്രവർത്തന സമയവും ഗൂഗിൾ റിവ്യൂ ലിങ്കും",
    ],
    defaultAccent: "#0f766e",
    badgeEn: "Template 1 · Pilot Vertical",
    badgeMl: "ടെംപ്ലേറ്റ് 1 · പൈലറ്റ് വിഭാഗം",
    primaryCtaEn: "Book Appointment",
    primaryCtaMl: "അപ്പോയിന്റ്മെന്റ് എടുക്കുക",
    demoSlug: "dr-menon-dental",
    sectionOrder: [
      "doctor_bar",
      "appointment_cta",
      "services",
      "hours",
      "about",
      "portfolio",
      "upi",
      "enquiry",
      "review_footer",
    ],
  },
  service_msme: {
    id: "service_msme",
    nameEn: "Local Service & Trade MSMEs",
    nameMl: "സേവനങ്ങളും ട്രേഡ് ബിസിനസുകളും",
    shortEn: "Photo portfolio, instant WhatsApp quote estimator & UPI advance QR.",
    shortMl: "ഫോട്ടോ പോർട്ട്ഫോളിയോ, വാട്സ്ആപ്പ് ക്വോട്ട്, യുപിഐ ക്യുആർ.",
    examplesEn: "Interior Designers, AC/Appliance Repair, Event Planners, Photographers",
    examplesMl: "ഇന്റീരിയർ ഡിസൈനർമാർ, എസി റിപ്പയർ, ഇവന്റ് പ്ലാനർമാർ, ഫോട്ടോഗ്രാഫർമാർ",
    highlightsEn: [
      "Photo portfolio showcase with lightbox",
      "Instant prefilled WhatsApp quote button",
      "UPI QR for easy advance or bill payment",
    ],
    highlightsMl: [
      "വലിയ ഫോട്ടോ പോർട്ട്ഫോളിയോ ഗാലറി",
      "ഒറ്റ ടാപ്പിൽ വാട്സ്ആപ്പ് ക്വോട്ട് അഭ്യർത്ഥന",
      "അഡ്വാൻസ്/ബിൽ പേയ്മെന്റിന് യുപിഐ ക്യുആർ",
    ],
    defaultAccent: "#4338ca",
    badgeEn: "Template 2 · Portfolio + Quote",
    badgeMl: "ടെംപ്ലേറ്റ് 2 · പോർട്ട്ഫോളിയോ + ക്വോട്ട്",
    primaryCtaEn: "Get Instant Quote",
    primaryCtaMl: "ഉടൻ ക്വോട്ട് നേടുക",
    demoSlug: "malabar-interiors",
    sectionOrder: [
      "quote_cta",
      "portfolio",
      "services",
      "about",
      "upi",
      "hours",
      "enquiry",
      "review_footer",
    ],
  },
  retail_cafe_salon: {
    id: "retail_cafe_salon",
    nameEn: "Retail, Cafes & Salons",
    nameMl: "കടകൾ, കഫേകൾ, സലൂണുകൾ",
    shortEn: "1-tap Google review booster, Instagram/catalog links & festival offer banner.",
    shortMl: "ഗൂഗിൾ റിവ്യൂ ബൂസ്റ്റർ, ഇൻസ്റ്റാഗ്രാം/കാറ്റലോഗ് ലിങ്ക്, ഫെസ്റ്റിവൽ ഓഫർ ബാനർ.",
    examplesEn: "Cafes, Bakeries, Boutiques, Beauty Salons, Local Retail",
    examplesMl: "കഫേകൾ, ബേക്കറികൾ, ബുട്ടീക്കുകൾ, സലൂണുകൾ, കടകൾ",
    highlightsEn: [
      "Festival offer banner (Onam/Vishu/Xmas)",
      "Prominent 1-tap Google Review Booster",
      "Instagram & full catalog link cards",
    ],
    highlightsMl: [
      "ഫെസ്റ്റിവൽ ഓഫർ ബാനർ (ഓണം/വിഷു/ക്രിസ്മസ്)",
      "1-ടാപ്പ് ഗൂഗിൾ റിവ്യൂ ബൂസ്റ്റർ",
      "ഇൻസ്റ്റാഗ്രാം & കാറ്റലോഗ് ലിങ്കുകൾ",
    ],
    defaultAccent: "#b45309",
    badgeEn: "Template 3 · Reviews + Offers",
    badgeMl: "ടെംപ്ലേറ്റ് 3 · റിവ്യൂ + ഓഫർ",
    primaryCtaEn: "Claim Offer",
    primaryCtaMl: "ഓഫർ നേടുക",
    demoSlug: "round-roast-cafe",
    sectionOrder: [
      "offer_banner",
      "review_booster",
      "social_links",
      "services",
      "portfolio",
      "about",
      "hours",
      "upi",
      "enquiry",
    ],
  },
};

export const TEMPLATE_LIST: TemplateDefinition[] = [
  TEMPLATE_DEFINITIONS.clinic,
  TEMPLATE_DEFINITIONS.service_msme,
  TEMPLATE_DEFINITIONS.retail_cafe_salon,
];

export function createDefaultTemplateConfig(): TemplateConfig {
  return {
    clinic: {
      doctorName: "",
      specializationEn: "",
      specializationMl: "",
      registrationNote: "",
      slotOptions: ["Morning (9:30–12:30)", "Afternoon (2:00–5:00)", "Evening (5:00–8:00)"],
      emergencyDisclaimer: true,
    },
    service_msme: {
      serviceAreasEn: "Thrissur & nearby towns",
      serviceAreasMl: "തൃശ്ശൂരും പരിസര പ്രദേശങ്ങളും",
      quotePromptEn: "Share your location, project type & preferred date for a quick estimate.",
      quotePromptMl: "വേഗത്തിലുള്ള എസ്റ്റിമേറ്റിനായി സ്ഥലവും ആവശ്യമായ സേവനവും അറിയിക്കുക.",
      yearsExperience: "",
      showPortfolioFirst: true,
      defaultAskForQuote: true,
    },
    retail_cafe_salon: {
      offerBanner: {
        enabled: true,
        badgeEn: "FESTIVAL SPECIAL",
        badgeMl: "ഫെസ്റ്റിവൽ ഓഫർ",
        titleEn: "Flat 15% off on your next visit",
        titleMl: "അടുത്ത സന്ദർശനത്തിൽ 15% ഇളവ്",
        subtitleEn: "Show this page at the counter or claim on WhatsApp.",
        subtitleMl: "കൗണ്ടറിൽ ഈ പേജ് കാണിക്കുക അല്ലെങ്കിൽ വാട്സ്ആപ്പിൽ ബുക്ക് ചെയ്യുക.",
        code: "THRISSUR15",
        validUntil: "",
        whatsappText: "Hi! I saw your festival offer on your page and would like to claim it.",
      },
      highlightReviewBooster: true,
      showInstagramCard: true,
      reviewIncentiveNoteEn: "Loved your experience? A 10-second Google review helps our local business grow.",
      reviewIncentiveNoteMl: "സേവനം ഇഷ്ടപ്പെട്ടോ? ഒരു ചെറിയ ഗൂഗിൾ റിവ്യൂ ഞങ്ങളെ വളരെയധികം സഹായിക്കും.",
      onlineStore: {
        enabled: false,
        headlineEn: "Order from our Social Store",
        headlineMl: "സോഷ്യൽ മീഡിയ സ്റ്റോറിൽ നിന്ന് ഓർഡർ ചെയ്യൂ",
        deliveryNoteEn: "All-Kerala delivery · Message us on WhatsApp to confirm size, stock & delivery.",
        deliveryNoteMl: "കേരളമെമ്പാടും ഡെലിവറി · സൈസ്, സ്റ്റോക്ക്, ഡെലിവറി വിവരങ്ങൾ വാട്സ്ആപ്പിൽ ഉറപ്പാക്കാം.",
        acceptCod: true,
        acceptUpi: true,
        facebookUrl: "",
        youtubeUrl: "",
      },
    },
  };
}

export function pickLocalized(en: string | undefined, ml: string | undefined, lang: Lang): string {
  if (lang === "ml") return (ml && ml.trim()) || (en && en.trim()) || "";
  return (en && en.trim()) || (ml && ml.trim()) || "";
}
