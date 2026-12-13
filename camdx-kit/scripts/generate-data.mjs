// VisitKH × CamDX — Kampot mock dataset generator
// Run:  node scripts/generate-data.mjs
// Output: data/*.json and supabase/seed.sql
//
// All BUSINESSES, PEOPLE, LICENCE NUMBERS and PHONE NUMBERS are FICTIONAL.
// Public attractions are real places with approximate coordinates.
// Trip plans are synthetic and contain no personal data.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(ROOT, "data"), { recursive: true });
mkdirSync(join(ROOT, "supabase"), { recursive: true });

// ---------- deterministic random (same data every run) ----------
let seed = 20261212;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => a + rand() * (b - a);
const int = (a, b) => Math.floor(between(a, b + 1));
const weighted = (pairs) => {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of pairs) if ((r -= w) <= 0) return v;
  return pairs[pairs.length - 1][0];
};
const pickSome = (arr, n) => [...arr].sort(() => rand() - 0.5).slice(0, n);
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

// ---------- 1. Ministry of Tourism licence registry (FICTIONAL) ----------
// status: ACTIVE | EXPIRED | SUSPENDED
const b = (category, code, n, name, extra) => ({
  licence_no: `MOT-KPT-${code}-${extra.year ?? 2025}-${String(n).padStart(4, "0")}`,
  name,
  category,
  province: "KAMPOT",
  status: extra.status ?? "ACTIVE",
  issued_on: extra.issued ?? `${extra.year ?? 2025}-0${(n % 9) + 1}-15`,
  expires_on: extra.expires ?? `${(extra.year ?? 2025) + 3}-0${(n % 9) + 1}-14`,
  district: extra.district ?? "Kampot City",
  lat: extra.lat,
  lng: extra.lng,
  price_usd: extra.price,          // per night (stay), per day (guide/tour), per person (restaurant/transport)
  price_unit: extra.unit,
  vibes: extra.vibes,
  languages: extra.languages ?? ["km", "en"],
  phone: `+855 12 000 ${String(100 + n).padStart(3, "0")}`, // fictional
  description: extra.desc,
  ...(extra.route ? { route: extra.route } : {}), // intercity transport: mode, departures, duration, pricing basis
});

