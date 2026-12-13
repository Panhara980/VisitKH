// Quick test of your CamDX sandbox token. Run from the visitkh-demo folder:
//   node scripts/check-sandbox.mjs
import { readFileSync } from "node:fs";

let token = process.env.CAMDX_SANDBOX_TOKEN;
if (!token) {
  try {
    const env = readFileSync(new URL("../app/.env.local", import.meta.url), "utf8");
    token = env.match(/^CAMDX_SANDBOX_TOKEN=(.+)$/m)?.[1]?.trim();
  } catch {}
}
if (!token) { console.log("No token. Add CAMDX_SANDBOX_TOKEN=... to app/.env.local"); process.exit(1); }

const BASE = "https://sbh-api.tsc.gov.kh";
const routes = ["/mot/open-api/v1/licenses", "/mot/open-api/v1/tourism-demand", "/mop/open-api/v1/geo-areas", "/mpwt/open-api/v1/incidents", "/mpwt/open-api/v1/public-alerts", "/moc/open-api/v1/organizations"];

for (const r of routes) {
  try {
    const res = await fetch(`${BASE}${r}?limit=2`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { console.log(`✗ ${res.status} ${r}  ${body.message ?? body.detail ?? ""}`); continue; }
    console.log(`✓ ${r}  total=${body.total}`);
    if (body.items?.[0]) console.log("   first:", JSON.stringify(body.items[0]).slice(0, 300));
  } catch (e) {
    console.log(`✗ ${r}  ${e.message}`);
  }
}
