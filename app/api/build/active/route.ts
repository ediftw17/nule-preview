import { NextResponse } from "next/server";
import { readdirSync, existsSync, statSync, readFileSync } from "fs";
import { join } from "path";

const CLIENTS_DIR = "/Users/edwardabramov/Documents/Antigravity/Dambl/projects/website-building-agency/clients";

export async function GET() {
  try {
    if (!existsSync(CLIENTS_DIR)) {
      return NextResponse.json({ active: [] });
    }

    const dirs = readdirSync(CLIENTS_DIR).filter(d => {
      const p = join(CLIENTS_DIR, d);
      return statSync(p).isDirectory() && !d.startsWith(".");
    });

    const active: string[] = [];

    for (const dir of dirs) {
      const logFile = join(CLIENTS_DIR, dir, "build.log");
      if (!existsSync(logFile)) continue;

      const stat = statSync(logFile);
      const log = readFileSync(logFile, "utf-8");

      const isComplete = /--- BUILD (COMPLETE|ERROR|STOPPED)/i.test(log);
      const hasContent = log.trim().length > 10;
      const ageMs = Date.now() - stat.mtimeMs;
      const isRecent = ageMs < 24 * 60 * 60 * 1000; // within 24 hours

      // Show any incomplete build from the last 24 hours
      if (hasContent && isRecent && !isComplete) {
        active.push(dir);
      }
    }

    return NextResponse.json({ active });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
