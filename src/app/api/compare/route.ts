import { NextResponse } from "next/server";
import { compareProviders, isDemoMode } from "@/lib/providers";
import type { CompareResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let prompt = "";
  try {
    const body = await req.json();
    prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required." }, { status: 400 });
  }
  if (prompt.length > 8000) {
    return NextResponse.json(
      { error: "Prompt is too long (max 8000 characters)." },
      { status: 400 }
    );
  }

  const results = await compareProviders(prompt);
  const payload: CompareResponse = {
    prompt,
    demoMode: isDemoMode(),
    results,
  };
  return NextResponse.json(payload);
}