const businesses = [
  // ---- accommodation ----
  b("hotel", "HTL", 12, "Durian Circle Boutique Hotel", { lat: 10.6121, lng: 104.1826, price: 38, unit: "night", vibes: ["chill", "culture"], desc: "Small hotel steps from the riverside and old market." }),
  b("hotel", "HTL", 18, "Preaek Kampong Bay Riverside Hotel", { lat: 10.6158, lng: 104.1789, price: 55, unit: "night", vibes: ["chill", "food"], desc: "River-view rooms, sunset deck, walking distance to night food." }),
  b("hotel", "HTL", 23, "Bokor Gate Mountain View Hotel", { district: "Teuk Chhou", lat: 10.6302, lng: 104.1391, price: 72, unit: "night", vibes: ["nature", "chill"], desc: "Quiet hotel on the road to Bokor with mountain views." }),
  b("guesthouse", "GH", 31, "Green Pepper Riverside Guesthouse", { lat: 10.6189, lng: 104.1772, price: 14, unit: "night", vibes: ["chill", "nightlife"], desc: "Budget riverside guesthouse popular with students." }),
  b("guesthouse", "GH", 34, "Old Bridge Backpacker House", { lat: 10.6149, lng: 104.1806, price: 8, unit: "night (dorm)", vibes: ["nightlife", "adventure"], desc: "Dorms and private rooms, kayak hire at the door." }),
  b("guesthouse", "GH", 39, "Salt Field Family Guesthouse", { district: "Kampot (rural)", lat: 10.5874, lng: 104.2214, price: 18, unit: "night", vibes: ["culture", "nature"], desc: "Family-run rooms next to the salt fields." }),
  b("homestay", "HS", 42, "Teuk Chhou Village Homestay", { district: "Teuk Chhou", lat: 10.6688, lng: 104.1296, price: 12, unit: "night", vibes: ["culture", "nature"], desc: "Stay with a local family, home-cooked Khmer dinner included." }),
  b("homestay", "HS", 45, "Kon Sat Pepper Farm Stay", { district: "Kampong Trach", lat: 10.5562, lng: 104.3907, price: 20, unit: "night", vibes: ["food", "nature"], desc: "Farm stay among pepper vines, harvest walk in the morning." }),
  b("resort", "RS", 51, "River Bend Eco Bungalows", { district: "Teuk Chhou", lat: 10.6511, lng: 104.1617, price: 45, unit: "night", vibes: ["nature", "chill"], desc: "Wooden bungalows on the river, solar-powered." }),
  b("resort", "RS", 55, "Kampot Jungle Treehouse Resort", { district: "Teuk Chhou", lat: 10.6602, lng: 104.1498, price: 65, unit: "night", vibes: ["nature", "adventure"], desc: "Treehouse rooms, river swimming platform." }),

  // ---- licensed tour guides (fictional people) ----
  b("tour_guide", "TG", 61, "Guide: Sok Dara", { price: 30, unit: "day", vibes: ["nature", "adventure"], languages: ["km", "en"], lat: 10.6104, lng: 104.1815, desc: "Bokor National Park trekking guide." }),
  b("tour_guide", "TG", 64, "Guide: Chea Sreymom", { price: 25, unit: "day", vibes: ["culture", "food"], languages: ["km", "en", "fr"], lat: 10.6104, lng: 104.1815, desc: "Pepper farms, salt fields and local food tours." }),
  b("tour_guide", "TG", 67, "Guide: Lim Vannak", { price: 28, unit: "day", vibes: ["culture"], languages: ["km", "en", "zh"], lat: 10.6104, lng: 104.1815, desc: "Cave temples and Kampot heritage history." }),
  b("tour_guide", "TG", 69, "Guide: Phan Sokunthea", { price: 25, unit: "day", vibes: ["adventure", "nature"], languages: ["km", "en"], lat: 10.6104, lng: 104.1815, desc: "Kayaking, river and firefly evening trips." }),

  // ---- travel agencies / tour operators ----
  b("tour_operator", "TO", 71, "Kampot River Tours Co.", { price: 15, unit: "person", vibes: ["chill", "nature"], lat: 10.6147, lng: 104.1799, desc: "Sunset and firefly boat cruises." }),
  b("tour_operator", "TO", 74, "Bokor Explorer Travel", { price: 22, unit: "person", vibes: ["nature", "adventure"], lat: 10.6118, lng: 104.1833, desc: "Day trips up Bokor Mountain by minivan or motorbike convoy." }),
  b("tour_operator", "TO", 77, "Southern Coast Paddle Club", { price: 12, unit: "person", vibes: ["adventure"], lat: 10.6201, lng: 104.1764, desc: "Kayak and stand-up paddle rentals with safety briefing." }),

  // ---- licensed tourist transport ----
  b("transport", "TR", 81, "Capital–Kampot Express Van", { price: 10, unit: "person (Phnom Penh → Kampot)", vibes: [], lat: 10.6097, lng: 104.1841, desc: "Daily licensed minivans from Phnom Penh, 3–4 hours.",
    route: { from: "Phnom Penh", mode: "van", departures: ["07:30", "10:00", "14:00"], duration_h: 3.5, per: "person", capacity: 1, pickup: "Phnom Penh Central Market office" } }),
  b("transport", "TR", 87, "Southern Star Bus", { price: 8, unit: "person (Phnom Penh → Kampot)", vibes: [], lat: 10.6092, lng: 104.1850, desc: "Air-conditioned coach with toilet and Wi-Fi, 4 hours.",
    route: { from: "Phnom Penh", mode: "bus", departures: ["07:00", "09:30", "13:00", "16:00"], duration_h: 4, per: "person", capacity: 1, pickup: "Phnom Penh Olympic Stadium stop" } }),
  b("transport", "TR", 88, "Kampot Private Taxi Co.", { price: 50, unit: "car, up to 4 people (Phnom Penh → Kampot)", vibes: [], lat: 10.6101, lng: 104.1836, desc: "Door-to-door licensed taxi, about 2 h 45.",
    route: { from: "Phnom Penh", mode: "taxi", departures: ["any time"], duration_h: 2.75, per: "vehicle", capacity: 4, pickup: "Your address in Phnom Penh" } }),
  b("transport", "TR", 89, "Mekong Group Van Hire", { price: 95, unit: "van, up to 12 people (Phnom Penh → Kampot)", vibes: [], lat: 10.6115, lng: 104.1846, desc: "Private 15-seat van with driver for groups.",
    route: { from: "Phnom Penh", mode: "group van", departures: ["any time"], duration_h: 3, per: "vehicle", capacity: 12, pickup: "Your address in Phnom Penh" } }),
  b("transport", "TR", 84, "Kampot Tuk-Tuk Cooperative", { price: 12, unit: "half day", vibes: [], lat: 10.6110, lng: 104.1820, desc: "Registered drivers, fixed half-day and full-day prices." }),
  b("transport", "TR", 85, "Kampot Bike Hire", { price: 2, unit: "day", vibes: ["nature", "chill"], lat: 10.6125, lng: 104.1809, desc: "City bicycles with locks and helmets." }),
  b("transport", "TR", 86, "Coastline Scooter Rental", { price: 7, unit: "day", vibes: ["adventure"], lat: 10.6131, lng: 104.1812, desc: "Scooter rental with helmets included." }),

  // ---- tourism restaurants ----
  b("restaurant", "RT", 91, "Riverside Pepper Crab Kitchen", { price: 9, unit: "person", vibes: ["food"], lat: 10.6142, lng: 104.1794, desc: "Kampot pepper crab and seafood." }),
  b("restaurant", "RT", 93, "Old Market Noodle House", { price: 3, unit: "person", vibes: ["food", "culture"], lat: 10.6106, lng: 104.1803, desc: "Kuy teav and Khmer breakfasts." }),
  b("restaurant", "RT", 95, "Salt & Pepper Khmer Table", { price: 6, unit: "person", vibes: ["food", "culture"], lat: 10.6128, lng: 104.1816, desc: "Traditional Khmer dishes with local pepper." }),
  b("restaurant", "RT", 97, "Bokor Viewpoint Café", { district: "Bokor", price: 7, unit: "person", vibes: ["nature", "chill"], lat: 10.6238, lng: 104.0302, desc: "Coffee and lunch at the top of Bokor." }),
  b("restaurant", "RT", 98, "Night Lantern Riverside Bar", { price: 8, unit: "person", vibes: ["nightlife", "chill"], lat: 10.6165, lng: 104.1784, desc: "Riverside drinks and live acoustic music on weekends." }),
  b("restaurant", "RT", 99, "Green Leaf Vegetarian Café", { price: 5, unit: "person", vibes: ["food", "chill"], lat: 10.6115, lng: 104.1829, desc: "Vegetarian Khmer and Western food." }),

  // ---- NOT verified: used to show the trust check working ----
  b("guesthouse", "GH", 36, "Sunset Hammock Guesthouse", { status: "EXPIRED", year: 2022, expires: "2025-08-31", lat: 10.6177, lng: 104.1778, price: 9, unit: "night", vibes: ["chill"], desc: "Licence expired — must not appear in itineraries." }),
  b("tour_operator", "TO", 79, "Fast Bokor Moto Tours", { status: "SUSPENDED", lat: 10.6124, lng: 104.1838, price: 18, unit: "person", vibes: ["adventure"], desc: "Licence suspended after safety complaints — must not appear." }),
  b("tour_guide", "TG", 63, "Guide: Keo Rithy", { status: "EXPIRED", year: 2021, expires: "2024-12-31", lat: 10.6104, lng: 104.1815, price: 20, unit: "day", vibes: ["nature"], desc: "Licence expired — must not appear." }),
];

