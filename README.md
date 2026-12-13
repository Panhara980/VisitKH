# VisitKH — verified travel, powered by CamDX

**CamDX Hackathon 2026 · Techo Startup Center × MEF · 12–13 December 2026**

VisitKH plans trips in Kampot using only tourism businesses licensed by the Ministry of Tourism, checked through (simulated) CamDX data exchange. Travellers can add places they already love: licensed ones go in, unlicensed ones get verified alternatives that fit their budget. With consent, anonymised trip plans flow back to the provincial tourism office as a CamDX service.

## Run it (2 terminals, Node 18+)

```bash
# Terminal 1: mock CamDX gateway (no install needed)
node camdx-kit/gateway/server.mjs
# live exchange log: http://localhost:4000/console

# Terminal 2: the VisitKH app
cd app
npm install
npm run build && npm start      # or: npm run dev
# open http://localhost:3000
```

Pages: `/` plan · `/places` places you already love · `/trip` route map (tap any pin or number to swap a place) · `/community` hidden gems added and rated by travellers · `/pass` VisitKH Pass with QR · `/rate` after-trip human check · `/check` licence check · `/official` **official sandbox data** · `/province` provincial dashboard (open on a laptop-width window).

### Official CamDX Hackathon sandbox (team token)

1. Open `app/.env.local` and paste the team token after `CAMDX_SANDBOX_TOKEN=` (no spaces, no quotes).
2. Test it: `node scripts/check-sandbox.mjs` (each line should start with ✓).
3. Restart the app. Open `/official`.

The token is used only on the server (`app/app/api/sandbox/...`), never sent to the browser, and `.env.local` is git-ignored. The bridge only allows the providers VisitKH needs: MOT, MPWT, MOP, MOC, MEF and MOH (facility lists only). Requests to any other provider (e.g. MOI person data) are refused by design.

**How to verify the integration is live**
- The terminal running the app prints one line per sandbox call: `[CamDX sandbox] 13:02:11  GET /mot/open-api/v1/licenses…  →  200 OK  (214 ms)`.
- In the browser's Network tab, each `/api/sandbox/...` response carries `X-Sandbox-Url` (the CamDX endpoint called) and `X-Sandbox-Ms`.
- The same licence numbers appear in the organisers' API docs (https://sbh-api.tsc.gov.kh/docs).
- With the token removed, `/official` shows no data; the rest of the app keeps working on the simulated gateway.

If you change the gateway address, set `NEXT_PUBLIC_CAMDX_URL` in `app/.env.local`.

## Host it online (link works with your laptop off)

