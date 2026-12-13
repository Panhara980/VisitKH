# VisitKH — shared meaning of the data (semantic interoperability)

Different systems can use the same word for different facts. VisitKH agrees one meaning per field before using it, and shows travellers only what that meaning supports.

## Licence status (from the MoT licence registry)

| Field / value | Meaning in VisitKH | What it does **not** mean |
|---|---|---|
| `status: "ACTIVE"` | The Ministry of Tourism lists a current tourism business licence for this business. | Not a safety inspection, tax compliance or quality rating. |
| `expires_on` | Last day the licence is valid. | — |
| `verified: true` | `status` is `ACTIVE` **and** `expires_on` is on or after the check date. Only verified businesses can be recommended. | Not "recommended by the government". |
| `status: "EXPIRED"` | The licence has passed its expiry date. | Not proof of wrongdoing. |
| `status: "SUSPENDED"` | MoT has suspended the licence. | — |
| `found: false` / `NOT_FOUND` | No licence matched this name or number in the registry. | Not proof the place is illegal; it may be a public place or a non-tourism business. |

Travellers see: **MoT verified** (verified = true), **Suspended**, **Expired**, **Not found**, plus **Public place** for attractions that need no licence and **Your stop · not verified** for places the traveller keeps themselves.

## Other fields

| Field | Source | Shared meaning |
|---|---|---|
| `licence_no` | MoT | Unique licence identifier, e.g. `MOT-KPT-GH-2025-0031` (fictional format). |
| `category` | MoT | One of hotel, guesthouse, homestay, resort, tour_guide, tour_operator, transport, restaurant. |
| `price_usd` + `price_unit` | MoT listing (simulated) | Indicative price in USD for the stated unit (night, day, person). |
| `province` | All | Province code, e.g. `KAMPOT`. |
| `start`, `end` (events) | PDT-KAMPOT | Local dates (Cambodia, UTC+7), inclusive. |
| `severity`, `affects` (alerts) | MoWRaM | Severity level; attraction IDs the alert applies to. |
| `planned_visitors` | VisitKH | Sum of group sizes of **opted-in** VisitKH trip plans overlapping the period. A leading indicator, **not** a total visitor count. |
| `share_of_visitors` | VisitKH | Fraction of planned visitors in a group; groups under 20 trips are merged into "other". |

## Mapping other formats

If another system sends a different status format (for example `status: 1` or `active: false`), VisitKH maps it to the shared values above **only when the meaning is confirmed** with the data owner. Unknown values are treated as not verified.

## Alignment with the official CamDX Hackathon sandbox catalogue

VisitKH's mock gateway and the official sandbox describe licences differently. The `/official` screen uses the sandbox fields directly and applies the same meaning:

| VisitKH mock field | Sandbox field (MOT `License`) | Shared meaning |
|---|---|---|
| `licence_no` | `license_number` | Permit number shown to travellers |
| — | `id` (`LICENSE-NNNN`) | Record identifier used for links |
| `category` (hotel, guide…) | `license_type` (`TOURISM`, `DOCTOR`, `CLINIC`, `PRODUCT`, `OTHER`) | Only `TOURISM` licences can make a business "MoT verified" |
| `issued_on` / `expires_on` | `issued_date` / `expiry_date` | Validity window |
| `status`: ACTIVE / EXPIRED / SUSPENDED | `status`: ACTIVE / EXPIRED / SUSPENDED / **REVOKED** | REVOKED is treated like SUSPENDED: never recommended |
| `verified` | computed | `license_type = TOURISM` **and** `status = ACTIVE` **and** `expiry_date ≥ today`. A record marked ACTIVE with a past expiry date is shown as **expired**. |
| — | `holder_type`, `holder_id` | Link to MOC `Organization` (or a person; VisitKH does not request person data) |

Linked records used as extra trust signals (never a substitute for the licence):

- **MOC `Organization`** via `holder_id`: legal name, kind, status, `area_id`.
- **MEF tax registration / patent** via `GET /moc/open-api/v1/organizations/{id}/tax-registrations` and `/patents`.
- **MOP `GeoArea`** (`GEO-AREA-NNNN`, level PROVINCE/DISTRICT/COMMUNE/VILLAGE) is the shared key for MPWT `Incident` and `PublicAlert` and MOT `TourismDemand`.
- MPWT `Incident.status` REPORTED / VERIFIED / IN_PROGRESS count as **open**; RESOLVED / REJECTED do not. `PublicAlert.status = ACTIVE` only.
- MOT `TourismDemand.trip_count` is an official monthly aggregate (small cells suppressed); VisitKH `planned_visitors` is a forward-looking signal. They are shown side by side, never added together.