// Places that are popular on social media but NOT in the MoT registry (fictional).
// The VisitKH app holds these as "candidate" places; the licence check returns NOT_FOUND.
const socialListings = [
  { source: "TikTok", name: "Secret Riverside Glamping KH", category: "accommodation", claimed_price_usd: 25, note: "Viral video, no licence on record." },
  { source: "Google Maps", name: "Bokor Night Jeep Adventure", category: "tour_operator", claimed_price_usd: 35, note: "Many reviews, no licence on record." },
  { source: "Facebook", name: "Kampot Cheap Rooms 5$", category: "guesthouse", claimed_price_usd: 5, note: "Facebook page only, no licence on record." },
];

// ---------- 2. Public attractions (real places, approximate coordinates) ----------
const attractions = [
  { id: "ATT-01", name: "Preah Monivong Bokor National Park", type: "national_park", lat: 10.6270, lng: 104.0280, entry_fee_usd: 0, vibes: ["nature", "adventure"], best_time: "morning", duration_h: 5, note: "Old French hill station, viewpoints, cool weather." },
  { id: "ATT-02", name: "Popokvil Waterfall", type: "waterfall", lat: 10.6520, lng: 104.0490, entry_fee_usd: 0, vibes: ["nature"], best_time: "morning", duration_h: 1.5, note: "On Bokor Mountain; stronger after rain." },
  { id: "ATT-03", name: "Teuk Chhou Rapids", type: "river", lat: 10.6700, lng: 104.1300, entry_fee_usd: 0.5, vibes: ["nature", "chill"], best_time: "afternoon", duration_h: 2, note: "Local picnic and swimming spot." },
  { id: "ATT-04", name: "Phnom Chhngok Cave Temple", type: "temple", lat: 10.5880, lng: 104.2640, entry_fee_usd: 1, vibes: ["culture", "adventure"], best_time: "morning", duration_h: 1.5, note: "7th-century brick temple inside a cave." },
  { id: "ATT-05", name: "Kampong Trach Caves", type: "cave", lat: 10.5600, lng: 104.4700, entry_fee_usd: 1, vibes: ["adventure", "culture"], best_time: "morning", duration_h: 2, note: "Limestone caves with small shrines." },
  { id: "ATT-06", name: "Kampot Salt Fields", type: "landscape", lat: 10.5850, lng: 104.2250, entry_fee_usd: 0, vibes: ["culture", "nature"], best_time: "late afternoon", duration_h: 1, note: "Salt harvest season is roughly Jan–May." },
  { id: "ATT-07", name: "Secret Lake", type: "lake", lat: 10.6300, lng: 104.2400, entry_fee_usd: 0, vibes: ["nature", "chill"], best_time: "sunset", duration_h: 1.5, note: "Quiet reservoir surrounded by pepper farms." },
  { id: "ATT-08", name: "Kampot Riverside Promenade", type: "riverside", lat: 10.6150, lng: 104.1790, entry_fee_usd: 0, vibes: ["chill", "nightlife", "food"], best_time: "sunset", duration_h: 2, note: "Sunset walk, food stalls in the evening." },
  { id: "ATT-09", name: "Kampot Old Market", type: "market", lat: 10.6105, lng: 104.1805, entry_fee_usd: 0, vibes: ["food", "culture"], best_time: "morning", duration_h: 1, note: "Local produce, Kampot pepper and breakfast." },
  { id: "ATT-10", name: "Durian Roundabout", type: "landmark", lat: 10.6117, lng: 104.1817, entry_fee_usd: 0, vibes: ["culture"], best_time: "any", duration_h: 0.3, note: "Town landmark and photo spot." },
  { id: "ATT-11", name: "Kampot Old Bridge", type: "landmark", lat: 10.6153, lng: 104.1797, entry_fee_usd: 0, vibes: ["culture", "chill"], best_time: "sunset", duration_h: 0.5, note: "Historic bridge, sunset views over the river." },
  { id: "ATT-12", name: "Kampot Pepper Farm Area (Kon Sat)", type: "farm_area", lat: 10.5560, lng: 104.3900, entry_fee_usd: 0, vibes: ["food", "nature"], best_time: "morning", duration_h: 2, note: "Pepper farms open to visitors; book via licensed guide." },
];

