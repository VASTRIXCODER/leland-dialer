import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

/** GET → is live-agent mode available (an API key configured)? */
export async function GET() {
  return NextResponse.json({ configured: Boolean(process.env.ANTHROPIC_API_KEY), model: MODEL });
}

/**
 * POST { system, messages: [{role, content}] } → { line }
 * Runs Riley's next turn against the Claude API. The dialer falls back to
 * the scripted engine automatically when no key is configured.
 */
export async function POST(req: NextRequest) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY is not configured" }, { status: 503 });
  }

  let body: { system?: string; messages?: { role: "user" | "assistant"; content: string }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.system || !Array.isArray(body.messages)) {
    return NextResponse.json({ error: "Expected { system, messages }" }, { status: 400 });
  }

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        system: body.system,
        messages: body.messages.length
          ? body.messages
          : [{ role: "user", content: "(The call connects. Open the call.)" }],
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      return NextResponse.json({ error: `Claude API ${res.status}: ${detail.slice(0, 300)}` }, { status: 502 });
    }
    const data = await res.json();
    const line: string = (data.content || [])
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join(" ")
      .trim();
    return NextResponse.json({ line });
  } catch (e) {
    return NextResponse.json({ error: `Request failed: ${String(e)}` }, { status: 502 });
  }
}
