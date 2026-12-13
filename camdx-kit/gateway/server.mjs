// VisitKH × CamDX — mock CamDX security-server gateway
// Zero dependencies. Node 18+.   Run:  node gateway/server.mjs   (PORT=4000 by default)
//
// Imitates how an X-Road / CamDX REST call looks:
//   GET /r1/{instance}/{memberClass}/{memberCode}/{subsystem}/{service}?query
//   header  X-Road-Client: {instance}/{memberClass}/{memberCode}/{subsystem}
// Each provider keeps its own data. The gateway checks access rights, forwards the call,
// and writes a signed, hash-chained log entry for every exchange.
//
// This is a MOCK for a hackathon demo. It is not the real CamDX and has no connection to it.

import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.GATEWAY_PORT ?? 4000);
const INSTANCE = "CAMDX";
const K_MIN = Number(process.env.K_MIN ?? 20); // privacy threshold: groups under this many trips are hidden
const TODAY = process.env.DEMO_DATE ?? new Date().toISOString().slice(0, 10);

const load = (f) => JSON.parse(readFileSync(join(ROOT, "data", f), "utf8"));
// Each provider's own data store (in real CamDX these live on separate servers).
const store = {
  MOT: { licences: load("businesses.json") },
  "PDT-KAMPOT": { events: load("events.json") },
  MOWRAM: { alerts: load("alerts.json") },
  // Simulated: the real official rate is published daily by the National Bank of Cambodia.
  NBC: { usd_khr: Number(process.env.USD_KHR ?? 4100) },
  VISITKH: { trips: load("trip_plans.json"), attractions: load("attractions.json"), social: load("social_listings.json"), community: load("community_places.json"), tripReviews: [] },
};

// ---------------------------------------------------------------- members & access rights
const MEMBERS = [
  { id: "CAMDX/GOV/MOT", name: "Ministry of Tourism", subsystems: ["licence-registry", "tourism-dashboard"] },
  { id: "CAMDX/GOV/PDT-KAMPOT", name: "Kampot Provincial Department of Tourism", subsystems: ["events", "dashboard"] },
  { id: "CAMDX/GOV/MOWRAM", name: "Ministry of Water Resources and Meteorology", subsystems: ["alerts"] },
  { id: "CAMDX/GOV/NBC", name: "National Bank of Cambodia (simulated)", subsystems: ["exchange-rates"] },
  { id: "CAMDX/COM/VISITKH", name: "VisitKH", subsystems: ["trip-planner", "demand-insights"] },
];
const SECRETS = Object.fromEntries(MEMBERS.map((m) => [m.id.split("/")[2], createHash("sha256").update("mock-key-" + m.id).digest("hex")]));

// serviceId -> { handler, allowed clients, description }
const SERVICES = {
  "CAMDX/GOV/MOT/licence-registry/checkLicence": {
    desc: "Check one business licence by ?licenceNo= or ?name=",
    allow: ["CAMDX/COM/VISITKH/trip-planner"],
    handler: checkLicence,
  },
  "CAMDX/GOV/MOT/licence-registry/listLicensed": {
    desc: "List ACTIVE licensed businesses. ?province=&category=a,b&vibe=&maxPrice=",
    allow: ["CAMDX/COM/VISITKH/trip-planner"],
    handler: listLicensed,
  },
  "CAMDX/GOV/PDT-KAMPOT/events/listEvents": {
    desc: "Provincial events overlapping ?from=YYYY-MM-DD&to=YYYY-MM-DD",
    allow: ["CAMDX/COM/VISITKH/trip-planner"],
    handler: listEvents,
  },
  "CAMDX/GOV/MOWRAM/alerts/activeAlerts": {
    desc: "Weather and flood alerts overlapping ?from=&to= (or ?date=)",
    allow: ["CAMDX/COM/VISITKH/trip-planner"],
    handler: activeAlerts,
  },
  "CAMDX/GOV/NBC/exchange-rates/officialRate": {
    desc: "Official USD to KHR exchange rate for ?date= (simulated in this prototype)",
    allow: ["CAMDX/COM/VISITKH/trip-planner", "CAMDX/GOV/PDT-KAMPOT/dashboard", "CAMDX/GOV/MOT/tourism-dashboard"],
    handler: officialRate,
  },
  // VisitKH GIVES BACK: anonymised, aggregated demand as a CamDX service
  "CAMDX/COM/VISITKH/demand-insights/plannedDemand": {
    desc: `Aggregated planned trips. ?province=KAMPOT&from=&to=. Groups under ${K_MIN} trips are hidden.`,
    allow: ["CAMDX/GOV/MOT/tourism-dashboard", "CAMDX/GOV/PDT-KAMPOT/dashboard"],
    handler: plannedDemand,
  },
};