// ---------- 3. Provincial Department of Tourism — events (ILLUSTRATIVE) ----------
const events = [
  { id: "EVT-01", name: "Kampot Riverside Weekend Night Market", start: "2026-12-18", end: "2026-12-20", time: "17:00–22:00", place: "Kampot Riverside Promenade", lat: 10.6150, lng: 104.1790, category: "food", free: true, organiser: "Provincial Department of Tourism (mock)" },
  { id: "EVT-02", name: "Pepper Harvest Open Farm Day", start: "2026-12-19", end: "2026-12-19", time: "07:00–11:00", place: "Kon Sat pepper farms", lat: 10.5560, lng: 104.3900, category: "culture", free: false, price_usd: 5, organiser: "Provincial Department of Tourism (mock)" },
  { id: "EVT-03", name: "Bokor Sunrise Clean-Up Hike", start: "2026-12-20", end: "2026-12-20", time: "05:30–09:00", place: "Bokor National Park", lat: 10.6270, lng: 104.0280, category: "nature", free: true, organiser: "Provincial Department of Tourism (mock)" },
  { id: "EVT-04", name: "Kampot Year-End Riverside Concert", start: "2026-12-31", end: "2026-12-31", time: "18:00–00:30", place: "Kampot Riverside Promenade", lat: 10.6150, lng: 104.1790, category: "nightlife", free: true, organiser: "Provincial Department of Tourism (mock)" },
  { id: "EVT-05", name: "Salt Season Opening Day", start: "2027-01-16", end: "2027-01-16", time: "15:00–18:00", place: "Kampot Salt Fields", lat: 10.5850, lng: 104.2250, category: "culture", free: true, organiser: "Provincial Department of Tourism (mock)" },
];

