import { NextResponse } from "next/server";
import { assertSafeUrl } from "../../../lib/security/safe-fetch";
import { mcpConnect } from "../../../lib/ai/mcp";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { url?: unknown; token?: unknown } | null;
  const url = typeof b?.url === "string" ? b.url.trim().slice(0, 400) : "";
  const token = typeof b?.token === "string" ? b.token.trim().slice(0, 800) : "";
  try {
    assertSafeUrl(url);
    const r = await mcpConnect(url, token);
    return NextResponse.json({ ok: true, name: r.name, tools: r.tools.slice(0, 80) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Could not connect" });
  }
}
