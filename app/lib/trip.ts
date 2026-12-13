import type { MustItem, TripInput } from "./types";

export const VIBES = ["nature", "chill", "food", "culture", "adventure", "nightlife"] as const;

export const DEFAULT_TRIP: TripInput = {
  from: "Phnom Penh",
  start: "2026-12-18",
  end: "2026-12-20",
  group: 4,
  budget: 40,
  vibes: ["nature", "food", "chill"],
  must: [],
};

export function tripToQuery(t: TripInput): string {
  const q = new URLSearchParams({
    from: t.from,
    start: t.start,
    end: t.end,
    group: String(t.group),
    budget: String(t.budget),
    vibes: t.vibes.join(","),
  });
  if (t.must.length) q.set("must", JSON.stringify(t.must));
  return q.toString();
}

export function tripFromQuery(q: URLSearchParams): TripInput {
  let must: MustItem[] = [];
  try {
    must = q.get("must") ? JSON.parse(q.get("must")!) : [];
  } catch {
    must = [];
  }
  return {
    from: q.get("from") || DEFAULT_TRIP.from,
    start: q.get("start") || DEFAULT_TRIP.start,
    end: q.get("end") || DEFAULT_TRIP.end,
    group: Number(q.get("group")) || DEFAULT_TRIP.group,
    budget: Number(q.get("budget")) || DEFAULT_TRIP.budget,
    vibes: q.get("vibes") ? q.get("vibes")!.split(",").filter(Boolean) : DEFAULT_TRIP.vibes,
    must,
  };
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function dayLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
}

export function datesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  const d = new Date(start + "T00:00:00Z");
  const e = new Date(end + "T00:00:00Z");
  while (d <= e && out.length < 7) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out.length ? out : [start];
}
