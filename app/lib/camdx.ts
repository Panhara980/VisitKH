// All CamDX calls go through here. Each call is an X-Road-style request to the
// mock CamDX gateway (camdx-kit/gateway/server.mjs), identified by X-Road-Client.

// In the browser, calls go to /gw on the app itself, and Next.js forwards them to the
// gateway (see next.config.ts). So one link (localhost:3000 or a public tunnel) is enough.
export const GATEWAY =
  typeof window !== "undefined" ? "/gw" : process.env.NEXT_PUBLIC_CAMDX_URL ?? "http://localhost:4000";

export const CLIENT_TRIP_PLANNER = "CAMDX/COM/VISITKH/trip-planner";
export const CLIENT_PROVINCE = "CAMDX/GOV/PDT-KAMPOT/dashboard";

export const SERVICES = {
  listLicensed: "CAMDX/GOV/MOT/licence-registry/listLicensed",
  checkLicence: "CAMDX/GOV/MOT/licence-registry/checkLicence",
  listEvents: "CAMDX/GOV/PDT-KAMPOT/events/listEvents",
  activeAlerts: "CAMDX/GOV/MOWRAM/alerts/activeAlerts",
  officialRate: "CAMDX/GOV/NBC/exchange-rates/officialRate",
  plannedDemand: "CAMDX/COM/VISITKH/demand-insights/plannedDemand",
} as const;

export class CamdxError extends Error {
  constructor(public code: string, message: string, public provider?: string) {
    super(message);
  }
}

export async function camdx<T>(serviceId: string, params: Record<string, string> = {}, client = CLIENT_TRIP_PLANNER): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${GATEWAY}/r1/${serviceId}?${new URLSearchParams(params)}`, {
      headers: { "X-Road-Client": client },
      cache: "no-store",
    });
  } catch {
    throw new CamdxError("Network", "Can't reach the CamDX gateway. Is it running? (node camdx-kit/gateway/server.mjs)");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new CamdxError(res.headers.get("X-Road-Error") ?? String(res.status), body.message ?? "CamDX error", serviceId.split("/")[2]);
  }
  return res.json();
}

/** VisitKH's own API on the same server (not CamDX). */
export async function visitkh<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GATEWAY}/visitkh/${path}`, { cache: "no-store", ...init });
  if (!res.ok) throw new CamdxError(String(res.status), `VisitKH API error on /${path}`);
  return res.json();
}

const PROVIDER_NAMES: Record<string, string> = {
  MOT: "Ministry of Tourism",
  "PDT-KAMPOT": "Kampot Provincial Department of Tourism",
  MOWRAM: "MoWRaM",
  VISITKH: "VisitKH",
};

export function friendlyError(e: unknown): string {
  if (e instanceof CamdxError) {
    if (e.code === "Server.ServerProxy.ServiceFailed")
      return `${PROVIDER_NAMES[e.provider ?? ""] ?? "A government"} system is unavailable right now. VisitKH only shows verified places, so please try again in a moment.`;
    return e.message;
  }
  return "Something went wrong. Please try again.";
}
