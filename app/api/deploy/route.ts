import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";

// VERCEL_TOKEN must be set in .env.local (local dev) or Vercel project env vars (production).
// Uses the Vercel Deployments API to create a static deployment per site.
// Output URL: https://[subdomain]-nule.vercel.app

const VERCEL_API = "https://api.vercel.com";

function sha1(data: string): string {
  return createHash("sha1").update(data).digest("hex");
}

async function uploadFile(token: string, content: string, digest: string): Promise<void> {
  const res = await fetch(`${VERCEL_API}/v2/files`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/octet-stream",
      "Content-Length": String(Buffer.byteLength(content, "utf8")),
      "x-vercel-digest": digest,
    },
    body: content,
  });
  // 200 = uploaded, 409 = already exists — both are fine
  if (!res.ok && res.status !== 409) {
    const text = await res.text();
    throw new Error(`File upload failed (${res.status}): ${text}`);
  }
}

async function createDeployment(
  token: string,
  name: string,
  fileDigest: string
): Promise<string> {
  const body = {
    name,
    files: [{ file: "index.html", sha: fileDigest }],
    projectSettings: { framework: null },
    target: "production",
  };

  const res = await fetch(`${VERCEL_API}/v13/deployments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json() as { url?: string; error?: { message: string } };

  if (!res.ok || !data.url) {
    throw new Error(data.error?.message || `Deployment failed (${res.status})`);
  }

  return `https://${data.url}`;
}

export async function POST(req: NextRequest) {
  try {
    const { subdomain, html } = await req.json() as { subdomain: string; html: string };

    if (!subdomain || !html) {
      return NextResponse.json({ error: "Subdomain and HTML are required" }, { status: 400 });
    }

    const token = process.env.VERCEL_TOKEN;

    if (!token) {
      console.warn("[deploy] VERCEL_TOKEN not set — returning mock URL");
      return NextResponse.json({ url: `https://${subdomain}.nule.io`, mock: true });
    }

    const projectName = `nule-${subdomain}`.slice(0, 52); // Vercel name limit
    const digest = sha1(html);

    await uploadFile(token, html, digest);
    const url = await createDeployment(token, projectName, digest);

    return NextResponse.json({ url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Deploy failed: ${message}` }, { status: 500 });
  }
}