const providerDown = new Set(); // memberCodes switched off from the console (resilience demo)

// ---------------------------------------------------------------- service handlers
const publicLicence = (l) => {
  const verified = l.status === "ACTIVE" && l.expires_on >= TODAY;
  const { phone, ...rest } = l;
  return { ...rest, status: l.status === "ACTIVE" && !verified ? "EXPIRED" : l.status, verified };
};

function checkLicence(q) {
  const no = q.get("licenceNo");
  const name = q.get("name");
  if (!no && !name) return [400, err("Client.BadRequest", "Provide ?licenceNo= or ?name=")];
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const hit = store.MOT.licences.find((l) => (no && l.licence_no === no) || (name && norm(l.name) === norm(name)));
  if (!hit) return [200, { found: false, query: no ?? name, status: "NOT_FOUND", verified: false, checked_at: new Date().toISOString() }];
  return [200, { found: true, ...publicLicence(hit), checked_at: new Date().toISOString() }];
}

function listLicensed(q) {
  const province = (q.get("province") ?? "KAMPOT").toUpperCase();
  const cats = q.get("category")?.split(",").map((s) => s.trim()).filter(Boolean);
  const vibe = q.get("vibe");
  const maxPrice = q.get("maxPrice") ? Number(q.get("maxPrice")) : null;
  const items = store.MOT.licences
    .map(publicLicence)
    .filter((l) => l.verified && l.province === province)
    .filter((l) => !cats || cats.includes(l.category))
    .filter((l) => !vibe || l.vibes.includes(vibe))
    .filter((l) => maxPrice === null || l.price_usd <= maxPrice);
  return [200, { province, count: items.length, items }];
}

const overlaps = (s, e, from, to) => (!to || s <= to) && (!from || e >= from);

function officialRate(q) {
  const date = q.get("date") ?? TODAY;
  return [200, { date, base: "USD", quote: "KHR", rate: store.NBC.usd_khr, source: "National Bank of Cambodia", simulated: true }];
}

function listEvents(q) {
  const from = q.get("from"), to = q.get("to");
  const items = store["PDT-KAMPOT"].events.filter((e) => overlaps(e.start, e.end, from, to));
  return [200, { province: "KAMPOT", count: items.length, items }];
}

function activeAlerts(q) {
  const from = q.get("date") ?? q.get("from"), to = q.get("date") ?? q.get("to");
  const items = store.MOWRAM.alerts.filter((a) => overlaps(a.start.slice(0, 10), a.end.slice(0, 10), from, to));
  return [200, { province: q.get("province") ?? "KAMPOT", count: items.length, items }];
}

