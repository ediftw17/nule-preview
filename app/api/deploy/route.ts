import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { subdomain, html } = await req.json();

  if (!subdomain || !html) {
    return NextResponse.json({ error: "Subdomain and HTML are required" }, { status: 400 });
  }

  // TODO: Implement deployment pipeline
  // 1. GitHub API: create repo ediftw17/[subdomain], push index.html
  // 2. Vercel API: create project, link repo, deploy
  // 3. Vercel API: add domain [subdomain].nule.io
  // 4. Return live URL

  return NextResponse.json({
    status: "stub",
    message: "Deploy pipeline not yet implemented.",
    url: `https://${subdomain}.nule.io`,
  });
}
