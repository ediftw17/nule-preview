import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { existsSync, readFileSync, mkdirSync, writeFileSync, appendFileSync } from "fs";
import { join } from "path";

const HQ_ROOT = "/Users/edwardabramov/Documents/Antigravity/Dambl";
const CLIENTS_DIR = join(HQ_ROOT, "projects/website-building-agency/clients");
const BUILD_SCRIPT = join(HQ_ROOT, "scripts/build-site.mjs");

function pidIsAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function redact(s: string): string {
  return s
    .replace(/fc-[a-zA-Z0-9]{8,}/g, "[FIRECRAWL_KEY]")
    .replace(/sk-ant-[a-zA-Z0-9_-]{20,}/g, "[ANTHROPIC_KEY]")
    .replace(/(api[_-]?key|token|secret|password)\s*[:=]\s*["']?[^\s"',]{8,}/gi, "$1=[REDACTED]")
    .replace(/Bearer [a-zA-Z0-9._-]{20,}/gi, "Bearer [REDACTED]");
}

function stripAnsi(s: string): string {
  return s
    .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\x1b\][^\x07]*\x07/g, "")  // OSC sequences
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""); // control chars
}

// POST — launch builds
export async function POST(req: NextRequest) {
  try {
    const { slugs, parallel = 2 } = await req.json() as { slugs: string[]; parallel: number };

    if (!slugs || slugs.length === 0) {
      return NextResponse.json({ error: "slugs array required" }, { status: 400 });
    }

    const launched: string[] = [];

    for (let i = 0; i < slugs.length; i += parallel) {
      const batch = slugs.slice(i, i + parallel);

      for (const slug of batch) {
        const clientDir = join(CLIENTS_DIR, slug);
        if (!existsSync(clientDir)) mkdirSync(clientDir, { recursive: true });

        const logFile = join(clientDir, "build.log");
        const pidFile = join(clientDir, "build.pid");
        const briefPath = `projects/website-building-agency/clients/${slug}/build-brief.json`;

        writeFileSync(logFile, "");

        // nohup node script — fully detached, survives server restarts
        const cmd = `nohup node "${BUILD_SCRIPT}" "${briefPath}" "${logFile}" "${pidFile}" >> "${logFile}" 2>&1 &`;
        exec(cmd, { cwd: HQ_ROOT });
        launched.push(slug);
      }

      if (i + parallel < slugs.length) {
        await new Promise(r => setTimeout(r, 2000));
      }
    }

    return NextResponse.json({ launched, count: launched.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET — poll build logs (ANSI stripped)
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "slug param required" }, { status: 400 });
  }

  const logFile = join(CLIENTS_DIR, slug, "build.log");
  const pidFile = join(CLIENTS_DIR, slug, "build.pid");
  const indexFile = join(CLIENTS_DIR, slug, "index.html");

  if (!existsSync(logFile)) {
    return NextResponse.json({ log: "", done: false, running: false });
  }

  const raw = readFileSync(logFile, "utf-8");
  const log = redact(stripAnsi(raw));

  let isRunning = false;
  if (existsSync(pidFile)) {
    const pid = parseInt(readFileSync(pidFile, "utf-8").trim());
    if (pid && pidIsAlive(pid)) isRunning = true;
  }

  // Only "done" if index.html was actually produced — not just process exit
  const done = existsSync(indexFile);
  const failed = !isRunning && !done && log.trim().length > 0;

  const deployFile = join(CLIENTS_DIR, slug, "deploy.json");
  let deployUrl: string | null = null;
  if (existsSync(deployFile)) {
    try { deployUrl = JSON.parse(readFileSync(deployFile, "utf-8")).url || null; } catch { /* ignore */ }
  }

  return NextResponse.json({
    log,
    done,
    failed,
    running: isRunning,
    hasOutput: done,
    deployUrl,
    lines: log.split("\n").length,
  });
}

// DELETE — stop a build
export async function DELETE(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "slug param required" }, { status: 400 });
  }

  const pidFile = join(CLIENTS_DIR, slug, "build.pid");
  const logFile = join(CLIENTS_DIR, slug, "build.log");

  // Kill the claude subprocess first (child), then the Node wrapper (parent)
  const claudePidFile = join(CLIENTS_DIR, slug, "build-claude.pid");
  for (const pf of [claudePidFile, pidFile]) {
    if (existsSync(pf)) {
      const pid = parseInt(readFileSync(pf, "utf-8").trim());
      if (pid && pidIsAlive(pid)) {
        try { process.kill(pid, "SIGTERM"); } catch { /* already dead */ }
      }
    }
  }

  if (existsSync(logFile)) {
    appendFileSync(logFile, "\n--- BUILD STOPPED ---\n");
  }

  return NextResponse.json({ stopped: true, slug });
}
