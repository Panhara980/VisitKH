"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon, KindBadge, Stars, StopBadge, Usd } from "@/components/ui";
import { camdx, friendlyError, SERVICES, visitkh } from "@/lib/camdx";
import { LangToggle, riel, usdKhr, useT, type Key } from "@/lib/i18n";
import { alternativesFor, planTrip, type MoveMode, type PlanChoices, type PlanData, type Stop, type TransportOption } from "@/lib/planner";
import { tripFromQuery, tripToQuery } from "@/lib/trip";
import type { Alert, Attraction, CommunityPlace, KEvent, Licence } from "@/lib/types";

const RouteMap = dynamic(() => import("@/components/RouteMap"), { ssr: false, loading: () => <div style={{ width: "100%", height: "100%", background: "#EFE9DD" }} /> });

const pinColor = (s: Stop) => (s.tag === "community" ? "#7C3AED" : s.mine ? "#FF7A50" : s.tag === "moved" ? "#C2410C" : s.tag === "own" ? "#A16207" : "#0F1E33");
const CITY: Record<string, { lat: number; lng: number }> = {
  "phnom penh": { lat: 11.5564, lng: 104.9282 },
  "siem reap": { lat: 13.3633, lng: 103.8564 },
  takeo: { lat: 10.9908, lng: 104.785 },
};
const MODE_ICON: Record<string, React.ReactNode> = {
  bus: <><rect x="4" y="3" width="16" height="15" rx="3" /><path d="M4 11h16M8 21v-3M16 21v-3" /><circle cx="8" cy="15" r="1" /><circle cx="16" cy="15" r="1" /></>,
  van: <><path d="M3 16V8a2 2 0 0 1 2-2h9l5 5v5H3z" /><circle cx="7" cy="17" r="2" /><circle cx="16" cy="17" r="2" /></>,
  "group van": <><path d="M2 16V7a2 2 0 0 1 2-2h11l6 5v6H2z" /><path d="M6 9h4M12 9h3" /><circle cx="6" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,
  taxi: <><path d="M5 11l2-5h10l2 5M3 16v-5h18v5H3z" /><circle cx="7" cy="16" r="2" /><circle cx="17" cy="16" r="2" /></>,
  walk: <><circle cx="13" cy="4" r="2" /><path d="M10 21l2-6 3 3v3M9 11l3-3 3 3 3 1M12 8l-2 5" /></>,
  bike: <><circle cx="6" cy="17" r="3.5" /><circle cx="18" cy="17" r="3.5" /><path d="M6 17l4-8h5l3 8M10 9l2 8" /></>,
  scooter: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M6 18h9l3-7h-4M14 6h3l1 5" /></>,
  tuktuk: <><path d="M3 16V9h9l3-4h4v11" /><path d="M3 9l2-4h7" /><circle cx="6" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,
};
const BADGE_KEY: Record<string, Key> = { recommended: "recommended", fastest: "fastest", cheapest: "cheapestT", groups: "forGroups" };