// ---------- 4. MoWRaM / disaster alerts (ILLUSTRATIVE) ----------
const alerts = [
  { id: "ALR-01", issuer: "MoWRaM (mock)", type: "heavy_rain", severity: "moderate", area: "Bokor Mountain", start: "2026-12-19T12:00:00+07:00", end: "2026-12-19T20:00:00+07:00", advice: "Afternoon storms on Bokor. Plan mountain visits for the morning; avoid Popokvil Waterfall after 14:00.", affects: ["ATT-01", "ATT-02"] },
  { id: "ALR-02", issuer: "MoWRaM (mock)", type: "river_level", severity: "low", area: "Teuk Chhou", start: "2026-12-19T00:00:00+07:00", end: "2026-12-21T00:00:00+07:00", advice: "River level slightly high at Teuk Chhou Rapids. Swim only in marked areas.", affects: ["ATT-03"] },
  { id: "ALR-03", issuer: "MoWRaM (mock)", type: "heat", severity: "low", area: "Kampot Province", start: "2027-01-10T10:00:00+07:00", end: "2027-01-12T16:00:00+07:00", advice: "Hot middays. Carry water and avoid hiking 11:00–15:00.", affects: [] },
];

// ---------- 5. VisitKH anonymised trip plans (SYNTHETIC) ----------
// No names, phones or IDs. Only opted-in plans are shared as aggregates.
const ORIGINS = [["Phnom Penh", 55], ["Takeo", 12], ["Siem Reap", 9], ["Kampong Speu", 7], ["Preah Sihanouk", 6], ["Battambang", 4], ["Kandal", 4], ["Overseas", 3]];
const VIBES = ["nature", "chill", "food", "culture", "adventure", "nightlife"];
const TYPES = ["student", "young_professional", "family", "couple", "foreign_tourist"];
const WINDOW_FROM = new Date("2026-12-18"); // the "demo weekend" (Fri–Sun)
const WINDOW_TO = new Date("2026-12-20");

let tripNo = 0;
function makeTrip({ start, nights, type, budgetMean, origins = ORIGINS }) {
  tripNo += 1;
  const groupSize =
    type === "family" ? int(3, 6) : type === "couple" ? 2 : type === "student" ? weighted([[2, 2], [3, 3], [4, 3], [5, 2], [6, 1]]) : int(1, 4);
  const created = addDays(start, -int(2, 21));
  return {
    trip_id: `TRIP-${String(tripNo).padStart(5, "0")}`,
    created_at: `${iso(created)}T${String(int(7, 22)).padStart(2, "0")}:${String(int(0, 59)).padStart(2, "0")}:00+07:00`,
    province: "KAMPOT",
    start_date: iso(start),
    end_date: iso(addDays(start, nights)),
    nights,
    group_size: groupSize,
    traveller_type: type,
    origin_province: type === "foreign_tourist" ? "Overseas" : weighted(origins.filter(([o]) => o !== "Overseas")),
    budget_usd_per_person_day: Math.max(12, Math.round(budgetMean + between(-10, 10))),
    vibes: pickSome(VIBES, int(1, 3)),
    pass_purchased: rand() < 0.3,
    opt_in_share: rand() < 0.92, // ~8% of users say no: never included in aggregates
  };
}
const overlapsWindow = (t) => t.start_date <= iso(WINDOW_TO) && t.end_date >= iso(WINDOW_FROM);

