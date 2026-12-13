# 🇰🇭 VisitKH — Verified Travel, Powered by CamDX

**A smarter and more trustworthy way to explore Cambodia.**

VisitKH is a tourism technology platform developed for the **CamDX Hackathon 2026**. It helps travellers plan trips, discover tourism destinations, verify licensed tourism businesses and explore Cambodia with greater confidence.

The platform integrates with the CamDX data exchange ecosystem to demonstrate how government data can support a more transparent and connected tourism experience.

## 🌏 Project Overview

Tourists often discover destinations through social media and online recommendations, but it can be difficult to determine whether tourism businesses are officially licensed.

VisitKH addresses this challenge by connecting tourism planning with licence verification and public-sector data exchange.

The initial demonstration focuses on **Kampot Province, Cambodia**.

## ✨ Key Features

### 1. Smart Trip Planning
- Plan trips based on travel dates, group size and budget.
- Discover tourism destinations and activities.
- Receive recommendations that match traveller preferences.
- View estimated travel costs.

### 2. Tourism Business Verification
- Check tourism business licence information.
- Identify active, expired, suspended and unregistered licences.
- Recommend verified businesses.
- Suggest suitable verified alternatives when a business cannot be verified.

### 3. Interactive Travel Map
- Explore destinations through an interactive map.
- View itinerary stops and travel routes.
- Replace stops with alternative destinations.

### 4. Community Tourism
- Discover hidden gems recommended by travellers.
- Add and rate community destinations.
- Identify community-submitted places separately from officially verified businesses.

### 5. VisitKH Pass
- Demonstrate a QR-based travel pass.
- Provide a concept for partner discounts and travel benefits.

### 6. Provincial Tourism Dashboard
- Display anonymised tourism demand insights.
- Support tourism planning and decision-making.
- Apply privacy protection by suppressing small groups.

### 7. CamDX Integration
- Demonstrate government-to-business data exchange.
- Connect tourism licence information and related institutional records.
- Include a dedicated official sandbox integration page.
- Demonstrate access control and server-side API authentication.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 15 | Web application framework |
| React 19 | User interface |
| TypeScript | Application development |
| Leaflet | Interactive maps |
| OpenStreetMap | Map data |
| Node.js | Backend and gateway |
| CamDX | Data exchange integration |
| Cloudflare | Deployment infrastructure |
| JSON / Supabase SQL | Demonstration data and database structure |

## 📂 Project Structure

```text
VisitKH/
├── app/                  # Next.js application
│   ├── app/              # Application pages and API routes
│   ├── components/       # Reusable UI components
│   ├── lib/              # Application logic
│   └── public/           # Images and static assets
│
├── camdx-kit/
│   ├── data/             # Demonstration datasets
│   ├── gateway/          # Mock CamDX gateway
│   ├── scripts/          # Data generation scripts
│   └── supabase/         # SQL schema and seed data
│
├── scripts/              # Sandbox verification scripts
├── ARCHITECTURE.md       # System architecture
├── SEMANTICS.md          # Data definitions
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Panhara980/VisitKH.git
cd VisitKH
```

### 2. Start the Mock CamDX Gateway

Open your first terminal:

```bash
node camdx-kit/gateway/server.mjs
```

The gateway runs at:

```text
http://localhost:4000
```

The live exchange console is available at:

```text
http://localhost:4000/console
```

### 3. Start the VisitKH Application

Open a second terminal:

```bash
cd app
npm install
npm run dev
```

Open the application:

```text
http://localhost:3000
```

## 🔗 Application Pages

| Route | Description |
|---|---|
| `/` | Main trip planner |
| `/places` | Traveller-selected places |
| `/trip` | Interactive itinerary and route map |
| `/community` | Community destinations |
| `/pass` | VisitKH QR travel pass |
| `/rate` | After-trip reviews |
| `/check` | Tourism licence verification |
| `/official` | Official CamDX sandbox integration |
| `/province` | Provincial tourism dashboard |

## 🔐 CamDX Sandbox Configuration

VisitKH includes a server-side integration with the official CamDX Hackathon sandbox.

To enable it:

1. Create `app/.env.local`.
2. Add your authorised team token:

```env
CAMDX_SANDBOX_TOKEN=your_team_token
```

3. Keep the token on the server. Never expose it in frontend code or commit it to GitHub.
4. Restart the application and open `/official`.

The optional `NEXT_PUBLIC_CAMDX_URL` setting can be used to configure the relevant CamDX gateway address. A deployed application must use a reachable production endpoint rather than `localhost`.

## 🏛️ Data and Integration Disclaimer

VisitKH contains both simulated and sandbox-connected components.

- **Mock gateway:** Demonstrates X-Road-style data exchange, access rights and exchange logging.
- **Demonstration datasets:** Include synthetic tourism businesses, licence records, events, alerts and anonymised trip plans.
- **Official sandbox:** Makes server-side requests to the CamDX Hackathon sandbox using an authorised team token. Sandbox records are provided for demonstration purposes.
- **Tourism attractions:** Include real public destinations with approximate coordinates.
- **Payments and live government transactions:** Not implemented.

The demonstration does not represent a production connection to all Cambodian government systems.

## 🔒 Privacy and Trust

VisitKH demonstrates several privacy and trust principles:

- Trip sharing is opt-in.
- Personal information is excluded from anonymised trip submissions.
- Small groups are suppressed in tourism demand reporting.
- Community-submitted places are not automatically treated as licensed businesses.
- Only appropriately verified tourism businesses qualify for verified business recommendations.
- Access permissions restrict which services can request specific information.

## 🎯 Project Vision

Our vision is to contribute to a smarter, more connected Cambodian tourism ecosystem by bringing travellers, tourism businesses and government institutions closer together through trusted digital services.

**Explore Cambodia with confidence. Discover more with VisitKH. 🇰🇭**

## 👨‍💻 Development

Developed as a project for the CamDX Hackathon 2026.

For technical documentation, see:

- `ARCHITECTURE.md`
- `SEMANTICS.md`
- `camdx-kit/README.md`

---

**VisitKH — Discover Cambodia. Travel with Confidence.**
