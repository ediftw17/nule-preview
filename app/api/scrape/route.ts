import { NextRequest, NextResponse } from "next/server";

// --- Types ---

interface DnaHub {
  name: string;
  category: string;
  tagline: string;
  phone: string;
  address: string;
  website: string;
  rating: number;
  reviewCount: number;
  hours: Record<string, { open: string; close: string } | null>;
  reviews: Array<{ rating: number; text: string; author: string }>;
  photos: string[];
  services: Array<{ name: string; description: string }>;
}

// --- Unsplash photo mapping by category ---

const CATEGORY_PHOTOS: Record<string, string[]> = {
  hvac: [
    "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1631545806609-e5b3ae225f4e?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1613685703305-70d41fb3e1e5?w=400&h=400&fit=crop",
  ],
  dental: [
    "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1571772996211-2f02c9727629?w=400&h=400&fit=crop",
  ],
  plumbing: [
    "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=400&fit=crop",
  ],
  law: [
    "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1450101499163-c8848e66ad76?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1521791055366-0d553872125f?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1436450412740-6b988f486c6b?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?w=400&h=400&fit=crop",
  ],
  restaurant: [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=400&h=400&fit=crop",
  ],
  default: [
    "https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1497215842964-222b430dc094?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1573497620053-ea5300f94f21?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=400&fit=crop",
  ],
};

// --- Helpers ---

function detectCategoryKey(text: string): string {
  const lower = text.toLowerCase();
  if (/hvac|air.?condition|heating|cooling|furnace|ac\s/.test(lower)) return "hvac";
  if (/dental|dentist|teeth|orthodont|oral/.test(lower)) return "dental";
  if (/plumb|drain|pipe|sewer|water.?heater/.test(lower)) return "plumbing";
  if (/law|attorney|legal|lawyer|firm/.test(lower)) return "law";
  if (/restaurant|cafe|bistro|diner|food|pizza|sushi|grill|bar\b/.test(lower)) return "restaurant";
  return "default";
}

function getPhotosForCategory(categoryText: string): string[] {
  const key = detectCategoryKey(categoryText);
  return CATEGORY_PHOTOS[key] || CATEGORY_PHOTOS.default;
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

// --- Extraction from JSON-LD ---

interface JsonLdData {
  "@type"?: string | string[];
  name?: string;
  telephone?: string;
  description?: string;
  address?: string | { streetAddress?: string; addressLocality?: string; addressRegion?: string; postalCode?: string };
  aggregateRating?: { ratingValue?: number | string; reviewCount?: number | string; bestRating?: number | string };
  review?: Array<{ reviewRating?: { ratingValue?: number | string }; reviewBody?: string; author?: string | { name?: string } }>;
  openingHoursSpecification?: Array<{ dayOfWeek?: string | string[]; opens?: string; closes?: string }>;
  openingHours?: string[];
  priceRange?: string;
  servesCuisine?: string | string[];
  [key: string]: unknown;
}

function parseJsonLd(html: string): JsonLdData | null {
  // Extract all JSON-LD blocks
  const regex = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  const blocks: JsonLdData[] = [];

  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      // Could be an array or single object
      if (Array.isArray(parsed)) {
        blocks.push(...parsed);
      } else if (parsed["@graph"]) {
        blocks.push(...(parsed["@graph"] as JsonLdData[]));
      } else {
        blocks.push(parsed);
      }
    } catch {
      // skip invalid JSON-LD
    }
  }

  // Prefer LocalBusiness, Organization, or anything with a name
  const businessTypes = ["LocalBusiness", "Organization", "Restaurant", "Store", "MedicalBusiness",
    "LegalService", "Dentist", "Plumber", "HVACBusiness", "ProfessionalService",
    "HomeAndConstructionBusiness", "HealthAndBeautyBusiness", "AutomotiveBusiness"];

  for (const block of blocks) {
    const types = Array.isArray(block["@type"]) ? block["@type"] : [block["@type"]];
    if (types.some(t => businessTypes.some(bt => t?.includes(bt)))) {
      return block;
    }
  }

  // Fallback: first block with a name
  for (const block of blocks) {
    if (block.name) return block;
  }

  return blocks[0] || null;
}

