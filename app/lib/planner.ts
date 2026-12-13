// Rule-based trip planner. Works with no AI key.
// It only RECOMMENDS businesses with a verified MoT licence (data via CamDX), plus public
// attractions. Community "hidden gems" may be added, always labelled "not verified".

import type { Alert, Attraction, CommunityPlace, KEvent, Licence, TripInput } from "./types";
import { datesBetween } from "./trip";

export type StopTag = "verified" | "pick" | "pickPublic" | "public" | "event" | "moved" | "own" | "community";
export type StopKind = "stay" | "food" | "nature" | "culture" | "tour" | "transport" | "event" | "chill" | "own";
export type StopGroup = "stay" | "food" | "activity" | "fixed";
export type MoveMode = "walk" | "bike" | "scooter" | "tuktuk";

export type Stop = {
  key: string; // stable id for swaps: "<day>:<time>"
  time: string;
  name: string;
  ref?: string; // licence_no, attraction id, event id or community id
  lat?: number;
  lng?: number;
  costPP: number;
  tag: StopTag;
  kind: StopKind;
  group: StopGroup;
  mine: boolean; // chosen by the traveller
  licensed: boolean; // a business with a verified MoT licence
  leg?: string; // travel to the next stop
};

export type MoveOption = { mode: MoveMode; costPP: number; minutes: number; licence?: string; ok: boolean };
export type DayPlan = { date: string; stops: Stop[]; alerts: Alert[]; move: MoveMode; moveOptions: MoveOption[]; moveCostPP: number };
export type TransportOption = { l: Licence; costPP: number; badge?: "recommended" | "fastest" | "cheapest" | "groups"; depart: string; arrive: string; backDepart: string };
export type Fix = { id: "transport" | "stay" | "move" | "raise"; savePP: number; patch: PlanChoices; newBudget?: number };
export type Plan = {
  days: DayPlan[]; totalPP: number; licensed: number; licensedTotal: number; ownCount: number; gemCount: number;
  transport?: TransportOption; transportOptions: TransportOption[];
  stay?: Licence; stayOptions: Licence[]; nights: number;
  meals: { l: Licence; when: string }[]; moreEats: Licence[];
  budgetPP: number; over: boolean; fixes: Fix[];
  pass: { feePP: number; discount: number; savingPP: number; partners: string[] };
};
export type PlanChoices = { transport?: string; stay?: string; swaps?: Record<string, string>; move?: Record<number, MoveMode>; gems?: boolean };
export type PlanData = { licences: Licence[]; attractions: Attraction[]; events: KEvent[]; alerts: Alert[]; community: CommunityPlace[] };
export type Candidate = { ref: string; name: string; kind: StopKind; costPP: number; lat?: number; lng?: number; verified: boolean; community: boolean; rating?: number | null; reason: string; km?: number };

const hm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
const toH = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60;
const STAYS = ["hotel", "guesthouse", "homestay", "resort"];
const KAMPOT_BUS = { lat: 10.6097, lng: 104.1841 };
const PASS_FEE = 5; // USD per person per trip
const PASS_DISCOUNT = 0.15; // at partner businesses
const score = (vibes: string[], want: string[]) => vibes.filter((v) => want.includes(v)).length;

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const roadKm = (a: Stop, b: Stop) => (a.lat == null || b.lat == null || a.lng == null || b.lng == null ? 0 : haversineKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) * 1.3);

const kindOfLicence = (l: Licence): StopKind =>
  STAYS.includes(l.category) ? "stay" : l.category === "restaurant" ? "food" : l.category === "transport" ? "transport" : l.category === "tour_guide" ? "nature" : "tour";
const kindOfAttraction = (a: Attraction): StopKind =>
  ["temple", "cave", "market", "landmark"].includes(a.type) ? "culture" : ["riverside"].includes(a.type) ? "chill" : "nature";
const kindOfCommunity = (c: CommunityPlace): StopKind => (["food", "nature", "culture", "chill", "tour", "stay"].includes(c.kind) ? (c.kind as StopKind) : "nature");