function plannedDemand(q) {
  const province = (q.get("province") ?? "KAMPOT").toUpperCase();
  const from = q.get("from"), to = q.get("to");
  if (!from || !to) return [400, err("Client.BadRequest", "Provide ?from=YYYY-MM-DD&to=YYYY-MM-DD")];
  // Only opted-in plans. No trip IDs, dates of creation or any row-level data leave VisitKH.
  const trips = store.VISITKH.trips.filter((t) => t.opt_in_share && t.province === province && overlaps(t.start_date, t.end_date, from, to));
  const privacy = { min_trips_per_group: K_MIN, row_level_data_shared: false, personal_data_shared: false, source: "opted-in VisitKH trip plans only" };
  if (trips.length < K_MIN) return [200, { province, from, to, suppressed: true, reason: `Fewer than ${K_MIN} trips in this period`, privacy }];

  const visitors = trips.reduce((s, t) => s + t.group_size, 0);
  const groupBy = (keyFn) => {
    const g = {};
    for (const t of trips) for (const k of [].concat(keyFn(t))) (g[k] ??= []).push(t);
    let hiddenTrips = 0, hiddenVisitors = 0;
    const shown = [];
    for (const [k, list] of Object.entries(g)) {
      const v = list.reduce((s, t) => s + t.group_size, 0);
      if (list.length < K_MIN) { hiddenTrips += list.length; hiddenVisitors += v; continue; }
      shown.push({ key: k, trips: list.length, visitors: v, share_of_visitors: +(v / visitors).toFixed(3) });
    }
    shown.sort((a, b) => b.visitors - a.visitors);
    if (hiddenTrips) shown.push({ key: "other (hidden: small groups)", trips: hiddenTrips, visitors: hiddenVisitors, share_of_visitors: +(hiddenVisitors / visitors).toFixed(3) });
    return shown;
  };
  const avgBudget = trips.reduce((s, t) => s + t.budget_usd_per_person_day * t.group_size, 0) / visitors;

  return [200, {
    province, from, to,
    label: "Planned trips via VisitKH (a leading indicator, not a total visitor count)",
    trips: trips.length,
    planned_visitors: visitors,
    avg_budget_usd_per_person_day: Math.round(avgBudget),
    avg_group_size: +(visitors / trips.length).toFixed(1),
    pass_uptake: +(trips.filter((t) => t.pass_purchased).length / trips.length).toFixed(2),
    traveller_type: groupBy((t) => t.traveller_type),
    origin: groupBy((t) => t.origin_province),
    arrivals_by_date: groupBy((t) => (t.start_date < from ? `before ${from}` : t.start_date)),
    interests: groupBy((t) => t.vibes),
    privacy,
    generated_at: new Date().toISOString(),
  }];
}

// ---------------------------------------------------------------- tamper-evident log
const log = [];
let lastHash = "0".repeat(64);
const sha = (s) => createHash("sha256").update(s).digest("hex");
function writeLog(e) {
  const entry = { seq: log.length + 1, ...e, prev_hash: lastHash };
  entry.entry_hash = sha(JSON.stringify({ ...entry, entry_hash: undefined }));
  // Signed by the provider's security server (here: HMAC with a mock key)
  const signer = e.service?.split("/")[2];
  entry.signature = signer && SECRETS[signer] ? createHmac("sha256", SECRETS[signer]).update(entry.entry_hash).digest("hex") : null;
  lastHash = entry.entry_hash;
  log.push(entry);
  if (log.length > 2000) log.splice(0, log.length - 2000); // keep memory small (verification then starts from the oldest kept entry)
}
function verifyLog() {
  let prev = log[0]?.prev_hash;
  for (const e of log) {
    const { entry_hash, signature, ...rest } = e;
    if (e.prev_hash !== prev || sha(JSON.stringify({ ...rest, entry_hash: undefined })) !== entry_hash) return { ok: false, broken_at: e.seq };
    prev = entry_hash;
  }
  return { ok: true, entries: log.length, last_hash: lastHash };
}

