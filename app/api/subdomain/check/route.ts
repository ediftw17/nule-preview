import { NextRequest, NextResponse } from "next/server";

const RESERVED = ["www", "api", "admin", "app", "mail", "nule", "preview", "build", "staging"];

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name");

  if (!name || name.length < 3 || name.length > 63) {
    return NextResponse.json({ available: false, error: "Name must be 3-63 characters" }, { status: 400 });
  }

  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(name) && name.length > 2) {
    return NextResponse.json({ available: false, error: "Only lowercase letters, numbers, and hyphens" }, { status: 400 });
  }

  if (RESERVED.includes(name)) {
    return NextResponse.json({ available: false, suggestion: `${name}-site` });
  }

  // TODO: Check Vercel API for existing domain assignment
  return NextResponse.json({ available: true });
}
