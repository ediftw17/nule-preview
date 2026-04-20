import { NextRequest, NextResponse } from "next/server";
import { existsSync, readFileSync } from "fs";
import { join, extname } from "path";

const CLIENTS_DIR = "/Users/edwardabramov/Documents/Antigravity/Dambl/projects/website-building-agency/clients";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

function inlineAssets(html: string, assetsDir: string): string {
  // Replace every assets/<filename> reference with a base64 data URI
  return html.replace(/(['"\(])assets\/([^'"\)\s?#]+)/g, (match, quote, filename) => {
    const filePath = join(assetsDir, filename);
    if (!existsSync(filePath)) return match;
    try {
      const ext = extname(filename).toLowerCase();
      // Detect actual format from magic bytes — files may be WebP despite .jpg extension
      const buf = readFileSync(filePath);
      let mime = MIME[ext] ?? "image/jpeg";
      if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) mime = "image/webp"; // RIFF = WebP
      if (buf[0] === 0x89 && buf[1] === 0x50) mime = "image/png"; // PNG
      const b64 = buf.toString("base64");
      return `${quote}data:${mime};base64,${b64}`;
    } catch {
      return match;
    }
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const clientDir = join(CLIENTS_DIR, slug);
  const indexFile = join(clientDir, "index.html");

  if (!existsSync(indexFile)) {
    return new NextResponse(
      `<html><body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0a0a0a;color:#666"><p>Site not built yet — <a href="/" style="color:#fff">back to pipeline</a></p></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  }

  const SCROLLBAR_CSS = `<style id="__nule_preview__">*::-webkit-scrollbar{display:none!important}html,body{scrollbar-width:none!important;-ms-overflow-style:none!important}</style>`;
  let html = readFileSync(indexFile, "utf-8");

  // Inline local assets as base64 data URIs — works in any iframe regardless of routing
  const assetsDir = join(clientDir, "assets");
  if (existsSync(assetsDir)) {
    html = inlineAssets(html, assetsDir);
  }

  html = html.includes("</head>")
    ? html.replace("</head>", `${SCROLLBAR_CSS}</head>`)
    : SCROLLBAR_CSS + html;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
