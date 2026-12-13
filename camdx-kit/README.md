# VisitKH × CamDX — Kampot mock data + mock CamDX gateway

Hackathon kit for **CamDX Hackathon 2026 (12–13 Dec)**. It gives you:

- a **Kampot dataset** (licensed businesses, public attractions, events, weather alerts, 396 anonymised trip plans)
- a **mock CamDX gateway** that behaves like X-Road: service paths, `X-Road-Client` header, access rights, signed hash-chained log, and a **live console** to show on stage

> Everything is **mock**. Business names, guides, licence numbers and phone numbers are fictional. Attractions are real places with approximate coordinates. Events and alerts are illustrative. This has no connection to the real CamDX. Say so on stage.

## Quick start (no install needed, Node 18+)

```bash
node gateway/server.mjs                  # http://localhost:4000
DEMO_DATE=2026-12-13 node gateway/server.mjs   # pin "today" for licence-expiry checks
```

Open **http://localhost:4000/console** on a second screen during the pitch. Every call your app makes appears live.

Regenerate the data (same output every time): `node scripts/generate-data.mjs`

## The demo weekend matches your slide

`plannedDemand` for **Kampot, 18–20 Dec 2026** returns:

| | |
|---|---|
| planned visitors | **340** (100 trips) |
| students | **60%** |
| avg budget | **$45 / person / day** |
| top origins | Phnom Penh, Siem Reap, Takeo |

## Network members

| Member | ID | Role |
|---|---|---|
| Ministry of Tourism | `CAMDX/GOV/MOT` | provides `licence-registry`, consumes via `tourism-dashboard` |
| Kampot Provincial Dept. of Tourism | `CAMDX/GOV/PDT-KAMPOT` | provides `events`, consumes via `dashboard` |
| MoWRaM | `CAMDX/GOV/MOWRAM` | provides `alerts` |
| VisitKH | `CAMDX/COM/VISITKH` | consumes via `trip-planner`, **gives back** via `demand-insights` |

## Services

All calls: `GET http://localhost:4000/r1/{serviceId}?query` with header `X-Road-Client: {client}`.

| Service | Who may call it | Query |
|---|---|---|
| `CAMDX/GOV/MOT/licence-registry/checkLicence` | VisitKH trip-planner | `licenceNo=` or `name=` → `ACTIVE`, `EXPIRED`, `SUSPENDED` or `NOT_FOUND` |
| `CAMDX/GOV/MOT/licence-registry/listLicensed` | VisitKH trip-planner | `category=hotel,guesthouse` `vibe=nature` `maxPrice=50` (only verified ones come back) |
| `CAMDX/GOV/PDT-KAMPOT/events/listEvents` | VisitKH trip-planner | `from=2026-12-18&to=2026-12-20` |
| `CAMDX/GOV/MOWRAM/alerts/activeAlerts` | VisitKH trip-planner | `from=&to=` or `date=` |
| `CAMDX/COM/VISITKH/demand-insights/plannedDemand` | MoT dashboard, Kampot dashboard | `province=KAMPOT&from=&to=` |

Other endpoints:

- `/listClients`, `/services`, `/r1/{instance}/{class}/{member}/{subsystem}/listMethods`: who is on the network and what they offer
- `/log`, `/log/verify`: exchange log and hash-chain check
- `POST /admin/provider/MOT/down` (or `/up`): switch a provider off. The console has buttons for this.
- **VisitKH's own API (not CamDX):** `POST /visitkh/trips` saves an anonymised trip plan. Any `name`, `phone`, etc. sent is dropped. `GET /visitkh/attractions` and `GET /visitkh/social-candidates` (viral places with no licence) are also available.

### Example calls

```bash
C='X-Road-Client: CAMDX/COM/VISITKH/trip-planner'
curl -H "$C" "localhost:4000/r1/CAMDX/GOV/MOT/licence-registry/listLicensed?category=guesthouse,homestay&maxPrice=20"
curl -H "$C" "localhost:4000/r1/CAMDX/GOV/MOT/licence-registry/checkLicence?name=Secret%20Riverside%20Glamping%20KH"   # NOT_FOUND

P='X-Road-Client: CAMDX/GOV/PDT-KAMPOT/dashboard'
curl -H "$P" "localhost:4000/r1/CAMDX/COM/VISITKH/demand-insights/plannedDemand?province=KAMPOT&from=2026-12-18&to=2026-12-20"
```