const trips = [];
// (a) background trips across Dec 2026 – Jan 2027, kept OUT of the demo weekend
while (trips.length < 290) {
  const day = addDays(new Date("2026-12-01"), int(0, 61));
  const dow = day.getUTCDay();
  // most trips start Fri/Sat; holidays busier
  const weight = (dow === 5 || dow === 6 ? 4 : 1) * (iso(day) >= "2026-12-24" && iso(day) <= "2027-01-02" ? 2 : 1);
  if (rand() * 8 > weight) continue;
  const type = weighted([["student", 45], ["young_professional", 22], ["family", 15], ["couple", 10], ["foreign_tourist", 8]]);
  const t = makeTrip({ start: day, nights: weighted([[1, 5], [2, 4], [3, 1]]), type, budgetMean: type === "student" ? 35 : type === "foreign_tourist" ? 75 : 58 });
  if (overlapsWindow(t)) { tripNo -= 1; continue; }
  trips.push(t);
}
// (b) the demo weekend: tuned to the pitch slide (≈340 visitors, ≈60% students, ≈$45/day,
//     top origins Phnom Penh, Takeo, Siem Reap — each with ≥20 trips so they pass the privacy threshold)
const WEEKEND_ORIGINS = [["Phnom Penh", 42], ["Takeo", 28], ["Siem Reap", 22], ["Kampong Speu", 4], ["Kandal", 4]];
const target = { student: 204, other: 136 };
const counted = { student: 0, other: 0 };
const weekendTrips = [];
while (counted.student < target.student || counted.other < target.other) {
  const isStudent = counted.student < target.student && (counted.other >= target.other || rand() < 0.6);
  const type = isStudent ? "student" : weighted([["young_professional", 40], ["family", 30], ["couple", 20], ["foreign_tourist", 10]]);
  const startOffset = weighted([[0, 6], [1, 4]]); // Fri or Sat
  const t = makeTrip({ start: addDays(WINDOW_FROM, startOffset), nights: startOffset === 0 ? weighted([[1, 1], [2, 3]]) : 1, type, budgetMean: isStudent ? 35 : 60, origins: WEEKEND_ORIGINS });
  t.opt_in_share = true; // keep the headline numbers stable
  counted[isStudent ? "student" : "other"] += t.group_size;
  weekendTrips.push(t);
}
// a few opted-OUT trips on the weekend too (they must never show up in the dashboard)
for (let i = 0; i < 6; i++) {
  const t = makeTrip({ start: WINDOW_FROM, nights: 2, type: pick(TYPES), budgetMean: 45 });
  t.opt_in_share = false;
  weekendTrips.push(t);
}
trips.push(...weekendTrips);
trips.sort((a, b2) => a.start_date.localeCompare(b2.start_date) || a.trip_id.localeCompare(b2.trip_id));

// ---------- 6. VisitKH community places (FICTIONAL, user-added, NOT verified) ----------
const R = (stars, text, real = true, at = "2026-11-20") => ({ stars, text, real, at });
const community = [
  { id: "CP-01", name: "Swimming spot above Teuk Chhou", kind: "nature", area: "Teuk Chhou", lat: 10.6745, lng: 104.1262, price_usd: 0, gem: true, added_by: "traveller", photo: null,
    description: "Quiet rocks and clear water 10 minutes upstream from the rapids. Go before 10:00.", vibes: ["nature", "chill"],
    reviews: [R(5, "Real and beautiful, no crowds."), R(4, "Slippery rocks, wear sandals."), R(5, "Best morning of our trip.")] },
  { id: "CP-02", name: "Grandma Sokha's num banh chok stall", kind: "food", area: "Kampot City", lat: 10.6109, lng: 104.1811, price_usd: 1.5, gem: true, added_by: "traveller", photo: null,
    description: "Khmer rice noodles with green fish curry, 06:00–10:00 near the old market.", vibes: ["food", "culture"],
    reviews: [R(5, "Cheap and very tasty."), R(5, "Exactly as described."), R(4, "Sold out by 9am!")] },
  { id: "CP-03", name: "Rooftop sunset corner, old town", kind: "chill", area: "Kampot City", lat: 10.6136, lng: 104.1799, price_usd: 2, gem: true, added_by: "traveller", photo: null,
    description: "Small rooftop café with a river view. Buy one drink and stay for sunset.", vibes: ["chill", "nightlife"],
    reviews: [R(4, "Lovely view, slow service."), R(5, "Real, friendly owner.")] },
  { id: "CP-04", name: "Seahorse statue", kind: "culture", area: "Location to confirm", lat: null, lng: null, price_usd: 0, gem: false, added_by: "traveller", photo: "/places/seahorse.jpg",
    description: "Giant pink seahorse fountain on a pier over the water. Great photo stop.", vibes: ["culture"],
    reviews: [R(5, "Fun photo spot.")] },
  { id: "CP-05", name: "Giant hands statue", kind: "culture", area: "Location to confirm", lat: null, lng: null, price_usd: 0, gem: false, added_by: "traveller", photo: "/places/giant-hands.jpg",
    description: "Huge white hands on the sand; busy at sunset with food stalls nearby.", vibes: ["culture", "chill"],
    reviews: [R(4, "Crowded on weekends but nice.")] },
  { id: "CP-06", name: "Night mangrove kayak (unlicensed)", kind: "tour", area: "Kampot City", lat: 10.6012, lng: 104.1905, price_usd: 15, gem: false, added_by: "business", photo: null,
    description: "Business-submitted listing. No MoT licence on record yet.", vibes: ["adventure"],
    reviews: [R(3, "Fun but no life jackets offered.", true), R(1, "Took payment then cancelled.", false)] },
];

