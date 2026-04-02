import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";

// BLOB_READ_WRITE_TOKEN must be set in .env.local (local dev) or Vercel project env vars (production).
// Create one at: Vercel Dashboard > Project > Settings > Environment Variables
// Or via CLI: vercel env add BLOB_READ_WRITE_TOKEN

export async function POST(req: NextRequest) {
  try {
    const { subdomain, html } = await req.json();

    if (!subdomain || !html) {
      return NextResponse.json({ error: "Subdomain and HTML are required" }, { status: 400 });
    }

    // If no blob token, return a mock URL for dev purposes
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.warn("[deploy] BLOB_READ_WRITE_TOKEN not set — returning mock URL");
      return NextResponse.json({
        url: `https://${subdomain}.nule.io`,
        mock: true,
      });
    }

    // Upload to Vercel Blob
    const blob = await put(`sites/${subdomain}/index.html`, html, {
      contentType: "text/html",
      access: "public",
    });

    return NextResponse.json({
      url: blob.url,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Deploy failed: ${message}` },
      { status: 500 }
    );
  }
}