## Using it from Next.js

```ts
// lib/camdx.ts
const GATEWAY = process.env.CAMDX_URL ?? "http://localhost:4000";

export async function camdx<T>(serviceId: string, params: Record<string, string>, client = "CAMDX/COM/VISITKH/trip-planner"): Promise<T> {
  const res = await fetch(`${GATEWAY}/r1/${serviceId}?${new URLSearchParams(params)}`, {
    headers: { "X-Road-Client": client },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${res.headers.get("X-Road-Error")}: ${(await res.json()).message}`);
  return res.json();
}

// usage
const stays  = await camdx("CAMDX/GOV/MOT/licence-registry/listLicensed", { category: "hotel,guesthouse,homestay,resort", maxPrice: "40" });
const events = await camdx("CAMDX/GOV/PDT-KAMPOT/events/listEvents", { from: "2026-12-18", to: "2026-12-20" });
const alerts = await camdx("CAMDX/GOV/MOWRAM/alerts/activeAlerts", { from: "2026-12-18", to: "2026-12-20" });
const demand = await camdx("CAMDX/COM/VISITKH/demand-insights/plannedDemand",
  { province: "KAMPOT", from: "2026-12-18", to: "2026-12-20" }, "CAMDX/GOV/PDT-KAMPOT/dashboard");
```

## AI rule: grounding prompt for the itinerary

Send the LLM only verified data and make it answer with IDs. Then **check every ID in code** before showing the plan.

```
You are VisitKH's trip planner. Build a day-by-day itinerary for Kampot.
RULES
1. Only use places from VERIFIED_BUSINESSES and ATTRACTIONS below. Never invent a place.
2. Refer to each place by its licence_no or attraction id.
3. Respect ALERTS: move or drop activities at affected places and times.
4. Include EVENTS that match the traveller's dates and vibes.
5. Keep the total within the budget per person per day. Show cost per activity.
Return JSON only: {"days":[{"date":"","items":[{"time":"","ref":"","what":"","cost_usd":0}]}],"total_cost_usd":0}

TRAVELLER: {startPoint, dates, groupSize, budgetPerDay, vibes}
VERIFIED_BUSINESSES: {listLicensed result}
ATTRACTIONS: {attractions.json}
EVENTS: {listEvents result}
ALERTS: {activeAlerts result}
```

After the response: drop any item whose `ref` is not in the lists you sent. That's your proof that the AI cannot recommend an unlicensed business.

## Built-in demo moments

1. **Trust check:** `checkLicence` on *Secret Riverside Glamping KH* (viral on TikTok) → `NOT_FOUND`. On *Fast Bokor Moto Tours* → `SUSPENDED`. Neither can appear in a trip.
2. **Alert changes the plan:** the 19 Dec heavy-rain alert on Bokor moves the mountain visit to the morning.
3. **Give back:** create a trip in the app (`POST /visitkh/trips`), refresh the dashboard, and planned visitors goes from 340 → 344.
4. **Access rights:** VisitKH calling its own demand service as `trip-planner` gets `403 AccessDenied`. Only government dashboards may read it.
5. **Privacy:** a quiet weekday returns `suppressed: true`. Any group under 20 trips shows as "other (hidden)".
6. **Resilience:** switch MoT offline in the console. The app gets `503 ServiceFailed` and should show "licence check unavailable, try again" instead of unverified places.
7. **Tamper evidence:** click **Verify log chain** → `intact`.

## Files

```
data/businesses.json        29 MoT licences (26 active, 2 expired, 1 suspended), fictional
data/social_listings.json   3 viral places with no licence, fictional
data/attractions.json       12 public places in Kampot, real, approximate coordinates
data/events.json            5 provincial events, illustrative
data/alerts.json            3 MoWRaM alerts, illustrative
data/trip_plans.json        396 anonymised trip plans (26 opted out, never counted)
gateway/server.mjs          mock CamDX gateway + live console
scripts/generate-data.mjs   regenerates data/ and supabase/seed.sql
supabase/schema.sql         tables for Supabase
supabase/seed.sql           inserts for all tables
```

Settings: `GATEWAY_PORT` (default 4000), `DEMO_DATE` (default today), `K_MIN` privacy threshold (default 20).
