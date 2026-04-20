import { NextResponse } from "next/server";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

export interface Lead {
  id: string;
  name: string;
  niche: string;
  phone: string;
  address: string;
  website: string;
  owner: string;
  rating: number;
  reviewCount: number;
  services: string[];
  hours: string;
  pitchAngle: string;
  sourceFile: string;
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

function extractField(block: string, field: string): string {
  const regex = new RegExp(`\\*\\*${field}:\\*\\*\\s*(.+?)(?:\\n|$)`, "i");
  const m = block.match(regex);
  return m ? m[1].replace(/\s*—.*$/, "").trim() : "";
}

function extractWebsiteUrl(block: string): string {
  const m = block.match(/\*\*Website:\*\*\s*(https?:\/\/[^\s—\n]+)/i);
  return m ? m[1].trim() : "";
}

function parseRating(ratingStr: string): { rating: number; reviewCount: number } {
  const ratingMatch = ratingStr.match(/(\d+\.?\d*)\s*star/i);
  const countMatch = ratingStr.match(/(\d[\d,]*)\+?\s*(?:verified\s+)?reviews/i);
  return {
    rating: ratingMatch ? parseFloat(ratingMatch[1]) : 0,
    reviewCount: countMatch ? parseInt(countMatch[1].replace(/,/g, "")) : 0,
  };
}

function parseLeadsFromMarkdown(content: string, sourceFile: string): Lead[] {
  const leads: Lead[] = [];

  // Split on "## Business N:" headers
  const sections = content.split(/^## Business \d+:/m).filter(s => s.trim());

  for (const section of sections) {
    // Extract business name from first line
    const nameLine = section.trim().split("\n")[0].trim();
    if (!nameLine) continue;

    const niche = extractField(section, "Niche").toLowerCase();
    const phone = extractField(section, "Phone");
    const address = extractField(section, "Address");
    const website = extractWebsiteUrl(section);
    const owner = extractField(section, "Owner");
    const hoursRaw = extractField(section, "Hours");
    const ratingRaw = extractField(section, "Rating");
    const servicesRaw = extractField(section, "Services");
    const pitchRaw = extractField(section, "Pitch angle");

    const { rating, reviewCount } = parseRating(ratingRaw);
    const services = servicesRaw.split(",").map(s => s.trim()).filter(Boolean);

    leads.push({
      id: slugify(nameLine),
      name: nameLine,
      niche: niche || "other",
      phone,
      address,
      website,
      owner,
      rating,
      reviewCount,
      services,
      hours: hoursRaw,
      pitchAngle: pitchRaw,
      sourceFile,
    });
  }

  return leads;
}

export async function GET() {
  try {
    const prospectingDir = join(
      "/Users/edwardabramov/Documents/Antigravity/Dambl",
      "projects/prospecting"
    );

    let files: string[] = [];
    try {
      files = readdirSync(prospectingDir)
        .filter(f => f.endsWith(".md") || f.endsWith(".json"))
        .sort()
        .reverse(); // most recent first
    } catch {
      return NextResponse.json({ leads: [], count: 0 });
    }

    const allLeads: Lead[] = [];

    for (const file of files) {
      const content = readFileSync(join(prospectingDir, file), "utf-8");

      if (file.endsWith(".json")) {
        try {
          const parsed = JSON.parse(content);
          const arr = Array.isArray(parsed) ? parsed : parsed.leads || [];
          allLeads.push(...arr);
        } catch { /* skip invalid JSON */ }
      } else {
        allLeads.push(...parseLeadsFromMarkdown(content, file));
      }
    }

    // Deduplicate by id
    const seen = new Set<string>();
    const unique = allLeads.filter(l => {
      if (seen.has(l.id)) return false;
      seen.add(l.id);
      return true;
    });

    return NextResponse.json({ leads: unique, count: unique.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