export function transportOptions(licences: Licence[], group: number, from: string): TransportOption[] {
  const opts = licences
    .filter((l) => l.verified && l.category === "transport" && l.route && l.route.from.toLowerCase() === from.trim().toLowerCase())
    .map((l) => {
      const r = l.route!;
      const costPP = r.per === "vehicle" ? Math.ceil((Math.ceil(group / r.capacity) * l.price_usd) / group) : l.price_usd;
      const dep = r.departures[0] === "any time" ? "08:00" : r.departures[0];
      const back = r.departures[0] === "any time" ? "14:00" : r.departures.find((d) => d >= "13:00") ?? r.departures[r.departures.length - 1];
      return { l, costPP, depart: dep, arrive: hm(toH(dep) + r.duration_h), backDepart: back } as TransportOption;
    })
    .filter((o) => !(o.l.route!.mode === "group van" && group < 5) && !(o.l.route!.mode === "taxi" && group > 8));
  if (!opts.length) return opts;
  const cheapest = [...opts].sort((a, b) => a.costPP - b.costPP)[0];
  const fastest = [...opts].sort((a, b) => a.l.route!.duration_h - b.l.route!.duration_h)[0];
  const rec = group > 10 ? opts.find((o) => o.l.route!.mode === "group van") ?? cheapest : opts.find((o) => o.l.route!.mode === "van") ?? cheapest;
  for (const o of opts) o.badge = o === rec ? "recommended" : o.l.route!.mode === "group van" ? "groups" : o === fastest ? "fastest" : o === cheapest ? "cheapest" : undefined;
  return [rec, ...opts.filter((o) => o !== rec)];
}

/** Ways to get around town for one day, with cost per person and total travel minutes. */
function moveOptions(stops: Stop[], group: number, verified: Licence[]): MoveOption[] {
  const legs: number[] = [];
  for (let i = 0; i < stops.length - 1; i++) if (stops[i].kind !== "transport" || i > 0) legs.push(roadKm(stops[i], stops[i + 1]));
  const maxLeg = Math.max(0, ...legs);
  const sum = legs.reduce((s, x) => s + x, 0);
  const minutes = (kmh: number, wait = 0) => Math.round(legs.reduce((s, km) => s + (km ? (km / kmh) * 60 + wait : 0), 0));
  const find = (no: string) => verified.find((l) => l.licence_no.endsWith(no));
  const tuk = find("TR-2025-0084"), scooter = find("TR-2025-0086"), bike = find("TR-2025-0085");
  const tukVehicles = Math.ceil(group / 4);
  const tukCost = legs.reduce((s, km) => s + (km < 0.8 ? 0 : 2 + 0.6 * km), 0) * tukVehicles;
  return [
    { mode: "walk", costPP: 0, minutes: minutes(5), ok: maxLeg <= 2.5 },
    { mode: "bike", costPP: bike ? bike.price_usd : 2, minutes: minutes(12), licence: bike?.licence_no, ok: maxLeg <= 8 && sum <= 25 },
    { mode: "scooter", costPP: Math.ceil(((scooter?.price_usd ?? 7) * Math.ceil(group / 2)) / group) + 1, minutes: minutes(30, 2), licence: scooter?.licence_no, ok: true },
    { mode: "tuktuk", costPP: Math.ceil(tukCost / group), minutes: minutes(20, 5), licence: tuk?.licence_no, ok: true },
  ];
}