function Radio({ on }: { on: boolean }) {
  return <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${on ? "var(--sunrise)" : "#C9C1B5"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{on && <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--sunrise)" }} />}</span>;
}
function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h3 className="row" style={{ fontSize: 15, fontWeight: 700, margin: "14px 0 8px" }}>
      <span style={{ width: 28, height: 28, borderRadius: 9, background: "var(--sunrise-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--sunrise-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
      </span>
      {children}
    </h3>
  );
}

function TripInner() {
  const trip = tripFromQuery(useSearchParams());
  const { t, lang } = useT();
  const [data, setData] = useState<PlanData | null>(null);
  const [choices, setChoices] = useState<PlanChoices>({});
  const [error, setError] = useState("");
  const [day, setDay] = useState(-1); // -1 = overview
  const [share, setShare] = useState(false);
  const [toast, setToast] = useState("");
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const queryKey = tripToQuery(trip);
  const money = (n: number) => (n === 0 ? t("free") : `$${Math.round(n)}`);
  const set = (patch: PlanChoices) => setChoices((c) => ({ ...c, ...patch, swaps: { ...c.swaps, ...patch.swaps }, move: { ...c.move, ...patch.move } }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setError("");
        const range = { from: trip.start, to: trip.end };
        const [lic, ev, al, attractions, community] = await Promise.all([
          camdx<{ items: Licence[] }>(SERVICES.listLicensed, { province: "KAMPOT" }),
          camdx<{ items: KEvent[] }>(SERVICES.listEvents, range),
          camdx<{ items: Alert[] }>(SERVICES.activeAlerts, range),
          visitkh<Attraction[]>("attractions"),
          visitkh<CommunityPlace[]>("community").catch(() => [] as CommunityPlace[]),
        ]);
        if (!cancelled) setData({ licences: lic.items, attractions, events: ev.items, alerts: al.items, community });
      } catch (e) {
        if (!cancelled) setError(friendlyError(e));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  const plan = useMemo(() => (data ? planTrip(trip, data, choices) : null), [data, choices, queryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = plan && day >= 0 ? plan.days[day] : undefined;
  const origin = CITY[trip.from.trim().toLowerCase()];

  // keep a summary for the Pass and Rate screens
  useEffect(() => {
    if (!plan) return;
    try {
      localStorage.setItem("vkh-last-trip", JSON.stringify({
        query: queryKey, start: trip.start, end: trip.end, group: trip.group, pass: plan.pass, totalPP: plan.totalPP,
        stops: plan.days.flatMap((x) => x.stops.filter((s) => s.kind !== "transport").map((s) => ({ ref: s.ref, name: s.name, kind: s.kind, tag: s.tag }))),
      }));
    } catch {}
  }, [plan, queryKey, trip.start, trip.end, trip.group]);

  const mapStops = useMemo(() => {
    if (!plan) return [];
    if (!d) {
      const pts = [];
      if (origin && plan.transport) pts.push({ n: "A", name: trip.from, ...origin, color: "#0F1E33", kind: "city" });
      if (plan.transport) pts.push({ n: "B", name: "Kampot", lat: 10.6097, lng: 104.1841, color: "#0F1E33", kind: "transport" });
      if (plan.stay) pts.push({ n: "Z", name: plan.stay.name, lat: plan.stay.lat, lng: plan.stay.lng, color: "#FF7A50", kind: "stay" });
      return pts;
    }
    return d.stops.map((s, i) => ({ s, i })).filter(({ s }) => s.lat != null).map(({ s, i }) => ({ n: i + 1, idx: i, name: s.name, lat: s.lat!, lng: s.lng!, color: pinColor(s), kind: s.kind }));
  }, [plan, d, origin, trip.from]);

  const zones = useMemo(
    () => (d && data ? d.alerts.flatMap((a) => a.affects.map((id) => data.attractions.find((x) => x.id === id)).filter(Boolean).slice(0, 1).map((x) => ({ lat: x!.lat, lng: x!.lng, label: `${a.type === "heavy_rain" ? "Rain" : "Alert"} · ${a.area}` }))) : []),
    [d, data],
  );

  const mapsLink = () => {
    const pts = mapStops.map((s) => `${s.lat},${s.lng}`);
    if (pts.length < 2) return "#";
    const q = new URLSearchParams({ api: "1", origin: pts[0], destination: pts[pts.length - 1], travelmode: "driving" });
    if (pts.length > 2) q.set("waypoints", pts.slice(1, -1).join("|"));
    return `https://www.google.com/maps/dir/?${q}`;
  };

  async function save() {
    try {
      await visitkh("trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ province: "KAMPOT", start_date: trip.start, end_date: trip.end, group_size: trip.group, traveller_type: "student", origin_province: trip.from, budget_usd_per_person_day: trip.budget, vibes: trip.vibes, opt_in_share: share }),
      });
      setToast(share ? t("savedShare", { n: trip.group }) : t("savedPrivate"));
      setTimeout(() => setToast(""), 3500);
    } catch (e) {
      setToast(friendlyError(e));
    }
  }

  const dayName = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString(lang === "km" ? "km-KH" : "en-GB", { weekday: "short", day: "numeric" });
  const swapStop = d && swapIdx != null ? d.stops[swapIdx] : null;
  const candidates = swapStop && plan && data && swapStop.group !== "fixed" ? alternativesFor(swapStop, plan, trip, data) : [];

  const tOpt = (o: TransportOption) => {
    const on = plan?.transport?.l.licence_no === o.l.licence_no;
    const r = o.l.route!;
    return (
      <button key={o.l.licence_no} role="radio" aria-checked={on} onClick={() => set({ transport: o.l.licence_no })}
        className="card" style={{ width: "100%", textAlign: "left", padding: 12, border: `2px solid ${on ? "var(--sunrise)" : "transparent"}`, background: on ? "#FFF8F4" : "#fff", display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", font: "inherit", color: "var(--ink)", marginBottom: 8 }}>
        <Radio on={on} />
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>{MODE_ICON[r.mode] ?? MODE_ICON.van}</svg>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="between" style={{ alignItems: "flex-start" }}>
            <b style={{ fontSize: 14 }}>{o.l.name}</b>
            <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 15, whiteSpace: "nowrap" }}><Usd v={o.costPP} free={false} unit={<span style={{ fontFamily: "var(--body)", fontSize: 11, fontWeight: 500, color: "var(--muted)" }}> {t("perPerson")}</span>} /></span>
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-2)", marginTop: 2 }}>{t("departs")} {r.departures.join(" · ")} · {t("hours", { h: r.duration_h })}</div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{t("pickup")}: {r.pickup}{r.per === "vehicle" ? ` · ${usdKhr(o.l.price_usd)} ${o.l.price_unit.split("(")[0]}` : ""}</div>
          <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <StopBadge tag="verified" licence={o.l.licence_no} />
            {o.badge && <span className="badge b-pick">{t(BADGE_KEY[o.badge])}</span>}
          </div>
        </div>
      </button>
    );
  };

  return (
    <main style={{ position: "relative", maxWidth: 430, margin: "0 auto", height: "100vh", overflow: "hidden", background: "#EFE9DD" }}>
      <div style={{ position: "absolute", inset: "0 0 50% 0" }}>
        {plan && <RouteMap stops={mapStops} zones={zones} onPick={(i) => setSwapIdx(i)} />}
      </div>

      <div style={{ position: "absolute", left: 16, right: 16, top: 16, zIndex: 500, display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="between">
          <Link href={`/places?${queryKey}`} className="icon-btn" aria-label="Back"><Icon name="back" stroke={2.2} /></Link>
          <span style={{ padding: "8px 14px", borderRadius: 14, background: "rgba(255,255,255,0.85)", border: "1px solid #fff", backdropFilter: "blur(12px)", fontWeight: 700, fontSize: 15, boxShadow: "0 4px 12px rgba(15,30,51,0.12)" }}>{t("kampotTrip")}</span>
          <LangToggle />
        </div>
        {plan && (
          <div role="tablist" style={{ display: "grid", gridTemplateColumns: `repeat(${plan.days.length + 1}, 1fr)`, padding: 4, borderRadius: 16, background: "rgba(255,255,255,0.88)", border: "1px solid #fff", backdropFilter: "blur(12px)", boxShadow: "0 4px 12px rgba(15,30,51,0.12)" }}>
            {[-1, ...plan.days.map((_, i) => i)].map((i) => (
              <button key={i} role="tab" aria-selected={i === day} onClick={() => setDay(i)} style={{ height: 36, border: 0, borderRadius: 12, background: i === day ? "var(--ink)" : "transparent", color: i === day ? "#fff" : "var(--muted)", fontWeight: i === day ? 600 : 500, fontSize: 12.5, fontFamily: "inherit", cursor: "pointer" }}>
                {i === -1 ? t("overview") : dayName(plan.days[i].date)}
              </button>
            ))}
          </div>
        )}
        {d && d.alerts.length > 0 && (
          <div className="alert" role="status" style={{ padding: "8px 12px", fontSize: 12 }}>
            <Icon name="rain" size={16} color="#9A3412" />
            <span><b>{d.alerts[0].area}:</b> {d.alerts[0].advice} <span className="mono" style={{ fontSize: 10 }}>· {d.alerts[0].issuer.replace(" (mock)", "")} via CamDX</span></span>
          </div>
        )}
      </div>

      <section style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "52%", zIndex: 600, borderRadius: "28px 28px 0 0", background: "rgba(255,255,255,0.94)", borderTop: "1px solid #fff", backdropFilter: "blur(24px)", boxShadow: "0 -10px 30px rgba(15,30,51,0.12)", padding: "10px 20px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div aria-hidden="true" style={{ width: 40, height: 4, borderRadius: 4, background: "#D5CDC1", alignSelf: "center" }} />
        {error && <div className="error">{error} <button className="btn-ghost" style={{ height: 36, marginTop: 8 }} onClick={() => location.reload()}>{t("tryAgain")}</button></div>}
        {!plan && !error && <div className="row" style={{ padding: 12 }}><span className="spinner" /> {t("checkingCamdx")}</div>}
        {plan && (
          <>
            <div className="between">
              <span>
                <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 22, letterSpacing: -0.5 }}><Usd v={plan.totalPP} /></span>
                <span style={{ fontSize: 12, fontWeight: 500, color: "var(--muted)" }}> {t("perPerson")} · {t("days", { n: plan.days.length })}</span>
                <span style={{ display: "block", fontSize: 11, color: plan.over ? "var(--red-text)" : "var(--lagoon-text)", fontWeight: 600 }}>
                  {plan.over ? `${riel(plan.totalPP)} · > $${plan.budgetPP}` : t("fitsGood", { x: usdKhr(plan.budgetPP - plan.totalPP) })}
                </span>
              </span>
              <span className="badge b-verified" style={{ height: 26 }}><Icon name="check" size={12} stroke={3} />{plan.licensed}/{plan.licensedTotal} {t("licensed")}</span>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
              {!d && (
                <>
                  {plan.over && (
                    <div style={{ marginTop: 6, padding: 14, borderRadius: 18, background: "#FFF6E5", border: "2px solid #0F1E33", boxShadow: "3px 3px 0 #0F1E33" }}>
                      <b style={{ fontSize: 15 }}>{t("tightTitle")}</b>
                      <p style={{ margin: "4px 0 10px", fontSize: 12, color: "var(--ink-2)" }}>{t("tightSub", { x: usdKhr(plan.totalPP), b: usdKhr(plan.budgetPP) })}</p>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {plan.fixes.filter((f) => f.id !== "raise").map((f) => (
                          <button key={f.id} onClick={() => set(f.patch)} className="between" style={{ border: "1px solid rgba(15,30,51,0.15)", background: "#fff", borderRadius: 12, padding: "9px 12px", cursor: "pointer", font: "inherit", color: "var(--ink)", fontSize: 13 }}>
                            <span>{t(`fix_${f.id}` as Key)}</span><b style={{ color: "var(--lagoon-text)" }}>{t("saveX", { x: usdKhr(f.savePP) })}</b>
                          </button>
                        ))}
                        {plan.fixes.filter((f) => f.id === "raise").map((f) => (
                          <Link key="raise" href={`/?budget=${f.newBudget}`} style={{ fontSize: 12, textAlign: "center", padding: 6 }}>{t("fix_raise", { b: usdKhr(f.newBudget ?? 0) })}</Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {plan.transportOptions.length > 0 && (
                    <>
                      <SectionTitle icon={MODE_ICON.van}>{t("gettingThere")} · {trip.from} → Kampot</SectionTitle>
                      <div role="radiogroup" aria-label={t("gettingThere")}>{plan.transportOptions.map(tOpt)}</div>
                    </>
                  )}
                  <SectionTitle icon={<path d="M3 18v-6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6M3 14h18M6 9V6h5v3" />}>{t("whereSleep")} · {t("nights", { n: plan.nights })}</SectionTitle>
                  <div role="radiogroup" aria-label={t("whereSleep")}>
                    {plan.stayOptions.map((l) => {
                      const on = plan.stay?.licence_no === l.licence_no;
                      return (
                        <button key={l.licence_no} role="radio" aria-checked={on} onClick={() => set({ stay: l.licence_no })} className="card"
                          style={{ width: "100%", textAlign: "left", padding: 12, marginBottom: 8, border: `2px solid ${on ? "var(--sunrise)" : "transparent"}`, background: on ? "#FFF8F4" : "#fff", display: "flex", gap: 10, cursor: "pointer", font: "inherit", color: "var(--ink)" }}>
                          <Radio on={on} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="between"><b style={{ fontSize: 14 }}>{l.name}</b><span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 15, whiteSpace: "nowrap" }}><Usd v={l.price_usd} free={false} unit={<span style={{ fontFamily: "var(--body)", fontSize: 11, fontWeight: 500, color: "var(--muted)" }}> {t("perNight")}</span>} /></span></div>
                            <div style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 6px" }}>{l.description}</div>
                            <StopBadge tag={trip.must.some((m) => m.k === "L" && m.id === l.licence_no) ? "pick" : "verified"} licence={l.licence_no} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <SectionTitle icon={<><path d="M3 11h18a9 9 0 0 1-18 0z" /><path d="M8 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4" /></>}>{t("whereEat")}</SectionTitle>
                  {plan.meals.map((m, i) => (
                    <div key={i} className="between" style={{ padding: "7px 0", borderBottom: "1px solid #F0EBE3" }}>
                      <div style={{ minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 600 }}>{m.l.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{t("inYourPlan")} · {dayName(m.when.slice(0, 10))} {m.when.slice(11)}</div></div>
                      <span style={{ fontFamily: "var(--display)", fontWeight: 700 }}><Usd v={m.l.price_usd} free={false} /></span>
                    </div>
                  ))}
                  {plan.moreEats.map((l) => (
                    <div key={l.licence_no} className="between" style={{ padding: "7px 0", borderBottom: "1px solid #F0EBE3", opacity: 0.85 }}>
                      <div style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{l.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{l.description}</div></div>
                      <span style={{ fontFamily: "var(--display)", fontWeight: 700 }}><Usd v={l.price_usd} free={false} /></span>
                    </div>
                  ))}

                  <label className="row" style={{ gap: 10, fontSize: 12, color: "var(--ink-2)", margin: "14px 0 4px" }}>
                    <input type="checkbox" checked={choices.gems !== false} onChange={() => set({ gems: choices.gems === false })} style={{ width: 18, height: 18, accentColor: "#7C3AED" }} />
                    {t("showGems")}
                  </label>

                  {plan.pass.savingPP > 0 && (
                    <Link href="/pass" style={{ display: "block", textDecoration: "none", color: "#fff", marginTop: 12, padding: 16, borderRadius: 20, background: "linear-gradient(135deg, #0F1E33, #24385C)", position: "relative", overflow: "hidden" }}>
                      <span aria-hidden="true" style={{ position: "absolute", right: -30, top: -30, width: 120, height: 120, borderRadius: "50%", background: "#FF7A50", opacity: 0.35, filter: "blur(20px)" }} />
                      <span className="row" style={{ gap: 8, fontWeight: 700, fontSize: 16 }}><Icon name="ticket" color="#FF9A75" /> {t("passTitle")}</span>
                      <span style={{ display: "block", fontSize: 12, color: "#C4CEDD", margin: "4px 0 8px", lineHeight: 1.45 }}>{t("passSub", { n: plan.pass.partners.length, d: Math.round(plan.pass.discount * 100) })}</span>
                      <span className="between"><b style={{ color: "#8FE3D6" }}>{t("passSave", { x: usdKhr(plan.pass.savingPP) })}</b><span className="badge" style={{ background: "#FF7A50", color: "#0F1E33" }}>{t("getPass", { x: usdKhr(plan.pass.feePP) })}</span></span>
                    </Link>
                  )}
                  <button className="btn-ghost" style={{ width: "100%", marginTop: 12 }} onClick={() => setDay(0)}>{t("seeDays")}</button>
                </>
              )}

              {d && (
                <>
                  <div style={{ margin: "2px 0 8px" }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>{t("gettingAround")}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6 }}>
                      {d.moveOptions.map((o) => {
                        const on = d.move === o.mode;
                        return (
                          <button key={o.mode} disabled={!o.ok} onClick={() => set({ move: { [day]: o.mode as MoveMode } })} aria-pressed={on}
                            style={{ padding: "6px 4px", borderRadius: 12, border: `1.5px solid ${on ? "var(--sunrise)" : "rgba(15,30,51,0.12)"}`, background: on ? "var(--sunrise-soft)" : "#fff", opacity: o.ok ? 1 : 0.45, cursor: o.ok ? "pointer" : "not-allowed", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, font: "inherit", color: "var(--ink)" }}>
                            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{MODE_ICON[o.mode]}</svg>
                            <span style={{ fontSize: 11, fontWeight: 600 }}>{t(`move_${o.mode}` as Key)}</span>
                            <span style={{ fontSize: 10, color: "var(--muted)" }}>{o.ok ? `${o.costPP ? "$" + o.costPP : t("free")} · ${t("mins", { m: o.minutes })}` : t("tooFar")}</span>
                            {o.ok && o.costPP > 0 && <span style={{ fontSize: 9, color: "var(--muted)" }}>{riel(o.costPP)}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 6, fontSize: 11, color: "var(--sunrise-text)", fontWeight: 600, margin: "4px 0 2px" }}><Icon name="route" size={13} color="var(--sunrise-text)" /> {t("tapToSwap")}</div>
                  {d.stops.map((s, i) => (
                    <div key={s.key}>
                      <div className="row" style={{ gap: 10, padding: "6px 0" }}>
                        <KindBadge kind={s.kind} n={i + 1} color={pinColor(s)} onClick={() => setSwapIdx(i)} label={t("swapTitle", { name: s.name })} />
                        <button onClick={() => setSwapIdx(i)} style={{ flex: 1, minWidth: 0, textAlign: "left", border: 0, background: "transparent", padding: 0, cursor: "pointer", font: "inherit", color: "var(--ink)" }}>
                          <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</div>
                          <div className="row" style={{ gap: 6, fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                            <span className="mono">{s.time}</span>
                            <StopBadge tag={s.tag} licence={s.ref} />
                          </div>
                        </button>
                        <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 14 }}><Usd v={s.costPP} /></span>
                      </div>
                      {s.leg && (
                        <div className="row" style={{ gap: 10, height: 20 }}>
                          <span style={{ width: 30, display: "flex", justifyContent: "center" }}><span style={{ height: 18, borderLeft: "2px dashed #D5CDC1" }} /></span>
                          <span style={{ fontSize: 11, color: "var(--muted)" }}>{s.leg}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  <Link href="/rate" className="btn-ghost" style={{ width: "100%", marginTop: 10 }}><Icon name="star" size={16} /> &nbsp;{t("rateTrip")}</Link>
                </>
              )}
              <p className="mono" style={{ fontSize: 10.5, color: "var(--muted)", margin: "10px 0 0" }}>{t("builtFrom", { n: 3 })}</p>
            </div>

            <label className="between" style={{ fontSize: 12, color: "var(--ink-2)" }}>
              {t("shareAnon")}
              <input type="checkbox" checked={share} onChange={() => setShare(!share)} style={{ width: 20, height: 20, accentColor: "var(--lagoon-text)" }} />
            </label>
            <div className="row">
              <a className="btn-ghost" style={{ flex: 1 }} href={mapsLink()} target="_blank" rel="noreferrer">{t("openMaps")}</a>
              <button className="btn-coral" style={{ flex: 1.4 }} onClick={save}>{t("saveTrip")}</button>
            </div>
          </>
        )}
      </section>

      {swapStop && (
        <div className="sheet-back" onClick={() => setSwapIdx(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={t("swapTitle", { name: swapStop.name })} onClick={(e) => e.stopPropagation()}>
            <div aria-hidden="true" style={{ width: 40, height: 4, borderRadius: 4, background: "#D5CDC1", margin: "0 auto 10px" }} />
            <div className="row" style={{ gap: 10, marginBottom: 4 }}>
              <KindBadge kind={swapStop.kind} n={(swapIdx ?? 0) + 1} color={pinColor(swapStop)} />
              <b style={{ fontSize: 16 }}>{t("swapTitle", { name: swapStop.name })}</b>
            </div>
            {swapStop.group === "fixed" ? (
              <p style={{ fontSize: 13, color: "var(--ink-2)" }}>{t("swapFixed")}</p>
            ) : (
              <>
                <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 10px" }}>{t("swapSub")} · {swapStop.time}</p>
                {candidates.length === 0 && <p style={{ fontSize: 13 }}>{t("swapNone")}</p>}
                {candidates.map((c) => (
                  <button key={c.ref} className="card" onClick={() => { if (swapStop.group === "stay") set({ stay: c.ref }); else set({ swaps: { [swapStop.key]: c.ref } }); setSwapIdx(null); }}
                    style={{ width: "100%", textAlign: "left", padding: 12, marginBottom: 8, border: "1.5px solid rgba(15,30,51,0.08)", display: "flex", gap: 10, alignItems: "center", cursor: "pointer", font: "inherit", color: "var(--ink)" }}>
                    <KindBadge kind={c.kind} n="+" color={c.community ? "#7C3AED" : c.verified ? "#0B7366" : "#34415A"} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{c.reason}</div>
                      <div className="row" style={{ gap: 6, marginTop: 4 }}>
                        {c.verified ? <StopBadge tag="verified" licence={c.ref} /> : c.community ? <><StopBadge tag="community" />{c.rating != null && <Stars value={c.rating} size={11} />}</> : <StopBadge tag="public" />}
                      </div>
                    </div>
                    <span style={{ fontFamily: "var(--display)", fontWeight: 800 }}><Usd v={c.costPP} /></span>
                  </button>
                ))}
              </>
            )}
            <button className="btn-ghost" style={{ width: "100%" }} onClick={() => setSwapIdx(null)}>{t("close")}</button>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

export default function TripPage() {
  return (
    <Suspense>
      <TripInner />
    </Suspense>
  );
}