// ---------------------------------------------------------------- helpers
const err = (type, message) => ({ type, message });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, X-Road-Client, X-Road-UserId",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "X-Road-Id, X-Road-Client, X-Road-Service, X-Road-Request-Hash, X-Road-Error",
};
function send(res, status, body, headers = {}) {
  const isHtml = typeof body === "string";
  res.writeHead(status, { ...CORS, "Content-Type": isHtml ? "text/html; charset=utf-8" : "application/json; charset=utf-8", ...headers });
  res.end(isHtml ? body : JSON.stringify(body, null, 2));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readBody = (req) => new Promise((resolve) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => resolve(d)); });

// ---------------------------------------------------------------- HTTP server
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (req.method === "OPTIONS") return send(res, 204, {});

  // ----- X-Road-style service calls
  if (path.startsWith("/r1/")) {
    const parts = path.slice(4).split("/");
    const t0 = Date.now();
    const client = req.headers["x-road-client"];
    const messageId = randomUUID();

    // metaservice: /r1/{instance}/{class}/{member}/{subsystem}/listMethods
    if (parts.length === 5 && parts[4] === "listMethods") {
      const prefix = parts.slice(0, 4).join("/") + "/";
      return send(res, 200, { service: prefix.slice(0, -1), methods: Object.entries(SERVICES).filter(([id]) => id.startsWith(prefix)).map(([id, s]) => ({ serviceCode: id.split("/")[4], description: s.desc })) });
    }

    const serviceId = parts.slice(0, 5).join("/");
    const svc = SERVICES[serviceId];
    const baseLog = { id: messageId, time: new Date().toISOString(), client: client ?? null, service: serviceId, query: url.search };
    const fail = (status, type, message) => {
      writeLog({ ...baseLog, status, error: type, latency_ms: Date.now() - t0, request_hash: sha(req.method + path + url.search), response_hash: null });
      return send(res, status, err(type, message), { "X-Road-Id": messageId, "X-Road-Error": type });
    };

    if (parts[0] !== INSTANCE || parts.length < 5) return fail(400, "Client.InvalidServiceId", `Expected /r1/${INSTANCE}/{memberClass}/{memberCode}/{subsystem}/{service}`);
    if (!client || client.split("/").length !== 4) return fail(400, "Client.InvalidClientId", "Missing or malformed X-Road-Client header (INSTANCE/CLASS/MEMBER/SUBSYSTEM)");
    if (!MEMBERS.some((m) => client.startsWith(m.id + "/") && m.subsystems.includes(client.split("/")[3]))) return fail(401, "Client.UnknownMember", `${client} is not a registered CamDX member`);
    if (!svc) return fail(404, "Server.ServerProxy.UnknownService", `No such service: ${serviceId}`);
    if (!svc.allow.includes(client)) return fail(403, "Server.ServerProxy.AccessDenied", `${client} has no access right to ${serviceId}`);
    const provider = serviceId.split("/")[2];
    if (providerDown.has(provider)) { await sleep(300); return fail(503, "Server.ServerProxy.ServiceFailed", `Provider ${provider} is not reachable. Data stays with the provider; try again later.`); }

    await sleep(60 + Math.random() * 160); // simulated network + signing latency
    const [status, body] = svc.handler(url.searchParams);
    const bodyStr = JSON.stringify(body);
    const requestHash = sha(req.method + path + url.search + client);
    writeLog({ ...baseLog, status, latency_ms: Date.now() - t0, request_hash: requestHash, response_hash: sha(bodyStr), response_bytes: bodyStr.length });
    return send(res, status, body, { "X-Road-Id": messageId, "X-Road-Client": client, "X-Road-Service": serviceId, "X-Road-Request-Hash": requestHash });
  }

  // ----- metaservice: who is on the network
  if (path === "/listClients") return send(res, 200, { instance: INSTANCE, members: MEMBERS });
  if (path === "/services") return send(res, 200, Object.entries(SERVICES).map(([id, s]) => ({ id, description: s.desc, allowed_clients: s.allow })));

  // ----- log + console
  if (path === "/log") { const since = Number(url.searchParams.get("since") ?? 0); return send(res, 200, { entries: log.filter((e) => e.seq > since), down: [...providerDown] }); }
  if (path === "/log/verify") return send(res, 200, verifyLog());
  if (path === "/console" || path === "/") return send(res, 200, CONSOLE_HTML);

  // ----- admin: switch a provider off/on (to answer "what if a ministry system is down?")
  const adm = path.match(/^\/admin\/provider\/([A-Z-]+)\/(up|down)$/);
  if (adm && req.method === "POST") { adm[2] === "down" ? providerDown.add(adm[1]) : providerDown.delete(adm[1]); return send(res, 200, { down: [...providerDown] }); }

  // ----- VisitKH's OWN internal API (not CamDX): save a new anonymised trip plan
  if (path === "/visitkh/trips" && req.method === "POST") {
    let t; try { t = JSON.parse(await readBody(req)); } catch { return send(res, 400, err("BadRequest", "Invalid JSON")); }
    const required = ["start_date", "end_date", "group_size"];
    const missing = required.filter((k) => t[k] === undefined);
    if (missing.length) return send(res, 400, err("BadRequest", `Missing: ${missing.join(", ")}`));
    // Whitelist fields: anything personal (name, phone, email, id) is dropped here.
    const trip = {
      trip_id: `TRIP-${String(store.VISITKH.trips.length + 1).padStart(5, "0")}`,
      created_at: new Date().toISOString(),
      province: (t.province ?? "KAMPOT").toUpperCase(),
      start_date: t.start_date, end_date: t.end_date,
      nights: Math.max(0, Math.round((new Date(t.end_date) - new Date(t.start_date)) / 86400000)),
      group_size: Number(t.group_size),
      traveller_type: t.traveller_type ?? "student",
      origin_province: t.origin_province ?? "Phnom Penh",
      budget_usd_per_person_day: Number(t.budget_usd_per_person_day ?? 40),
      vibes: Array.isArray(t.vibes) ? t.vibes : [],
      pass_purchased: Boolean(t.pass_purchased),
      opt_in_share: t.opt_in_share !== false,
    };
    store.VISITKH.trips.push(trip);
    return send(res, 201, trip);
  }
  if (path === "/visitkh/attractions") return send(res, 200, store.VISITKH.attractions);
  if (path === "/visitkh/social-candidates") return send(res, 200, store.VISITKH.social);

  // ----- VisitKH community places (user- or business-added, NOT verified)
  const withStats = (p) => {
    const n = p.reviews.length;
    return { ...p, rating: n ? +(p.reviews.reduce((s, r) => s + r.stars, 0) / n).toFixed(1) : null, review_count: n, real_votes: p.reviews.filter((r) => r.real).length, not_real_votes: p.reviews.filter((r) => r.real === false).length, verified: false };
  };
  if (path === "/visitkh/community" && req.method === "GET") return send(res, 200, store.VISITKH.community.map(withStats));
  if (path === "/visitkh/community" && req.method === "POST") {
    let b; try { b = JSON.parse(await readBody(req)); } catch { return send(res, 400, err("BadRequest", "Invalid JSON")); }
    if (!b.name || String(b.name).length > 80) return send(res, 400, err("BadRequest", "A name (max 80 characters) is required"));
    if (b.photo && (typeof b.photo !== "string" || b.photo.length > 1_500_000 || !b.photo.startsWith("data:image/"))) return send(res, 400, err("BadRequest", "Photo must be an image under about 1 MB"));
    const place = {
      id: `CP-${String(store.VISITKH.community.length + 1).padStart(2, "0")}`,
      name: String(b.name).slice(0, 80), kind: ["food", "nature", "chill", "culture", "tour", "stay"].includes(b.kind) ? b.kind : "nature",
      area: String(b.area ?? "Kampot City").slice(0, 40), lat: Number(b.lat) || null, lng: Number(b.lng) || null,
      price_usd: Number(b.price_usd) || 0, gem: !!b.gem, added_by: b.added_by === "business" ? "business" : "traveller",
      photo: b.photo ?? null, description: String(b.description ?? "").slice(0, 300), vibes: Array.isArray(b.vibes) ? b.vibes.slice(0, 3) : [], reviews: [],
    };
    store.VISITKH.community.push(place);
    return send(res, 201, withStats(place));
  }
  const rv = path.match(/^\/visitkh\/community\/(CP-\d+)\/reviews$/);
  if (rv && req.method === "POST") {
    const place = store.VISITKH.community.find((p) => p.id === rv[1]);
    if (!place) return send(res, 404, err("NotFound", "No such place"));
    let b; try { b = JSON.parse(await readBody(req)); } catch { return send(res, 400, err("BadRequest", "Invalid JSON")); }
    const stars = Math.min(5, Math.max(1, Math.round(Number(b.stars) || 0)));
    if (b.photo && (typeof b.photo !== "string" || b.photo.length > 1_500_000 || !b.photo.startsWith("data:image/"))) return send(res, 400, err("BadRequest", "Photo must be an image under about 1 MB"));
    place.reviews.push({ stars, text: String(b.text ?? "").slice(0, 300), real: b.real !== false, at: new Date().toISOString().slice(0, 10), photo: b.photo ?? null });
    return send(res, 201, withStats(place));
  }

  // ----- after-trip "human check" ratings
  if (path === "/visitkh/reviews" && req.method === "POST") {
    let b; try { b = JSON.parse(await readBody(req)); } catch { return send(res, 400, err("BadRequest", "Invalid JSON")); }
    const items = Array.isArray(b.items) ? b.items.slice(0, 40) : [];
    for (const it of items) store.VISITKH.tripReviews.push({ ref: String(it.ref ?? it.name ?? "").slice(0, 40), name: String(it.name ?? "").slice(0, 80), stars: Math.min(5, Math.max(1, Number(it.stars) || 3)), as_described: it.as_described !== false, report: !!it.report, at: new Date().toISOString() });
    return send(res, 201, { saved: items.length });
  }
  if (path === "/visitkh/reviews/summary") {
    const r = store.VISITKH.tripReviews;
    return send(res, 200, { reviews: r.length, avg_stars: r.length ? +(r.reduce((s, x) => s + x.stars, 0) / r.length).toFixed(1) : null, not_as_described: r.filter((x) => !x.as_described).length, reports: r.filter((x) => x.report).length });
  }

  send(res, 404, err("NotFound", "See /services or /console"));
});