The root `package.json` builds the app and starts the app and the gateway together:
- Build command: `npm run build`
- Start command: `npm start` (the app listens on `$PORT`; the gateway runs inside on 4000)
- Environment variable: `CAMDX_SANDBOX_TOKEN` (set it in the host's dashboard, never in Git)

Tested with Render (free web service). Free services sleep after a while without visitors; the first visit then takes about a minute.

## Share a public link (while your laptop runs the demo)

The app forwards all gateway calls through itself (`/gw/...`), so only port 3000 needs to be public.

1. Start the gateway and the app as usual.
2. In a third terminal: `npx cloudflared tunnel --url http://localhost:3000`
3. Copy the `https://….trycloudflare.com` link it prints and share it. It works on any phone or laptop.

The link stops working when you close that terminal or your laptop sleeps. The gateway's admin buttons (switching a ministry offline) are blocked through the link; use http://localhost:4000/console on your own laptop for those. People using the link can open the Official tab, which calls the CamDX sandbox with your token on your laptop (the token itself is never sent to them).

## Demo path (5 minutes: about 2½ minutes of demo)

Tip: tap **ខ្មែរ** at the top to show the Khmer version at any point.

1. **Plan** (`/` → `/places`): Phnom Penh → Kampot, 18–20 Dec, 4 people, $40/day. Paste *Secret Riverside Glamping KH* (from TikTok): **no MoT licence**, with verified alternatives that fit the budget.
2. **Trip** (`/trip`): $111 each, 7/7 stops licensed. Saturday shows the MoWRaM rain alert and Bokor moved to the morning. Tap a pin to swap a stop.
3. **CamDX live** (`/official`): tap a licence and watch MOT → MOC → MEF fill in from the official sandbox, each with its endpoint and response time; the terminal prints a `200 OK` line per call. Open *Area safety* for MPWT incidents/alerts and MOH facilities.
4. **Province** (`/province` + http://localhost:4000/console): opt-in demand (tick *Share my trip anonymously* before **Save trip** to see 340 → 344), groups under 20 hidden, every exchange signed and hash-chained. Switch MoT offline to show the app fails safely.

Licence check (`/check`): *Fast Bokor Moto Tours* → **SUSPENDED**, hidden from every trip.

## What is real and what is simulated

| Part | Status |
|---|---|
| Trip planner data exchange (Plan, Places, Trip, Check, Province) | **Simulated.** `camdx-kit/gateway` imitates X-Road REST calls (`/r1/{serviceId}`, `X-Road-Client` header, access rights, signed log) and represents simulated authorised data exchange, because the sandbox has no Kampot businesses. |
| USD → riel exchange rate | **Simulated.** `CAMDX/GOV/NBC/exchange-rates/officialRate` on the mock gateway returns 4,100 KHR per USD (set `USD_KHR` to change it). Every price shows riel beside dollars. The CamDX sandbox has no exchange-rate data; in production this would be the National Bank of Cambodia's official daily rate. |
| MoT licence registry, provincial events, MoWRaM alerts | **Simulated** institutional APIs with **participant-created synthetic data**. |
| Business names, guides, licence numbers, phones | **Fictional** (participant-created). |
| Attractions (Bokor, Secret Lake, etc.) | Real public places; coordinates approximate. |
| Trip plans used for the dashboard (396) | **Synthetic** (generated by `camdx-kit/scripts/generate-data.mjs`). No real citizen data. |
| Map tiles | OpenStreetMap (© OpenStreetMap contributors), needs internet. |
| Trip planner | Rule-based (no AI service needed); uses only verified data. |
| Official sandbox (`/official`) | Real calls to the **CamDX Hackathon sandbox API** (sbh-api.tsc.gov.kh) with the team token. Its data is fictional, provided by the organisers. |
| Payments, CamDigiKey, KHQR, live government systems | **Not implemented** (planned). |

## Declaration of AI-generated and pre-existing components

- **Pre-existing before the event (prepared 7–11 Dec 2026):** the mock CamDX gateway, the synthetic Kampot dataset, the UI design, and the first version of this app (all 5 screens and the rule-based planner).
- **AI assistance:** these components were produced with significant help from an AI assistant (Claude by Anthropic). The team reviewed, ran and tested the code and takes responsibility for it.
- **Built during the event (12 Dec 2026):** English / Khmer language switch (with an offline Khmer font); redesigned Plan screen (Kampot photo, stickers, traveller quick picks up to 30, budget presets in USD and riel, Places in Kampot carousel); journey Overview (getting there by licensed bus / van / taxi / group van with per-person cost, where to sleep, where to eat); integration with the official CamDX Hackathon sandbox API: server-side token bridge with purpose limitation, the `/official` screen (MOT licence → MOC organisation → MEF tax registration/patent trust chain; MPWT incidents and public alerts and MOT tourism demand by MOP area), semantic mapping to the sandbox catalogue (SEMANTICS.md), and `scripts/check-sandbox.mjs`. Also made with AI assistance and reviewed by the team.
- **Also built on 12 Dec (evening):** trip sharing changed to opt-in (box starts unticked); fonts bundled for offline use; a log line in the terminal for every sandbox call; the pitch deck. Also made with AI assistance and reviewed by the team.
- **Also built on 12 Dec:** place-type icons with numbers on the map; tap a stop to swap it for a similar place within budget; per-day getting-around options (walk, bicycle, scooter, tuk-tuk) with cost and time; tight-budget help with one-tap savings; community hidden gems (traveller- and business-added, rated, photos, "is it real?" votes, milestones), shown in trips only when well rated and never counted as licensed; VisitKH Pass with QR (simulated payment); after-trip "human check" ratings and problem reports; MOH health facilities near each area (facility data only).
- _[team: add anything else you build or change on 12–13 Dec]_

## Documents

- `ARCHITECTURE.md` — data-flow diagram and CamDX services
- `SEMANTICS.md` — what each status and field means (semantic interoperability)
- `camdx-kit/README.md` — gateway API, services, data files
- `camdx-kit/data/` — all synthetic data (JSON), `camdx-kit/supabase/` — SQL version

## Business model (for the pitch)

| Stream | Who pays | How it works |
|---|---|---|
| **VisitKH Pass** | Travellers (optional) | One subscription per trip (demo: $5/person). Show one QR at partners, get a discount (demo: 15%), no paying one by one. |
| **Partner commission** | Licensed restaurants, stays, tours, transport | A small commission on bookings and Pass redemptions. **Commission never changes ranking**: verified status and fit decide what is shown. |
| **Verified business tools** | Licensed businesses | Free basic listing; paid tier for photos, booking calendar and demand insights. |
| **Insight reports** (later) | Associations, investors | Deeper anonymised trends. The provincial dashboard stays free. |

Community places are free to add. A business that adds itself is shown as **not licensed** until its MoT licence is verified through CamDX.

## Trust model

1. **Recommended** = verified MoT tourism licence (CamDX) or a public place.
2. **Community gem** = added by travellers or businesses, clearly labelled *not verified*, only auto-suggested when rated 4+ with no "not real" votes, and never for stays or tours.
3. **Human check** = travellers rate each place after the trip (real? as described? report a problem). Reports flag a place for review.

## Photos

`app/public/kampot-riverside.webp` and `app/public/places/*.jpg` were supplied by the team. Confirm you have the right to use each one and credit the photographers in the deck. The Seahorse and Giant Hands locations are marked "location to confirm".
