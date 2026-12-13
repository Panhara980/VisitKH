# VisitKH — architecture and data flow

Each institution keeps its own data. VisitKH never copies government registries: it asks through CamDX, with permission, and every exchange is logged. VisitKH also **provides** a service back to government.

```mermaid
flowchart LR
  T["Traveller<br/>(VisitKH app)"] --> APP["VisitKH<br/>trip-planner"]
  subgraph CAMDX["CamDX (simulated security servers)"]
    direction TB
    GW["Access check · signature · hash-chained log"]
  end
  APP -- "checkLicence / listLicensed" --> GW --> MOT[("Ministry of Tourism<br/>licence registry")]
  APP -- "listEvents" --> GW --> PDT[("Kampot Provincial Dept.<br/>of Tourism · events")]
  APP -- "activeAlerts" --> GW --> MOW[("MoWRaM<br/>weather alerts")]
  APP -- "anonymised, opted-in trips" --> VK[("VisitKH<br/>demand-insights")]
  DASH["Provincial dashboard<br/>(PDT-KAMPOT)"] -- "plannedDemand" --> GW --> VK
  OSM["OpenStreetMap tiles"] -.-> T
```

## Services (all simulated)

| Provider | Service | Consumer allowed | Purpose |
|---|---|---|---|
| `CAMDX/GOV/MOT/licence-registry` | `checkLicence`, `listLicensed` | `CAMDX/COM/VISITKH/trip-planner` | Is this business licensed? Which licensed places fit? |
| `CAMDX/GOV/PDT-KAMPOT/events` | `listEvents` | VisitKH trip-planner | Events during the trip |
| `CAMDX/GOV/MOWRAM/alerts` | `activeAlerts` | VisitKH trip-planner | Weather that changes the plan |
| `CAMDX/COM/VISITKH/demand-insights` | `plannedDemand` | MoT and PDT-KAMPOT dashboards only | Anonymised planned demand, groups under 20 trips hidden |

## Privacy and security

- Requests carry an `X-Road-Client` identity and are refused (403) without an access right.
- Every exchange is signed by the provider (HMAC in the mock) and chained to the previous log entry (tamper-evident).
- Trip plans hold no names, phones or IDs; personal fields are dropped on save; only opted-in trips are counted; groups under 20 trips are hidden.
- If a provider is down, VisitKH shows an error and never falls back to unverified places.

## User journey

Plan → Places you already love (licence check + verified alternatives) → Route map (licences + events + weather) → Save & share anonymously → Province sees planned demand.
