import { NextRequest, NextResponse } from "next/server";
import { readdirSync, readFileSync, existsSync, statSync } from "fs";
import { join } from "path";

const CLIENTS_DIR = "/Users/edwardabramov/Documents/Antigravity/Dambl/projects/website-building-agency/clients";

export interface BuiltSite {
  slug: string;
  name: string;
  niche: string;
  hasHtml: boolean;
  builtAt: string;
}

function titleCase(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function detectNiche(slug: string, briefData?: Record<string, unknown>): string {
  if (briefData?.niche && typeof briefData.niche === "string") return briefData.niche;
  const s = slug.toLowerCase();
  if (/hvac|air|heat|cool|comfort/.test(s)) return "hvac";
  if (/dental|dds|dentist|teeth/.test(s)) return "dental";
  if (/plumb|drain|pipe/.test(s)) return "plumbing";
  if (/law|legal|attorney/.test(s)) return "law";
  if (/auto|car|motor|service-center/.test(s)) return "auto";
  return "other";
}

export async function GET() {
  try {
    if (!existsSync(CLIENTS_DIR)) {
      return NextResponse.json({ sites: [], count: 0 });
    }

    const dirs = readdirSync(CLIENTS_DIR).filter(d => {
      const p = join(CLIENTS_DIR, d);
      return statSync(p).isDirectory() && !d.startsWith(".");
    });

    const sites: BuiltSite[] = [];

    for (const dir of dirs) {
      const indexPath = join(CLIENTS_DIR, dir, "index.html");
      const briefPath = join(CLIENTS_DIR, dir, "build-brief.json");
      const hasHtml = existsSync(indexPath);

      if (!hasHtml) continue;

      let briefData: Record<string, unknown> | undefined;
      if (existsSync(briefPath)) {
        try {
          briefData = JSON.parse(readFileSync(briefPath, "utf-8"));
        } catch { /* skip */ }
      }

      const name = (briefData?.business_name as string) || (briefData?.name as string) || titleCase(dir);
      const stat = statSync(indexPath);

      sites.push({
        slug: dir,
        name,
        niche: detectNiche(dir, briefData),
        hasHtml,
        builtAt: stat.mtime.toISOString(),
      });
    }

    // Most recently built first
    sites.sort((a, b) => b.builtAt.localeCompare(a.builtAt));

    return NextResponse.json({ sites, count: sites.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET /api/sites?slug=jf-air-and-heat → returns the built HTML
export async function POST(req: NextRequest) {
  try {
    const { slug } = await req.json();
    if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });

    const indexPath = join(CLIENTS_DIR, slug, "index.html");
    if (!existsSync(indexPath)) {
      return NextResponse.json({ error: "No built site found" }, { status: 404 });
    }

    const html = readFileSync(indexPath, "utf-8");
    return NextResponse.json({ html, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
