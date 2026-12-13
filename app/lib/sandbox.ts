// Client helpers for the official CamDX Hackathon sandbox (fictional data).
// Field names follow the sandbox semantic catalogue (sbh-wiki.tsc.gov.kh/catalogue).

export type SbList<T> = { items: T[]; total: number; limit: number; offset: number };

export type SbLicense = {
  id: string;
  holder_type: "ORGANIZATION" | "PERSON" | "PRODUCT";
  holder_id: string;
  license_type: "TOURISM" | "DOCTOR" | "CLINIC" | "PRODUCT" | "OTHER";
  license_number: string;
  issued_date: string;
  expiry_date: string;
  status: "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED";
  source_owner_id: string;
  issuing_authority_id: string;
};

export type SbGeoArea = { id: string; code?: string; level?: string; name_en?: string; name_kh?: string; parent_code?: string };
export type SbIncident = { id: string; incident_type: string; road_id?: string; area_id: string; latitude: number; longitude: number; reported_at: string; severity: string; report_count: number; status: string };
export type SbAlert = { id: string; alert_type: string; area_id: string; road_id?: string; title: string; starts_at: string; ends_at?: string; status: string; severity: string };
export type SbFacility = { id: string; organization_id?: string; facility_name: string; facility_type: string; area_id: string; programs?: string[] };
export type SbDemand = { id: string; area_id: string; period: string; trip_count: number | null };
export type SbRecord = Record<string, unknown> & { id?: string };

export class SandboxError extends Error {
  constructor(public status: number, message: string, public url?: string) { super(message); }
}

export async function sb<T>(owner: string, path: string, params: Record<string, string> = {}): Promise<T & { _url?: string; _ms?: number }> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`/api/sandbox/${owner}/${path}${qs ? `?${qs}` : ""}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new SandboxError(res.status, body.message ?? body.detail ?? body.error ?? `HTTP ${res.status}`, res.headers.get("X-Sandbox-Url") ?? undefined);
  return Object.assign(body, { _url: res.headers.get("X-Sandbox-Url") ?? undefined, _ms: Number(res.headers.get("X-Sandbox-Ms")) || undefined });
}

/** Read every page of a list route (max 100 per page). */
export async function sbAll<T>(owner: string, path: string, params: Record<string, string> = {}, cap = 500): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; offset < cap; offset += 100) {
    const page = await sb<SbList<T>>(owner, path, { ...params, limit: "100", offset: String(offset) });
    out.push(...(page.items ?? []));
    if (!page.items?.length || out.length >= (page.total ?? 0)) break;
  }
  return out;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Semantic rule (see SEMANTICS.md): a business is "MoT verified" for travellers only when
 * the licence is a TOURISM licence, status is ACTIVE, and expiry_date is today or later.
 */
export function licenceMeaning(l: SbLicense, on = today()) {
  if (l.license_type !== "TOURISM") return { verified: false, label: "NOT A TOURISM LICENCE", tone: "grey" as const, reason: `This is a ${l.license_type} licence, not a tourism licence.` };
  if (l.status === "ACTIVE" && l.expiry_date >= on) return { verified: true, label: "VERIFIED", tone: "green" as const, reason: `Active tourism licence, valid until ${l.expiry_date}.` };
  if (l.status === "ACTIVE") return { verified: false, label: "EXPIRED", tone: "red" as const, reason: `Marked ACTIVE but the expiry date (${l.expiry_date}) has passed, so it is treated as expired.` };
  const why: Record<string, string> = { SUSPENDED: "The licence is suspended.", EXPIRED: "The licence has expired.", REVOKED: "The licence was revoked." };
  return { verified: false, label: l.status, tone: "red" as const, reason: why[l.status] ?? `Unknown status "${l.status}", treated as not verified.` };
}

export function errorText(e: unknown) {
  if (e instanceof SandboxError) {
    if (e.status === 401 || e.status === 403) return `Access refused by the sandbox (${e.status}): ${e.message}`;
    return `${e.message}${e.url ? ` · ${e.url}` : ""}`;
  }
  return (e as Error)?.message ?? "Unknown error";
}

/** A short, human label for any record: first name-like field. */
export function recordTitle(r: SbRecord): string {
  for (const k of ["legal_name", "name_en", "name", "title", "trade_name", "road_name", "registration_number", "patent_number", "license_number"]) {
    if (typeof r[k] === "string" && r[k]) return r[k] as string;
  }
  return String(r.id ?? r.road_id ?? "Record");
}
