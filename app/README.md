# VisitKH app (Next.js)

See ../README.md for how to run the whole demo.

```bash
npm install
npm run dev   # http://localhost:3000 (start the gateway first)
```

- `app/` pages: `/`, `/places`, `/trip`, `/check`, `/province`
- `lib/camdx.ts` every CamDX call (X-Road-Client header)
- `lib/planner.ts` rule-based trip planner (verified data only)
- `components/RouteMap.tsx` Leaflet + OpenStreetMap route
