import { NextRequest, NextResponse } from "next/server";

export interface SearchResult {
  id: string;
  name: string;
  niche: string;
  phone: string;
  address: string;
  website: string;
  rating: number;
  reviewCount: number;
  services: string[];
  pitchAngle: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const FIRECRAWL_KEY = process.env.FIRECRAWL_API_KEY || "";

// Franchises / national chains — skip, they have corporate web teams
const FRANCHISE_NAMES = [
  "trane", "carrier", "lennox", "rheem", "goodman", "york", "daikin",
  "service experts", "serviceexperts", "ars rescue rooter",
  "one hour heating", "mr. rooter", "mr rooter", "roto-rooter", "roto rooter",
  "benjamin franklin plumbing", "rescue rooter", "horizon services",
  "aspen dental", "heartland dental", "pacific dental", "comfort dental",
  "morgan & morgan", "the barnes firm",
  "home depot", "lowe's", "sears", "jiffy lube", "meineke", "midas",
  "terminix", "orkin", "truly nolen",
];

function isFranchise(name: string): boolean {
  const lower = name.toLowerCase();
  return FRANCHISE_NAMES.some(f => lower.includes(f));
}

// Google Maps search query by niche
const NICHE_MAP_QUERIES: Record<string, string> = {
  hvac: "hvac contractor",
  dental: "dentist",
  plumbing: "plumber",
  law: "lawyer",
  auto: "auto repair shop",
  roofing: "roofing contractor",
  landscaping: "landscaping company",
  electrical: "electrician",
  "pest control": "pest control",
  chiropractic: "chiropractor",
};

function parseGoogleMapsMarkdown(markdown: string, niche: string): SearchResult[] {
  const results: SearchResult[] = [];
  const seen = new Set<string>();

  // Google Maps markdown structure per business:
  // Line 0: [Business Name](https://www.google.com/maps/place/...)
  // Line 2: Business Name (repeated)
  // Line 4: 4.9 (rating)
  // Line 6: Category·Address  OR  just Category
  // Line 8: Hours·(xxx) xxx-xxxx
  // Line 10: [icon\\ (website link start)
  // Line 11: Website](http://...)
  const lines = markdown.split("\n");

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();

    const nameMatch = line.match(/^\[([^\]]+)\]\(https:\/\/www\.google\.com\/maps\/place\//);
    if (!nameMatch) {
      i++;
      continue;
    }

    const name = nameMatch[1].trim();
    if (!name || isFranchise(name)) {
      i++;
      continue;
    }

    const id = slugify(name);
    if (!id || seen.has(id)) {
      i++;
      continue;
    }

    // Scan next 16 lines for this business's data
    const blockLines = lines.slice(i + 1, i + 16);
    const block = blockLines.join("\n");

    // Rating: standalone line with just a number like "4.9"
    let rating = 0;
    for (const bl of blockLines) {
      const trimmed = bl.trim();
      if (/^\d\.\d$/.test(trimmed)) {
        rating = parseFloat(trimmed);
        break;
      }
    }

    // Phone: (xxx) xxx-xxxx anywhere in the block
    const phoneMatch = block.match(/\((\d{3})\)\s*(\d{3})-(\d{4})/);
    const phone = phoneMatch ? `(${phoneMatch[1]}) ${phoneMatch[2]}-${phoneMatch[3]}` : "";

    // Address: on the category line after · (but NOT if it's a phone number)
    let address = "";
    for (const bl of blockLines) {
      const trimmed = bl.trim();
      const parts = trimmed.split("·");
      if (parts.length >= 2) {
        const afterDot = parts.slice(1).join("·").trim();
        // If it's not a phone number or hours info, it's an address
        if (afterDot && !/^\(\d{3}\)/.test(afterDot) && !/^(Open|Closed|Opens)/.test(afterDot)) {
          address = afterDot;
          break;
        }
      }
    }

    // Website: line containing "Website](http" — URL is between ]( and )
    let website = "";
    for (const bl of blockLines) {
      const wsMatch = bl.match(/Website\]\((https?:\/\/[^)]+)\)/);
      if (wsMatch) {
        website = wsMatch[1]
          .replace(/^https?:\/\/(?:www\.)?/, "")
          .replace(/\/$/, "")
          .split("?")[0]; // strip tracking params
        break;
      }
    }

    // Skip Facebook-only "websites" — not a real business site
    if (website.startsWith("facebook.com") || website.startsWith("sites.google.com")) {
      website = "";
    }

    seen.add(id);

    results.push({
      id,
      name,
      niche,
      phone,
      address,
      website,
      rating,
      reviewCount: 0,
      services: [],
      pitchAngle: website
        ? `Has website at ${website} — evaluate for redesign.`
        : "No website found — greenfield build opportunity.",
    });

    i += 5;
  }

  return results;
}