// ---------- write JSON ----------
const out = { businesses, social_listings: socialListings, attractions, events, alerts, trip_plans: trips, community_places: community };
for (const [name, rows] of Object.entries(out)) {
  writeFileSync(join(ROOT, "data", `${name}.json`), JSON.stringify(rows, null, 2) + "\n");
}

// ---------- write Supabase seed SQL ----------
const q = (v) =>
  v === null || v === undefined ? "null"
  : typeof v === "number" || typeof v === "boolean" ? String(v)
  : Array.isArray(v) ? `array[${v.map(q).join(",")}]::text[]`
  : `'${String(v).replace(/'/g, "''")}'`;
const inserts = (table, rows, cols) =>
  `insert into ${table} (${cols.join(", ")}) values\n` +
  rows.map((r) => `  (${cols.map((c) => q(r[c])).join(", ")})`).join(",\n") + ";\n";

const sql = `-- VisitKH × CamDX mock seed (generated by scripts/generate-data.mjs)
-- Run schema.sql first, then this file, in the Supabase SQL editor.

${inserts("mot_licences", businesses, ["licence_no", "name", "category", "province", "status", "issued_on", "expires_on", "district", "lat", "lng", "price_usd", "price_unit", "vibes", "languages", "phone", "description"])}
${inserts("attractions", attractions, ["id", "name", "type", "lat", "lng", "entry_fee_usd", "vibes", "best_time", "duration_h", "note"])}
${inserts("events", events.map((e) => ({ ...e, price_usd: e.price_usd ?? 0 })), ["id", "name", "start", "end", "time", "place", "lat", "lng", "category", "free", "price_usd", "organiser"]).replace("start, end, time", '"start", "end", "time"')}
${inserts("alerts", alerts, ["id", "issuer", "type", "severity", "area", "start", "end", "advice", "affects"]).replace("type, severity, area, start, end", '"type", severity, area, "start", "end"')}
${inserts("trip_plans", trips, ["trip_id", "created_at", "province", "start_date", "end_date", "nights", "group_size", "traveller_type", "origin_province", "budget_usd_per_person_day", "vibes", "pass_purchased", "opt_in_share"])}`;
writeFileSync(join(ROOT, "supabase", "seed.sql"), sql);

// ---------- summary ----------
const wk = trips.filter((t) => t.opt_in_share && overlapsWindow(t));
const people = wk.reduce((s, t) => s + t.group_size, 0);
const students = wk.filter((t) => t.traveller_type === "student").reduce((s, t) => s + t.group_size, 0);
const avgBudget = wk.reduce((s, t) => s + t.budget_usd_per_person_day * t.group_size, 0) / people;
console.log(`businesses: ${businesses.length} (${businesses.filter((x) => x.status === "ACTIVE").length} active)`);
console.log(`attractions: ${attractions.length}, events: ${events.length}, alerts: ${alerts.length}`);
console.log(`trip_plans: ${trips.length} total, ${trips.filter((t) => !t.opt_in_share).length} opted out`);
const byOrigin = {};
for (const t of wk) byOrigin[t.origin_province] = (byOrigin[t.origin_province] ?? 0) + 1;
console.log("demo weekend trips by origin:", byOrigin);
console.log(`demo weekend 18–20 Dec: ${wk.length} trips, ${people} visitors, ${Math.round((students / people) * 100)}% students, $${Math.round(avgBudget)}/day avg`);
