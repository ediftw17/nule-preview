import { NextRequest, NextResponse } from "next/server";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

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

function detectNiche(category: string, name: string): string {
  const text = (category + " " + name).toLowerCase();
  if (/hvac|air.?condition|heating|cooling|furnace/.test(text)) return "hvac";
  if (/dental|dentist|teeth|orthodont|oral/.test(text)) return "dental";
  if (/plumb|drain|pipe|sewer|water.?heater/.test(text)) return "plumbing";
  if (/law|attorney|legal|lawyer|firm/.test(text)) return "law";
  return "other";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const { dnaHub, subdomain } = await req.json() as { dnaHub: DnaHub; subdomain: string };

    if (!dnaHub || !subdomain) {
      return NextResponse.json({ error: "dnaHub and subdomain required" }, { status: 400 });
    }

    const niche = detectNiche(dnaHub.category, dnaHub.name);
    const slug = slugify(subdomain) || slugify(dnaHub.name);

    const brief = {
      business_name: dnaHub.name,
      slug,
      website_url: dnaHub.website.startsWith("http") ? dnaHub.website : `https://${dnaHub.website}`,
      phone: dnaHub.phone,
      address: dnaHub.address,
      hours: dnaHub.hours,
      niche,
      category: dnaHub.category,
      services: dnaHub.services,
      rating: dnaHub.rating,
      review_count: dnaHub.reviewCount,
      reviews: dnaHub.reviews,
      photos: dnaHub.photos,
      subdomain: slug,
      source: "nule-preview",
      generated_at: new Date().toISOString(),
    };

    const workspaceRoot = "/Users/edwardabramov/Documents/Antigravity/Dambl";
    const clientDir = join(workspaceRoot, "projects/website-building-agency/clients", slug);

    mkdirSync(clientDir, { recursive: true });
    writeFileSync(join(clientDir, "build-brief.json"), JSON.stringify(brief, null, 2), "utf-8");

    const briefRelPath = `projects/website-building-agency/clients/${slug}/build-brief.json`;
    const claudeCommand = `claude -p "site-builder: ${briefRelPath}"`;

    return NextResponse.json({ slug, briefRelPath, clientDir, claudeCommand });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