// Quick-evaluate a business website for redesign viability
async function evaluateSite(url: string): Promise<{ viable: boolean; pitchAngle: string }> {
  if (!url) return { viable: true, pitchAngle: "No website — greenfield build." };

  const fullUrl = url.startsWith("http") ? url : `https://${url}`;

  try {
    const start = Date.now();
    const res = await fetch(fullUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; NuleBot/1.0; +https://nule.io)",
        Accept: "text/html",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });

    const loadTime = Date.now() - start;
    const html = await res.text();
    const size = html.length;
    const lower = html.toLowerCase();

    const signals: string[] = [];
    let score = 0; // higher = more outdated = better prospect

    // Tech debt signals
    const hasJquery = /jquery/i.test(html);
    const hasWordpress = /wp-content|wordpress/i.test(html);
    const hasWix = /wix\.com|wixstatic/i.test(html);
    const hasSquarespace = /squarespace/i.test(html);
    const hasWeebly = /weebly/i.test(html);
    const hasGoDaddy = /godaddy|secureserver/i.test(html);
    const hasBootstrap3 = /bootstrap\/3\.|bootstrap\.min\.css.*3\./i.test(html);
    const hasFlash = /<embed[^>]*flash|\.swf/i.test(html);
    const hasTableLayout = (html.match(/<table/gi) || []).length > 3;
    const hasViewport = /meta[^>]*viewport/i.test(html);
    const hasHttpsIssues = fullUrl.startsWith("http://");
    const hasModernFramework = /react|next|vue|nuxt|svelte|angular|tailwind/i.test(html);

    // Old WordPress themes
    if (hasWordpress) {
      const themeMatch = html.match(/wp-content\/themes\/([^/]+)/);
      const theme = themeMatch ? themeMatch[1] : "";
      const oldThemes = ["flavor", "flavor-developer", "flavor-developer-developer", "flavor-developer", "flavor_developer", "flavor-developer-developer", "flavor-developer", "flavor_developer", "flavor-developer", "flavor_developer", "flavor-developer", "flavor_developer"];
      if (oldThemes.includes(theme)) score += 3;
      signals.push("WordPress");
      score += 1;
    }
    if (hasJquery && !hasModernFramework) { signals.push("jQuery (no modern framework)"); score += 2; }
    if (hasBootstrap3) { signals.push("Bootstrap 3 (outdated)"); score += 2; }
    if (hasFlash) { signals.push("Flash content"); score += 4; }
    if (hasTableLayout) { signals.push("table-based layout"); score += 3; }
    if (!hasViewport) { signals.push("no mobile viewport"); score += 3; }
    if (hasHttpsIssues) { signals.push("HTTP only (no HTTPS)"); score += 2; }
    if (hasWix) { signals.push("Wix builder"); score += 1; }
    if (hasSquarespace) { signals.push("Squarespace"); score += 1; }
    if (hasWeebly) { signals.push("Weebly"); score += 2; }
    if (hasGoDaddy) { signals.push("GoDaddy builder"); score += 2; }

    // Performance signals
    if (loadTime > 3000) { signals.push(`slow load (${(loadTime / 1000).toFixed(1)}s)`); score += 2; }
    if (size > 500000) { signals.push(`bloated (${Math.round(size / 1024)}KB)`); score += 1; }

    // CSS age indicators
    const inlineStyleCount = (html.match(/style="/gi) || []).length;
    if (inlineStyleCount > 30) { signals.push("heavy inline styles"); score += 1; }

    // Modern = not a great prospect (they already have a good site)
    if (hasModernFramework) { signals.push("modern framework detected"); score -= 3; }

    if (score <= 0) {
      return { viable: false, pitchAngle: `Modern site (${signals.join(", ")}) — low redesign potential.` };
    }

    const viability = score >= 4 ? "Strong" : score >= 2 ? "Moderate" : "Low";
    return {
      viable: score >= 1,
      pitchAngle: `${viability} redesign opportunity: ${signals.join(", ")}.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    if (msg.includes("timeout") || msg.includes("abort")) {
      return { viable: true, pitchAngle: "Site timed out (>8s) — likely slow or broken." };
    }
    return { viable: true, pitchAngle: `Site unreachable (${msg}) — may need rebuild.` };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { niche, count = 15 } = await req.json();

    if (!niche) {
      return NextResponse.json({ error: "niche is required" }, { status: 400 });
    }

    if (!FIRECRAWL_KEY) {
      return NextResponse.json({ error: "FIRECRAWL_API_KEY not configured" }, { status: 500 });
    }

    const query = NICHE_MAP_QUERIES[niche] || niche;
    const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}/`;

    const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: mapsUrl,
        formats: ["markdown"],
        waitFor: 3000,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: `Firecrawl error: ${err}` }, { status: 502 });
    }

    const data = await res.json();
    if (!data.success) {
      return NextResponse.json({ error: "Firecrawl scrape failed" }, { status: 502 });
    }

    const markdown: string = data.data?.markdown || "";
    const parsed = parseGoogleMapsMarkdown(markdown, niche).slice(0, count);

    // Evaluate each business's website in parallel
    const evaluated = await Promise.all(
      parsed.map(async (biz) => {
        const { viable, pitchAngle } = await evaluateSite(biz.website);
        return { ...biz, pitchAngle, _viable: viable };
      })
    );

    // Sort: viable prospects first, then by rating
    const results = evaluated
      .sort((a, b) => {
        if (a._viable !== b._viable) return a._viable ? -1 : 1;
        return b.rating - a.rating;
      })
      .map(({ _viable, ...rest }) => rest);

    return NextResponse.json({ results, count: results.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