function formatAddress(addr: JsonLdData["address"]): string {
  if (!addr) return "";
  if (typeof addr === "string") return cleanText(addr);
  const parts = [addr.streetAddress, addr.addressLocality, addr.addressRegion, addr.postalCode].filter(Boolean);
  return cleanText(parts.join(", "));
}

function parseLdHours(spec: JsonLdData["openingHoursSpecification"]): Record<string, { open: string; close: string } | null> {
  const days: Record<string, { open: string; close: string } | null> = {
    monday: null, tuesday: null, wednesday: null, thursday: null,
    friday: null, saturday: null, sunday: null,
  };

  if (!spec || !Array.isArray(spec)) return days;

  const dayMap: Record<string, string> = {
    monday: "monday", tuesday: "tuesday", wednesday: "wednesday",
    thursday: "thursday", friday: "friday", saturday: "saturday", sunday: "sunday",
    mo: "monday", tu: "tuesday", we: "wednesday", th: "thursday",
    fr: "friday", sa: "saturday", su: "sunday",
  };

  for (const entry of spec) {
    const dayList = Array.isArray(entry.dayOfWeek) ? entry.dayOfWeek : [entry.dayOfWeek];
    for (const d of dayList) {
      if (!d) continue;
      const key = dayMap[d.toLowerCase().replace(/https?:\/\/schema\.org\//, "").toLowerCase()] ||
                  dayMap[d.toLowerCase().slice(0, 2)];
      if (key && entry.opens && entry.closes) {
        days[key] = { open: formatTime(entry.opens), close: formatTime(entry.closes) };
      }
    }
  }

  return days;
}

function formatTime(t: string): string {
  // Convert "08:00" or "08:00:00" to "8:00 AM"
  const match = t.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return t;
  let h = parseInt(match[1]);
  const m = match[2];
  const ampm = h >= 12 ? "PM" : "AM";
  if (h > 12) h -= 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}

// --- Extraction from HTML meta tags / OG tags ---

function extractMeta(html: string, name: string): string {
  // Try property= first, then name=
  const patterns = [
    new RegExp(`<meta[^>]*(?:property|name)\\s*=\\s*["']${name}["'][^>]*content\\s*=\\s*["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]*content\\s*=\\s*["']([^"']+)["'][^>]*(?:property|name)\\s*=\\s*["']${name}["']`, "i"),
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m) return cleanText(m[1]);
  }
  return "";
}

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return m ? cleanText(m[1]) : "";
}

// --- Phone extraction ---

