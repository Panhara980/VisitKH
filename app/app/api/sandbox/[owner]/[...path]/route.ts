// Server-side bridge to the official CamDX Hackathon sandbox API.
// The team token stays on the server (app/.env.local), never in the browser.
// Purpose limitation: VisitKH only calls the providers it needs.

import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.CAMDX_SANDBOX_URL ?? "https://sbh-api.tsc.gov.kh";

const ALLOWED: Record<string, string> = {
  mot: "Ministry of Tourism: licences, tourism demand",
  mpwt: "Ministry of Public Works and Transport: roads, incidents, public alerts",
  mop: "Ministry of Planning: geographic areas",
  moc: "Ministry of Commerce: organisations (licence holders)",
  mef: "Ministry of Economy and Finance: tax registrations, patents",
  moh: "Ministry of Health: health facility locations only (no patient data)",
};
// Within a provider, only these resources may be read (purpose limitation).
const ONLY: Record<string, string[]> = { moh: ["facilities"] };

export async function GET(req: NextRequest, ctx: { params: Promise<{ owner: string; path: string[] }> }) {
  const { owner, path } = await ctx.params;
  if (!ALLOWED[owner]) {
    return NextResponse.json(
      { error: "not_needed", message: `VisitKH does not request ${owner.toUpperCase()} data. It only calls: ${Object.keys(ALLOWED).join(", ")}.` },
      { status: 403 },
    );
  }
  if (ONLY[owner] && !ONLY[owner].includes(path[0])) {
    return NextResponse.json(
      { error: "not_needed", message: `VisitKH only reads ${ONLY[owner].join(", ")} from ${owner.toUpperCase()}. Personal and clinical records are never requested.` },
      { status: 403 },
    );
  }
  const token = process.env.CAMDX_SANDBOX_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "no_token", message: "Add CAMDX_SANDBOX_TOKEN=... to app/.env.local and restart the app." }, { status: 500 });
  }
  const safePath = path.map(encodeURIComponent).join("/");
  const url = `${BASE}/${owner}/open-api/v1/${safePath}${req.nextUrl.search}`;
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
    const text = await res.text();
    let body: unknown;
    try { body = JSON.parse(text); } catch { body = { error: "not_json", message: text.slice(0, 300) }; }
    const ms = Date.now() - t0;
    console.log(`[CamDX sandbox] ${new Date().toLocaleTimeString()}  GET /${owner}/open-api/v1/${safePath}${req.nextUrl.search}  →  ${res.status} ${res.ok ? "OK" : "FAILED"}  (${ms} ms)`);
    return NextResponse.json(body, {
      status: res.status,
      headers: { "X-Sandbox-Url": `/${owner}/open-api/v1/${safePath}${req.nextUrl.search}`, "X-Sandbox-Ms": String(Date.now() - t0) },
    });
  } catch (e) {
    console.log(`[CamDX sandbox] ${new Date().toLocaleTimeString()}  GET /${owner}/open-api/v1/${safePath}  →  NOT REACHED (${(e as Error).message})`);
    return NextResponse.json({ error: "unreachable", message: `Cannot reach the CamDX sandbox (${(e as Error).message}). Check the internet connection.` }, { status: 502 });
  }
}