const MODE_LABEL: Record<MoveMode, string> = { walk: "walk", bike: "bicycle", scooter: "scooter", tuktuk: "tuk-tuk" };
function legText(a: Stop, b: Stop, mode: MoveMode): string {
  const km = roadKm(a, b);
  if (!km) return "";
  if (km < 0.8) return `${Math.max(3, Math.round((km / 5) * 60))} min walk`;
  const speed = { walk: 5, bike: 12, scooter: 30, tuktuk: 20 }[mode];
  const min = Math.round((km / speed) * 60) + (mode === "tuktuk" ? 5 : 2);
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min · ${MODE_LABEL[mode]} (est.)` : `${min} min · ${MODE_LABEL[mode]} (est.)`;
}

export function planTrip(input: TripInput, data: PlanData, choices: PlanChoices = {}): Plan {
  const want = input.vibes;
  const dates = datesBetween(input.start, input.end);
  const verified = data.licences.filter((l) => l.verified);
  const byNo = new Map(verified.map((l) => [l.licence_no, l]));
  const byAtt = new Map(data.attractions.map((a) => [a.id, a]));
  const byCom = new Map(data.community.map((c) => [c.id, c]));
  const fromKampot = input.from.trim().toLowerCase() === "kampot";
  const gemsOn = choices.gems !== false;

  const mustL = input.must.flatMap((m) => (m.k === "L" && byNo.get(m.id) ? [byNo.get(m.id)!] : []));
  const mustA = input.must.flatMap((m) => (m.k === "A" && byAtt.get(m.id) ? [byAtt.get(m.id)!] : []));
  const own = input.must.flatMap((m) => (m.k === "O" ? [m.name] : []));
  const mineIds = new Set([...mustL.map((l) => l.licence_no), ...mustA.map((a) => a.id)]);

  const rank = <T extends { vibes: string[] }>(xs: T[], price: (x: T) => number) =>
    [...xs].sort((a, b) => score(b.vibes, want) - score(a.vibes, want) || price(a) - price(b));
  const used = new Set<string>();

  const mustStay = mustL.find((l) => STAYS.includes(l.category));
  const TOWN = { lat: 10.6110, lng: 104.1815 };
  const stayValue = (l: Licence) => score(l.vibes, want) * 2 - haversineKm(TOWN, l) / 4; // prefer stays near town
  const stayRanked = verified.filter((l) => STAYS.includes(l.category) && l.price_usd <= input.budget * 0.6).sort((a, b) => stayValue(b) - stayValue(a) || a.price_usd - b.price_usd);
  const stayOptions = [...(mustStay ? [mustStay] : []), ...stayRanked.filter((l) => l.licence_no !== mustStay?.licence_no)].slice(0, 3);
  const stay = (choices.stay ? verified.find((l) => l.licence_no === choices.stay) : undefined) ?? mustStay ?? stayRanked[0] ?? rank(verified.filter((l) => STAYS.includes(l.category)), (l) => l.price_usd)[0];
  if (stay) used.add(stay.licence_no);

  const tOpts = fromKampot ? [] : transportOptions(verified, input.group, input.from);
  const saver = input.budget < 25; // tight budget: cheapest transport and bikes by default
  const tChoice = tOpts.find((o) => o.l.licence_no === choices.transport) ?? (saver ? [...tOpts].sort((a, b) => a.costPP - b.costPP)[0] : tOpts[0]);
  const van = tChoice?.l;
  const guide = rank(verified.filter((l) => l.category === "tour_guide" && l.vibes.includes("nature")), (l) => l.price_usd)[0];

  const restaurants = [
    ...mustL.filter((l) => l.category === "restaurant"),
    ...rank(verified.filter((l) => l.category === "restaurant" && !mineIds.has(l.licence_no) && l.price_usd <= Math.max(5, input.budget * 0.4)), (l) => l.price_usd),
  ];
  const takeRestaurant = (prefer?: (l: Licence) => boolean) => {
    const r = restaurants.find((l) => !used.has(l.licence_no) && (!prefer || prefer(l))) ?? restaurants.find((l) => !used.has(l.licence_no));
    if (r) used.add(r.licence_no);
    return r;
  };

  type Act = { kind: "A"; a: Attraction } | { kind: "L"; l: Licence };
  const actVibes = (x: Act) => (x.kind === "A" ? x.a.vibes : x.l.vibes);
  const actId = (x: Act) => (x.kind === "A" ? x.a.id : x.l.licence_no);
  const pool: Act[] = [
    ...data.attractions.filter((a) => !mineIds.has(a.id) && a.duration_h >= 1).map((a) => ({ kind: "A" as const, a })),
    ...verified.filter((l) => l.category === "tour_operator" && !mineIds.has(l.licence_no) && l.price_usd <= input.budget * 0.5).map((l) => ({ kind: "L" as const, l })),
  ].sort((x, y) => score(actVibes(y), want) - score(actVibes(x), want));

  type Slot = { day: number; time: string; type: "morning" | "afternoon" | "evening"; fill?: Act; mine?: boolean };
  const slots: Slot[] = [];
  const movedIds = new Set<string>();
  const last = dates.length - 1;
  dates.forEach((_, i) => {
    if (i === 0) { slots.push({ day: i, time: "15:00", type: "afternoon" }); slots.push({ day: i, time: "17:30", type: "evening" }); }
    else if (i < last) { slots.push({ day: i, time: "07:00", type: "morning" }); slots.push({ day: i, time: "15:30", type: "afternoon" }); }
    else slots.push({ day: i, time: "08:00", type: "morning" });
  });

  const alertsOn = (date: string) => data.alerts.filter((a) => a.start.slice(0, 10) <= date && a.end.slice(0, 10) >= date);
  const alertHour = (a: Alert) => Number(a.start.slice(11, 13));
  const blockedAfternoon = (s: Slot) => new Set(alertsOn(dates[s.day]).filter((a) => alertHour(a) >= 11 || a.start.slice(0, 10) < dates[s.day]).flatMap((a) => a.affects));
  const fits = (s: Slot, x: Act) => {
    if (s.type === "evening") return x.kind === "L" || (x.kind === "A" && /sunset/.test(x.a.best_time));
    if (x.kind === "A" && s.type !== "morning" && blockedAfternoon(s).has(x.a.id)) return false;
    if (x.kind === "A" && s.type === "morning") return /morning|any/.test(x.a.best_time);
    if (x.kind === "A") return !/^morning$/.test(x.a.best_time);
    return s.type !== "morning";
  };

  for (const a of mustA) {
    const x: Act = { kind: "A", a };
    const s = slots.find((s) => !s.fill && fits(s, x)) ?? slots.find((s) => !s.fill && s.type !== "evening");
    if (s) { s.fill = x; s.mine = true; used.add(a.id); }
  }
  for (const l of mustL.filter((l) => l.category === "tour_operator" || l.category === "tour_guide")) {
    const x: Act = { kind: "L", l };
    const s = slots.find((s) => !s.fill && s.type !== "morning") ?? slots.find((s) => !s.fill);
    if (s) { s.fill = x; s.mine = true; used.add(l.licence_no); }
  }
  for (const s of slots.filter((s) => s.type === "morning" && !s.fill)) {
    const risky = [...blockedAfternoon(s)].map((id) => byAtt.get(id))
      .filter((a): a is Attraction => !!a && !used.has(a.id) && /morning|any/.test(a.best_time) && score(a.vibes, want) > 0 && a.duration_h >= 2);
    if (risky[0]) { s.fill = { kind: "A", a: risky[0] }; used.add(risky[0].id); movedIds.add(`${s.day}:${risky[0].id}`); }
  }
  for (const s of slots) {
    if (s.fill) continue;
    const pick = pool.find((x) => !used.has(actId(x)) && fits(s, x));
    if (pick) { s.fill = pick; used.add(actId(pick)); }
  }

  const days: DayPlan[] = dates.map((date) => ({ date, stops: [], alerts: alertsOn(date), move: "tuktuk", moveOptions: [], moveCostPP: 0 }));
  const push = (d: number, s: Omit<Stop, "key">) => days[d].stops.push({ ...s, key: `${d}:${s.time}` });
  const lic = (l: Licence, time: string, cost: number, mine = mineIds.has(l.licence_no), name = l.name): Omit<Stop, "key"> => ({
    time, name, ref: l.licence_no, lat: l.lat, lng: l.lng, costPP: cost, tag: mine ? "pick" : "verified", mine, licensed: true,
    kind: kindOfLicence(l), group: STAYS.includes(l.category) ? "stay" : l.category === "restaurant" ? "food" : l.category === "transport" ? "fixed" : "activity",
  });

  for (const s of slots) {
    if (!s.fill) continue;
    if (s.fill.kind === "L") { push(s.day, lic(s.fill.l, s.time, s.fill.l.price_usd, !!s.mine)); continue; }
    const a = s.fill.a;
    const affected = movedIds.has(`${s.day}:${a.id}`);
    if (a.id === "ATT-01" && guide && s.type === "morning") {
      push(s.day, { ...lic(guide, s.time, Math.ceil(guide.price_usd / input.group) + a.entry_fee_usd, !!s.mine, `Bokor National Park · guide ${guide.name.replace("Guide: ", "")}`), lat: a.lat, lng: a.lng, tag: affected ? "moved" : s.mine ? "pick" : "verified", kind: "nature" });
      continue;
    }
    push(s.day, { time: s.time, name: a.name, ref: a.id, lat: a.lat, lng: a.lng, costPP: a.entry_fee_usd, tag: s.mine ? "pickPublic" : affected ? "moved" : "public", mine: !!s.mine, licensed: false, kind: kindOfAttraction(a), group: "activity" });
  }

  dates.forEach((date, i) => {
    if (i === 0 && !fromKampot && van && tChoice) push(i, { ...lic(van, tChoice.depart, tChoice.costPP, false), name: `${van.name} · arrive ~${tChoice.arrive}`, ...KAMPOT_BUS, kind: "transport", group: "fixed" });
    if (i === 0) {
      if (stay && last > 0) push(i, lic(stay, "11:30", stay.price_usd));
      const lunch = takeRestaurant((l) => l.price_usd <= 5);
      if (lunch) push(i, lic(lunch, "12:30", lunch.price_usd));
      const ev = data.events.find((e) => e.start <= date && e.end >= date && /17|18|19/.test(e.time.slice(0, 2)));
      if (ev) push(i, { time: "19:00", name: ev.name, ref: ev.id, lat: ev.lat, lng: ev.lng, costPP: ev.free ? 0 : ev.price_usd ?? 0, tag: "event", mine: false, licensed: false, kind: "event", group: "fixed" });
      else { const d = takeRestaurant(); if (d) push(i, lic(d, "19:00", d.price_usd)); }
    } else if (i < last) {
      const lunch = takeRestaurant((l) => l.vibes.includes("nature"));
      if (lunch) push(i, lic(lunch, "12:00", lunch.price_usd));
      const dinner = takeRestaurant();
      if (dinner) push(i, lic(dinner, "19:00", dinner.price_usd));
      if (stay) push(i, lic(stay, "21:00", stay.price_usd));
    } else {
      const brunch = takeRestaurant();
      if (brunch) push(i, lic(brunch, "10:30", brunch.price_usd));
      if (!fromKampot && van && tChoice) push(i, { ...lic(van, tChoice.backDepart, tChoice.costPP, false), name: `${van.name} · back to ${input.from}`, ...KAMPOT_BUS, kind: "transport", group: "fixed" });
    }
  });

  own.forEach((name, n) => push(Math.min(1, last), { time: n === 0 ? "14:00" : "16:30", name, costPP: 0, tag: "own", mine: true, licensed: false, kind: "own", group: "fixed" }));

  // community hidden gems: only well-rated, human-checked, located, non-business places
  let gemCount = 0;
  if (gemsOn) {
    const gems = data.community
      .filter((c) => c.gem && c.lat != null && c.lng != null && (c.rating ?? 0) >= 4 && c.not_real_votes === 0 && !["tour", "stay"].includes(c.kind))
      .sort((a, b) => score(b.vibes, want) - score(a.vibes, want) || (b.rating ?? 0) - (a.rating ?? 0));
    const gemSlots = dates.map((_, i) => i).filter((i) => i > 0 || dates.length === 1).slice(0, 2);
    gemSlots.forEach((d, n) => {
      const g = gems[n];
      if (!g || score(g.vibes, want) === 0) return;
      const time = g.kind === "food" ? (d === last && last > 0 ? "07:30" : "09:30") : d === last ? "09:30" : "17:00";
      if (days[d].stops.some((s) => s.time === time)) return;
      push(d, { time, name: g.name, ref: g.id, lat: g.lat!, lng: g.lng!, costPP: g.price_usd, tag: "community", mine: false, licensed: false, kind: kindOfCommunity(g), group: g.kind === "food" ? "food" : "activity" });
      gemCount++;
    });
  }

  // traveller swaps: replace a stop with a chosen alternative, same time
  for (const day of days) {
    day.stops = day.stops.map((s) => {
      const ref = choices.swaps?.[s.key];
      if (!ref) return s;
      const l = byNo.get(ref), a = byAtt.get(ref), c = byCom.get(ref);
      if (l) return { ...s, name: l.name, ref, lat: l.lat, lng: l.lng, costPP: l.category === "tour_guide" ? Math.ceil(l.price_usd / input.group) : l.price_usd, tag: "pick", mine: true, licensed: true, kind: kindOfLicence(l) };
      if (a) return { ...s, name: a.name, ref, lat: a.lat, lng: a.lng, costPP: a.entry_fee_usd, tag: "pickPublic", mine: true, licensed: false, kind: kindOfAttraction(a) };
      if (c && c.lat != null) return { ...s, name: c.name, ref, lat: c.lat, lng: c.lng!, costPP: c.price_usd, tag: "community", mine: true, licensed: false, kind: kindOfCommunity(c) };
      return s;
    });
  }

  // order, getting around, legs
  days.forEach((day, i) => {
    day.stops.sort((a, b) => a.time.localeCompare(b.time));
    day.moveOptions = moveOptions(day.stops, input.group, verified);
    const chosen = choices.move?.[i];
    const cheapest = [...day.moveOptions].filter((o) => o.ok && o.mode !== "walk").sort((a, b) => a.costPP - b.costPP)[0];
    const opt = day.moveOptions.find((o) => o.mode === chosen && o.ok) ?? (saver ? cheapest : undefined) ?? day.moveOptions.find((o) => o.mode === "tuktuk")!;
    day.move = opt.mode;
    day.moveCostPP = opt.costPP;
    for (let k = 0; k < day.stops.length - 1; k++) day.stops[k].leg = legText(day.stops[k], day.stops[k + 1], day.move);
  });

  const licensedRefs = new Set(days.flatMap((d) => d.stops.filter((s) => s.licensed).map((s) => s.ref)));
  const restaurantNos = new Set(verified.filter((l) => l.category === "restaurant").map((l) => l.licence_no));
  const meals = days.flatMap((d) => d.stops.filter((x) => x.ref && restaurantNos.has(x.ref)).map((x) => ({ l: byNo.get(x.ref!)!, when: `${d.date} ${x.time}` })));
  const moreEats = rank(verified.filter((l) => l.category === "restaurant" && !meals.some((m) => m.l.licence_no === l.licence_no)), (l) => l.price_usd).slice(0, 3);

  const stopsPP = days.reduce((sum, d) => sum + d.stops.reduce((s, x) => s + x.costPP, 0), 0);
  // over budget and the traveller hasn't chosen how to get around: use the cheapest way that works
  if (!choices.move && stopsPP + days.reduce((s, d) => s + d.moveCostPP, 0) > input.budget * dates.length) {
    days.forEach((day) => {
      const c = [...day.moveOptions].filter((o) => o.ok && o.mode !== "walk").sort((a, b) => a.costPP - b.costPP)[0];
      if (c && c.costPP < day.moveCostPP) {
        day.move = c.mode; day.moveCostPP = c.costPP;
        for (let k = 0; k < day.stops.length - 1; k++) day.stops[k].leg = legText(day.stops[k], day.stops[k + 1], day.move);
      }
    });
  }
  const movePP = days.reduce((s, d) => s + d.moveCostPP, 0);
  const totalPP = Math.round(stopsPP + movePP);
  const budgetPP = input.budget * dates.length;

  // budget help: what the traveller could switch to save money
  const fixes: Fix[] = [];
  const cheapT = [...tOpts].sort((a, b) => a.costPP - b.costPP)[0];
  if (tChoice && cheapT && cheapT.costPP < tChoice.costPP) fixes.push({ id: "transport", savePP: (tChoice.costPP - cheapT.costPP) * 2, patch: { transport: cheapT.l.licence_no } });
  const cheapStay = [...verified.filter((l) => STAYS.includes(l.category))].sort((a, b) => a.price_usd - b.price_usd)[0];
  const nights = Math.max(0, dates.length - 1);
  if (stay && cheapStay && cheapStay.price_usd < stay.price_usd && nights) fixes.push({ id: "stay", savePP: (stay.price_usd - cheapStay.price_usd) * nights, patch: { stay: cheapStay.licence_no } });
  const moveSave = days.reduce((s, d) => s + d.moveCostPP - Math.min(...d.moveOptions.filter((o) => o.ok && o.mode !== "walk").map((o) => o.costPP), d.moveCostPP), 0);
  if (moveSave > 0) fixes.push({ id: "move", savePP: moveSave, patch: { move: Object.fromEntries(days.map((d, i) => [i, [...d.moveOptions].filter((o) => o.ok && o.mode !== "walk").sort((a, b) => a.costPP - b.costPP)[0].mode])) } });
  fixes.push({ id: "raise", savePP: 0, patch: {}, newBudget: Math.ceil(totalPP / dates.length / 5) * 5 });

  const partnerStops = days.flatMap((d) => d.stops.filter((s) => s.licensed && s.kind !== "transport"));
  const partnerSpend = partnerStops.reduce((s, x) => s + x.costPP, 0) + movePP;

  return {
    transport: tChoice, transportOptions: tOpts,
    stay, stayOptions: stay && !stayOptions.some((x) => x.licence_no === stay.licence_no) ? [stay, ...stayOptions].slice(0, 3) : stayOptions,
    nights, meals, moreEats, days, totalPP,
    licensed: licensedRefs.size, licensedTotal: licensedRefs.size, ownCount: own.length, gemCount,
    budgetPP, over: totalPP > budgetPP, fixes,
    pass: { feePP: PASS_FEE, discount: PASS_DISCOUNT, savingPP: Math.round(partnerSpend * PASS_DISCOUNT - PASS_FEE), partners: [...new Set(partnerStops.map((s) => s.name))] },
  };
}

/** Similar places the traveller can swap in for one stop. */
export function alternativesFor(stop: Stop, plan: Plan, input: TripInput, data: PlanData): Candidate[] {
  const want = input.vibes;
  const inPlan = new Set(plan.days.flatMap((d) => d.stops.map((s) => s.ref)));
  const near = (lat?: number | null, lng?: number | null) => (stop.lat == null || lat == null || lng == null ? 99 : haversineKm({ lat: stop.lat, lng: stop.lng! }, { lat, lng }));
  const cap = stop.group === "food" ? Math.max(stop.costPP + 3, input.budget * 0.4) : stop.group === "stay" ? input.budget * 0.6 : Math.max(stop.costPP + 5, input.budget * 0.5);
  const verified = data.licences.filter((l) => l.verified && !inPlan.has(l.licence_no) && l.price_usd <= cap);
  const out: Candidate[] = [];
  const reason = (vibes: string[], km: number) => [vibes.filter((v) => want.includes(v)).join(" & "), km < 50 ? `${km.toFixed(1)} km away` : ""].filter(Boolean).join(" · ");

  if (stop.group === "food") {
    for (const l of verified.filter((l) => l.category === "restaurant")) { const km = near(l.lat, l.lng); out.push({ ref: l.licence_no, name: l.name, kind: "food", costPP: l.price_usd, lat: l.lat, lng: l.lng, verified: true, community: false, reason: reason(l.vibes, km), km }); }
    for (const c of data.community.filter((c) => c.kind === "food" && c.lat != null && !inPlan.has(c.id) && c.not_real_votes === 0)) { const km = near(c.lat, c.lng); out.push({ ref: c.id, name: c.name, kind: "food", costPP: c.price_usd, lat: c.lat!, lng: c.lng!, verified: false, community: true, rating: c.rating, reason: reason(c.vibes, km), km }); }
  } else if (stop.group === "stay") {
    for (const l of verified.filter((l) => STAYS.includes(l.category))) { const km = near(l.lat, l.lng); out.push({ ref: l.licence_no, name: l.name, kind: "stay", costPP: l.price_usd, lat: l.lat, lng: l.lng, verified: true, community: false, reason: reason(l.vibes, km), km }); }
  } else if (stop.group === "activity") {
    for (const a of data.attractions.filter((a) => !inPlan.has(a.id) && a.duration_h >= 1)) { const km = near(a.lat, a.lng); out.push({ ref: a.id, name: a.name, kind: kindOfAttraction(a), costPP: a.entry_fee_usd, lat: a.lat, lng: a.lng, verified: false, community: false, reason: reason(a.vibes, km), km }); }
    for (const l of verified.filter((l) => l.category === "tour_operator" || l.category === "tour_guide")) { const km = near(l.lat, l.lng); out.push({ ref: l.licence_no, name: l.name, kind: kindOfLicence(l), costPP: l.category === "tour_guide" ? Math.ceil(l.price_usd / input.group) : l.price_usd, lat: l.lat, lng: l.lng, verified: true, community: false, reason: reason(l.vibes, km), km }); }
    for (const c of data.community.filter((c) => !["food", "stay", "tour"].includes(c.kind) && c.lat != null && !inPlan.has(c.id) && c.not_real_votes === 0)) { const km = near(c.lat, c.lng); out.push({ ref: c.id, name: c.name, kind: kindOfCommunity(c), costPP: c.price_usd, lat: c.lat!, lng: c.lng!, verified: false, community: true, rating: c.rating, reason: reason(c.vibes, km), km }); }
  }
  const vibeOf = (c: Candidate) => {
    const l = data.licences.find((x) => x.licence_no === c.ref); if (l) return l.vibes;
    const a = data.attractions.find((x) => x.id === c.ref); if (a) return a.vibes;
    return data.community.find((x) => x.id === c.ref)?.vibes ?? [];
  };
  return out
    .sort((a, b) => score(vibeOf(b), want) * 2 - (b.km ?? 99) / 4 - (score(vibeOf(a), want) * 2 - (a.km ?? 99) / 4) || a.costPP - b.costPP)
    .slice(0, 6);
}