server.listen(PORT, () => {
  console.log(`Mock CamDX gateway on http://localhost:${PORT}`);
  console.log(`  live console:  http://localhost:${PORT}/console`);
  console.log(`  services:      http://localhost:${PORT}/services`);
  console.log(`  demo date:     ${TODAY}   privacy threshold: ${K_MIN} trips`);
});

// ---------------------------------------------------------------- live console page
const CONSOLE_HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CamDX mock · live exchange log</title>
<style>
:root{--bg:#0b1220;--panel:#111a2e;--line:#22304d;--text:#e6edf7;--muted:#8a9ab8;--ok:#3fd6a8;--warn:#f5b942;--bad:#ff6b6b;--accent:#6aa8ff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
header{display:flex;justify-content:space-between;align-items:center;padding:18px 24px;border-bottom:1px solid var(--line)}
h1{font-size:18px;margin:0;letter-spacing:.3px}h1 span{color:var(--accent)}.sub{color:var(--muted);font-size:12px}
main{display:grid;grid-template-columns:300px 1fr;gap:16px;padding:16px 24px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px}
.card h2{font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);margin:0 0 10px}
.member{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.member:last-child{border:0}
.member b{display:block;font-size:13px}.member code{font-size:11px;color:var(--muted)}
button{background:transparent;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px}
button.down{border-color:var(--bad);color:var(--bad)}button:hover{border-color:var(--accent)}
.stats{display:flex;gap:18px;margin-bottom:12px}.stat b{font-size:22px;display:block}.stat span{color:var(--muted);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:12.5px}th{color:var(--muted);text-align:left;font-weight:500;padding:6px 8px;border-bottom:1px solid var(--line)}
td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}td code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px}
tr.new{animation:flash 1.2s ease-out}@keyframes flash{from{background:#1d3157}to{background:transparent}}
.s2{color:var(--ok)}.s4{color:var(--warn)}.s5{color:var(--bad)}.muted{color:var(--muted)}
#verify{margin-left:auto}
</style></head><body>
<header><div><h1>CamDX <span>mock</span> · live exchange log</h1><div class="sub">Every request is access-checked, signed by the provider and chained to the previous entry. Demo only — not the real CamDX.</div></div>
<button id="verify">Verify log chain</button></header>
<main>
<section class="card"><h2>Members</h2><div id="members"></div></section>
<section class="card">
<div class="stats"><div class="stat"><b id="n">0</b><span>exchanges</span></div><div class="stat"><b id="ok">0</b><span>successful</span></div><div class="stat"><b id="den">0</b><span>refused</span></div><div class="stat"><b id="chain">–</b><span>log chain</span></div></div>
<table><thead><tr><th>#</th><th>time</th><th>client → service</th><th>status</th><th>ms</th><th>entry hash</th></tr></thead><tbody id="rows"></tbody></table>
</section></main>
<script>
let since=0,total=0,ok=0,den=0,down=[];
const short=s=>s?s.slice(0,10)+'…':'';
async function members(){const r=await fetch('listClients').then(r=>r.json());
document.getElementById('members').innerHTML=r.members.map(m=>{const code=m.id.split('/')[2];const isDown=down.includes(code);
return '<div class="member"><div><b>'+m.name+'</b><code>'+m.id+'</code></div>'+(code==='VISITKH'?'':'<button class="'+(isDown?'down':'')+'" data-code="'+code+'">'+(isDown?'offline':'online')+'</button>')+'</div>'}).join('');
document.querySelectorAll('[data-code]').forEach(b=>b.onclick=async()=>{const c=b.dataset.code;await fetch('admin/provider/'+c+'/'+(down.includes(c)?'up':'down'),{method:'POST'});down=(await fetch('log?since='+since).then(r=>r.json())).down;members()})}
async function poll(){try{const r=await fetch('log?since='+since).then(r=>r.json());
if(JSON.stringify(r.down)!==JSON.stringify(down)){down=r.down;members()}
const tb=document.getElementById('rows');
for(const e of r.entries){since=e.seq;total++;e.status<300?ok++:den++;
const tr=document.createElement('tr');tr.className='new';
const svc=e.service.split('/').slice(2).join(' / ');const cli=(e.client||'(no client)').split('/').slice(2).join(' / ');
tr.innerHTML='<td class="muted">'+e.seq+'</td><td class="muted">'+e.time.slice(11,19)+'</td><td><code>'+cli+'</code><br><span class="muted">→</span> <code>'+svc+'</code>'+(e.error?'<br><span class="s'+String(e.status)[0]+'">'+e.error+'</span>':'')+'</td><td class="s'+String(e.status)[0]+'">'+e.status+'</td><td>'+e.latency_ms+'</td><td><code>'+short(e.entry_hash)+'</code><br><code class="muted">sig '+short(e.signature)+'</code></td>';
tb.prepend(tr)}
document.getElementById('n').textContent=total;document.getElementById('ok').textContent=ok;document.getElementById('den').textContent=den;}catch(e){}}
document.getElementById('verify').onclick=async()=>{const v=await fetch('log/verify').then(r=>r.json());const el=document.getElementById('chain');el.textContent=v.ok?'intact':'BROKEN #'+v.broken_at;el.className=v.ok?'s2':'s5'};
members();poll();setInterval(poll,1000);
</script></body></html>`;