function extractPhone(html: string): string {
  // Schema.org telephone itemprop
  const itemPropMatch = html.match(/itemprop\s*=\s*["']telephone["'][^>]*>([^<]+)</i);
  if (itemPropMatch) return cleanText(itemPropMatch[1]);

  // href="tel:..."
  const telMatch = html.match(/href\s*=\s*["']tel:([^"']+)["']/i);
  if (telMatch) return formatPhoneNumber(telMatch[1]);

  // US phone patterns in body text
  const bodyMatch = html.match(/(?:\+?1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  if (bodyMatch) return formatPhoneNumber(bodyMatch[0]);

  return "";
}

function formatPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits[0] === "1") {
    return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw.trim();
}

// --- Address extraction ---

function extractAddress(html: string): string {
  // itemprop="address"
  const itemMatch = html.match(/itemprop\s*=\s*["']address["'][^>]*>([^<]+)</i);
  if (itemMatch) return cleanText(itemMatch[1]);

  // Look for a US address pattern
  const addrMatch = html.match(/\d{1,5}\s+[\w\s.]+(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Ln|Lane|Way|Ct|Court|Pl|Place)[.,\s]+[\w\s]+,\s*[A-Z]{2}\s+\d{5}/i);
  if (addrMatch) return cleanText(addrMatch[0]);

  return "";
}

// --- Services guess from category ---

function guessServices(category: string, name: string): Array<{ name: string; description: string }> {
  const catKey = detectCategoryKey(category + " " + name);
  const serviceMap: Record<string, Array<{ name: string; description: string }>> = {
    hvac: [
      { name: "AC Repair & Installation", description: "Emergency and scheduled service for all makes and models" },
      { name: "Heating Systems", description: "Furnace repair, heat pump installation, and winter prep" },
      { name: "Duct Cleaning", description: "Full duct inspection and professional cleaning" },
      { name: "Maintenance Plans", description: "Seasonal tune-ups and priority service membership" },
    ],
    dental: [
      { name: "General Dentistry", description: "Cleanings, exams, fillings, and preventive care" },
      { name: "Cosmetic Dentistry", description: "Whitening, veneers, and smile makeovers" },
      { name: "Orthodontics", description: "Braces, Invisalign, and alignment correction" },
      { name: "Emergency Care", description: "Same-day appointments for dental emergencies" },
    ],
    plumbing: [
      { name: "Drain Cleaning", description: "Professional unclogging and maintenance" },
      { name: "Pipe Repair", description: "Leak detection, repair, and repiping" },
      { name: "Water Heater Service", description: "Installation, repair, and replacement" },
      { name: "Emergency Plumbing", description: "24/7 emergency service available" },
    ],
    law: [
      { name: "Consultation", description: "Free initial case evaluation and legal advice" },
      { name: "Litigation", description: "Aggressive representation in court proceedings" },
      { name: "Contract Review", description: "Draft, review, and negotiate legal agreements" },
      { name: "Legal Strategy", description: "Custom legal plans tailored to your situation" },
    ],
    restaurant: [
      { name: "Dine-In", description: "Full-service dining experience" },
      { name: "Takeout & Delivery", description: "Order online or call ahead" },
      { name: "Catering", description: "Events and party catering available" },
      { name: "Private Events", description: "Book our space for your next celebration" },
    ],
    default: [
      { name: "Consultation", description: "Free initial consultation" },
      { name: "Core Services", description: "Our primary service offerings" },
      { name: "Premium Solutions", description: "Advanced solutions for complex needs" },
      { name: "Support & Maintenance", description: "Ongoing support and service plans" },
    ],
  };
  return serviceMap[catKey] || serviceMap.default;
}

function generateTagline(name: string, category: string): string {
  const catKey = detectCategoryKey(category + " " + name);
  const taglines: Record<string, string> = {
    hvac: "Your Comfort, Our Priority",
    dental: "Your Smile, Our Passion",
    plumbing: "Reliable Service, Every Time",
    law: "Your Rights, Our Fight",
    restaurant: "A Taste You'll Remember",
    default: "Quality Service You Can Trust",
  };
  return taglines[catKey] || taglines.default;
}

// --- Main scrape function ---

async function scrapeWebsite(url: string): Promise<DnaHub> {
  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
  const domain = extractDomain(url);

  let html = "";
  try {
    const res = await fetch(normalizedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; NuleBot/1.0; +https://nule.io)",
        "Accept": "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    html = await res.text();
  } catch {
    // Fetch failed - return defaults based on domain name
    return buildFallbackHub(domain, normalizedUrl);
  }

  // 1. Parse JSON-LD (most reliable)
  const ld = parseJsonLd(html);

  // 2. Extract business name
  let name = ld?.name || "";
  if (!name) name = extractMeta(html, "og:site_name") || extractMeta(html, "og:title") || "";
  if (!name) {
    const title = extractTitle(html);
    // Strip common suffixes like " | Home" or " - Official Site"
    name = title.replace(/\s*[|\-]\s*(Home|Official|Website|Site|Welcome).*$/i, "").trim();
  }
  if (!name) name = domain.split(".")[0].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  // 3. Extract category
  const ldType = ld?.["@type"];
  let category = "";
  if (ldType) {
    const types = Array.isArray(ldType) ? ldType : [ldType];
    // Use the most specific type
    category = types.find(t => t !== "Organization" && t !== "WebSite" && t !== "WebPage") || types[0] || "";
    // CamelCase to spaced
    category = category.replace(/([a-z])([A-Z])/g, "$1 $2");
  }
  if (!category) {
    const desc = extractMeta(html, "description") || extractMeta(html, "og:description") || "";
    // Try to infer category from description keywords
    const catKey = detectCategoryKey(desc + " " + name);
    const catLabels: Record<string, string> = {
      hvac: "HVAC Contractor", dental: "Dental Practice", plumbing: "Plumbing Service",
      law: "Law Firm", restaurant: "Restaurant", default: "Local Business",
    };
    category = catLabels[catKey] || "Local Business";
  }

  // 4. Extract phone
  let phone = ld?.telephone || "";
  if (typeof phone === "string" && phone) phone = formatPhoneNumber(phone);
  if (!phone) phone = extractPhone(html);

  // 5. Extract address
  let address = formatAddress(ld?.address);
  if (!address) address = extractAddress(html);

  // 6. Rating & reviews
  let rating = 0;
  let reviewCount = 0;
  if (ld?.aggregateRating) {
    rating = parseFloat(String(ld.aggregateRating.ratingValue || 0));
    reviewCount = parseInt(String(ld.aggregateRating.reviewCount || 0));
  }

  // 7. Reviews
  const reviews: DnaHub["reviews"] = [];
  if (ld?.review && Array.isArray(ld.review)) {
    for (const r of ld.review.slice(0, 3)) {
      const authorRaw = r.author;
      const authorName = typeof authorRaw === "string" ? authorRaw : authorRaw?.name || "Customer";
      reviews.push({
        rating: parseInt(String(r.reviewRating?.ratingValue || 5)),
        text: cleanText(r.reviewBody || ""),
        author: authorName,
      });
    }
  }

  // 8. Hours
  let hours = parseLdHours(ld?.openingHoursSpecification);
  // If all null, check openingHours shorthand
  if (ld?.openingHours && Object.values(hours).every(v => v === null)) {
    // openingHours like ["Mo-Fr 09:00-17:00", "Sa 10:00-14:00"]
    const dayAbbrs: Record<string, string> = {
      mo: "monday", tu: "tuesday", we: "wednesday", th: "thursday",
      fr: "friday", sa: "saturday", su: "sunday",
    };
    for (const entry of (Array.isArray(ld.openingHours) ? ld.openingHours : [ld.openingHours])) {
      const m = String(entry).match(/^([A-Za-z]{2})(?:-([A-Za-z]{2}))?\s+(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/);
      if (!m) continue;
      const startDay = dayAbbrs[m[1].toLowerCase()];
      const endDay = m[2] ? dayAbbrs[m[2].toLowerCase()] : startDay;
      if (!startDay) continue;
      const dayOrder = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
      const si = dayOrder.indexOf(startDay);
      const ei = dayOrder.indexOf(endDay || startDay);
      for (let i = si; i <= ei; i++) {
        hours[dayOrder[i]] = { open: formatTime(m[3]), close: formatTime(m[4]) };
      }
    }
  }

  // 9. Services & tagline
  const services = guessServices(category, name);
  const tagline = generateTagline(name, category);

  // 10. Photos
  const photos = getPhotosForCategory(category + " " + name);

  return {
    name,
    category,
    tagline,
    phone,
    address,
    website: domain,
    rating,
    reviewCount,
    hours,
    reviews,
    photos,
    services,
  };
}

function buildFallbackHub(domain: string, url: string): DnaHub {
  const name = domain.split(".")[0].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  return {
    name,
    category: "Local Business",
    tagline: "Quality Service You Can Trust",
    phone: "",
    address: "",
    website: domain,
    rating: 0,
    reviewCount: 0,
    hours: {
      monday: { open: "9:00 AM", close: "5:00 PM" },
      tuesday: { open: "9:00 AM", close: "5:00 PM" },
      wednesday: { open: "9:00 AM", close: "5:00 PM" },
      thursday: { open: "9:00 AM", close: "5:00 PM" },
      friday: { open: "9:00 AM", close: "5:00 PM" },
      saturday: null,
      sunday: null,
    },
    reviews: [],
    photos: CATEGORY_PHOTOS.default,
    services: guessServices("default", name),
  };
}

// --- Route handler ---

const PIPELINE_STAGES = [
  "Fetching website...",
  "Extracting business data...",
  "Pulling reviews & ratings...",
  "Gathering photos...",
  "Identifying services...",
  "Finalizing your profile...",
];

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const dnaHub = await scrapeWebsite(url);

    return NextResponse.json({
      dnaHub,
      stages: PIPELINE_STAGES,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Scraping failed: ${message}` },
      { status: 500 }
    );
  }
}
