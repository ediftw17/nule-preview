import { NextRequest, NextResponse } from "next/server";
import { spawn, ChildProcess } from "child_process";
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "fs";
import { join } from "path";

const HQ_ROOT = "/Users/edwardabramov/Documents/Antigravity/Dambl";
const CLIENTS_DIR = join(HQ_ROOT, "projects/website-building-agency/clients");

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
    .replace(/\x1b\][^\x07]*\x07/g, "")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
}

// POST — launch an iteration on an existing site
export async function POST(req: NextRequest) {
  try {
    const { slug, message, mode, attachments } = await req.json() as { slug: string; message: string; mode?: string; attachments?: {name: string; type: string; content: string}[] };

    if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });
    if (!message?.trim()) return NextResponse.json({ error: "message required" }, { status: 400 });

    const clientDir = join(CLIENTS_DIR, slug);
    const indexFile = join(clientDir, "index.html");

    if (!existsSync(indexFile)) {
      return NextResponse.json({ error: "No built site found for this slug" }, { status: 404 });
    }

    const logFile = join(clientDir, "iterate.log");
    const pidFile = join(clientDir, "iterate.pid");

    // Check if already iterating
    if (existsSync(pidFile)) {
      const pid = parseInt(readFileSync(pidFile, "utf-8").trim());
      if (pid && pidIsAlive(pid)) {
        return NextResponse.json({ error: "Iteration already in progress" }, { status: 409 });
      }
    }

    writeFileSync(logFile, "");

    const mcpConfigFile = join(clientDir, "mcp-config.json");
    if (!existsSync(mcpConfigFile)) {
      writeFileSync(mcpConfigFile, JSON.stringify({ mcpServers: {} }));
    }

    let attachmentContext = "";
    if (attachments && attachments.length > 0) {
      attachmentContext = attachments.map(att => {
        if (att.type.startsWith("image/")) {
          return `[Attached image: ${att.name}] (base64: ${att.content.slice(0, 100)}...)`;
        }
        return `[Attached file: ${att.name}]\n${att.content}\n[End of ${att.name}]`;
      }).join("\n\n") + "\n\n";
    }

    const prompt = `You are modifying an existing website. The site is at: ${clientDir}/index.html

${attachmentContext}User request: ${message}

Instructions:
1. Read the current index.html
2. Apply the requested changes — HTML, CSS, and content only (no external files)
3. Write the updated index.html back to the same path
4. Keep all existing structure and styles unless specifically asked to change them
5. Do not add new files — only modify index.html in place
6. When done, output a single line: ITERATION COMPLETE`;

    const model = mode === "plan" ? "claude-sonnet-4-6" : "claude-opus-4-6";

    const env: NodeJS.ProcessEnv = {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: process.env.NODE_ENV,
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      FIRECRAWL_API_KEY: process.env.FIRECRAWL_API_KEY,
      REPLICATE_API_KEY: process.env.REPLICATE_API_KEY,
      PERPLEXITY_API_KEY: process.env.PERPLEXITY_API_KEY,
      LANG: process.env.LANG,
      TERM: process.env.TERM,
    };

    const child = spawn("claude", [
      "-p", prompt,
      "--dangerously-skip-permissions",
      "--model", model,
      "--mcp-config", mcpConfigFile,
      "--strict-mcp-config",
    ], {
      cwd: HQ_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
      env,
    }) as unknown as ChildProcess;

    writeFileSync(pidFile, String(child.pid));

    child.stdout?.on("data", (chunk: Buffer) => appendFileSync(logFile, redact(chunk.toString())));
    child.stderr?.on("data", (chunk: Buffer) => appendFileSync(logFile, redact(chunk.toString())));
    child.on("close", (code: number) => appendFileSync(logFile, `\nITERATION COMPLETE (exit ${code})\n`));
    child.unref();

    return NextResponse.json({ started: true, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET — poll iteration status
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });

  const clientDir = join(CLIENTS_DIR, slug);
  const logFile = join(clientDir, "iterate.log");
  const pidFile = join(clientDir, "iterate.pid");

  if (!existsSync(logFile)) {
    return NextResponse.json({ log: "", running: false, done: false });
  }

  const raw = readFileSync(logFile, "utf-8");
  const log = redact(stripAnsi(raw));

  let isRunning = false;
  if (existsSync(pidFile)) {
    const pid = parseInt(readFileSync(pidFile, "utf-8").trim());
    if (pid && pidIsAlive(pid)) isRunning = true;
  }

  const done = log.includes("ITERATION COMPLETE") || (!isRunning && log.trim().length > 0);

  return NextResponse.json({ log, running: isRunning, done });
}

// DELETE — stop an in-progress iteration
export async function DELETE(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });

  const pidFile = join(CLIENTS_DIR, slug, "iterate.pid");
  const logFile = join(CLIENTS_DIR, slug, "iterate.log");

  if (existsSync(pidFile)) {
    const pid = parseInt(readFileSync(pidFile, "utf-8").trim());
    if (pid && pidIsAlive(pid)) {
      try { process.kill(pid, "SIGTERM"); } catch { /* already dead */ }
    }
  }

  if (existsSync(logFile)) {
    appendFileSync(logFile, "\n--- ITERATION STOPPED ---\n");
  }

  return NextResponse.json({ stopped: true, slug });
}
