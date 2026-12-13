"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon, Logo } from "@/components/ui";
import { riel } from "@/lib/i18n";
import { camdx, CLIENT_PROVINCE, friendlyError, GATEWAY, SERVICES } from "@/lib/camdx";
import { cap } from "@/lib/trip";
import type { Alert, Demand, DemandGroup } from "@/lib/types";

const PERIODS = [
  { label: "Fri 18 – Sun 20 Dec 2026", from: "2026-12-18", to: "2026-12-20" },
  { label: "Christmas week (21–27 Dec)", from: "2026-12-21", to: "2026-12-27" },
  { label: "New Year (28 Dec – 3 Jan)", from: "2026-12-28", to: "2027-01-03" },
  { label: "All of January 2027", from: "2027-01-01", to: "2027-01-31" },
];

type LogEntry = { seq: number; time: string; client: string | null; service: string; status: number };

const pretty = (k: string) => (k.startsWith("other") ? "Other (small groups hidden)" : cap(k.replace(/_/g, " ")));

function Bars({ title, rows, color, unit = "share" }: { title: string; rows: DemandGroup[]; color: string; unit?: "share" | "trips" }) {
  const max = Math.max(...rows.map((r) => (unit === "trips" ? r.trips : r.share_of_visitors)), 0.0001);
  return (
    <section className="pglass" style={{ flex: "1 1 300px" }}>
      <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>{title}</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map((r) => {
          const hidden = r.key.startsWith("other");
          const v = unit === "trips" ? r.trips : r.share_of_visitors;
          return (
            <div key={r.key}>
              <div className="between" style={{ fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: hidden ? "#8293AE" : "#EEF2F8" }}>{pretty(r.key)}</span>
                <b>{unit === "trips" ? `${r.trips} trips` : `${Math.round(r.share_of_visitors * 100)}%`}</b>
              </div>
              <div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.08)" }}>
                <div style={{ height: 8, borderRadius: 999, width: `${(v / max) * 100}%`, background: hidden ? "#5B6B85" : color }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function ProvincePage() {
  const [p, setP] = useState(PERIODS[0]);
  const [demand, setDemand] = useState<Demand | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await camdx<Demand>(SERVICES.plannedDemand, { province: "KAMPOT", from: p.from, to: p.to }, CLIENT_PROVINCE);
      setDemand(d);
      setError("");
      const al = await camdx<{ items: Alert[] }>(SERVICES.activeAlerts, { from: p.from, to: p.to }).catch(() => ({ items: [] }));
      setAlerts(al.items);
      const l = await fetch(`${GATEWAY}/log`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({ entries: [] }));
      setLog((l.entries as LogEntry[]).slice(-5).reverse());
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [p]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const d = demand && !demand.suppressed ? demand : null;
  const share = (rows: DemandGroup[], key: string) => rows.find((r) => r.key === key)?.share_of_visitors ?? 0;
  const natureTrips = d?.interests.find((i) => i.key === "nature")?.trips ?? 0;
  const firstDay = d?.arrivals_by_date[0];

  return (
    <main style={{ minHeight: "100vh", background: "#0B1628", color: "#EEF2F8", position: "relative", overflow: "hidden" }}>
      <style>{`.pglass{padding:20px;border-radius:22px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);backdrop-filter:blur(20px);min-width:0}`}</style>
      <div aria-hidden="true" className="orb" style={{ width: 520, height: 520, background: "#FF7A50", opacity: 0.28, top: -220, right: -120, filter: "blur(140px)" }} />
      <div aria-hidden="true" className="orb" style={{ width: 520, height: 520, background: "#12A594", opacity: 0.25, bottom: -260, left: -160, filter: "blur(150px)" }} />

      <div style={{ position: "relative", maxWidth: 1200, margin: "0 auto", padding: "28px 28px 48px", display: "flex", flexDirection: "column", gap: 24 }}>
        <header className="between" style={{ flexWrap: "wrap" }}>
          <div className="row" style={{ gap: 12 }}>
            <Logo size={34} dark />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 13, color: "#9FB0C9" }}>for Provinces · Kampot Provincial Department of Tourism</span>
            </div>
          </div>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <span className="row mono" style={{ height: 38, padding: "0 14px", borderRadius: 12, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", fontSize: 12, color: "#8FE3D6" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: error ? "#FF6B6B" : "#3DDBC4" }} /> CamDX · signed · live
            </span>
            <label className="row" style={{ height: 38, padding: "0 14px", borderRadius: 12, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.18)", fontSize: 13 }}>
              Period
              <select value={p.from} onChange={(e) => setP(PERIODS.find((x) => x.from === e.target.value)!)} style={{ border: 0, background: "transparent", color: "#fff", font: "600 13px var(--body)" }}>
                {PERIODS.map((x) => <option key={x.from} value={x.from} style={{ color: "#000" }}>{x.label}</option>)}
              </select>
            </label>
            <Link href="/" style={{ color: "#8FE3D6", fontSize: 13 }}>Traveller app →</Link>
          </div>
        </header>

        {error && <div className="error">{error}</div>}

        {demand?.suppressed && (
          <div className="pglass"><h1 style={{ fontFamily: "var(--display)", fontSize: 28 }}>Not enough trips to show this period safely.</h1><p style={{ color: "#9FB0C9" }}>{demand.reason}. Groups under 20 trips are hidden to protect privacy.</p></div>
        )}

        {d && (
          <>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1.4, textTransform: "uppercase", color: "#FF9A75" }}>Planned demand · {p.label}</span>
              <h1 style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.05, letterSpacing: -1.5, maxWidth: 820, margin: "8px 0" }}>
                {d.planned_visitors} people plan to visit Kampot before they arrive.
              </h1>
              <p style={{ margin: 0, fontSize: 14, color: "#9FB0C9" }}>{d.label}.</p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
              {[
                ["Planned visitors", String(d.planned_visitors), `from ${d.trips} trips · avg group ${d.avg_group_size}`],
                ["Students", `${Math.round(share(d.traveller_type, "student") * 100)}%`, "of planned visitors"],
                ["Avg budget", `$${d.avg_budget_usd_per_person_day}`, `per person per day · ${riel(d.avg_budget_usd_per_person_day)}`],
                ["Busiest arrival", firstDay && !firstDay.key.startsWith("other") ? new Date(firstDay.key).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "—", firstDay ? `${Math.round(firstDay.share_of_visitors * 100)}% arrive that day` : ""],
              ].map(([label, value, note]) => (
                <div key={label} className="pglass" style={{ flex: "1 1 220px" }}>
                  <div style={{ fontSize: 13, color: "#9FB0C9" }}>{label}</div>
                  <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 40, letterSpacing: -1, color: "#fff" }}>{value}</div>
                  <div style={{ fontSize: 12, color: "#8FE3D6" }}>{note}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
              <Bars title="Arriving from" rows={d.origin} color="#FF9A75" />
              <Bars title="Who is coming" rows={d.traveller_type} color="#3DDBC4" />
              <Bars title="What they want" rows={d.interests.slice(0, 5)} color="#A9B8FF" unit="trips" />
            </div>
          </>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {alerts.length > 0 && d && (
            <section className="pglass row" style={{ flex: "1 1 340px", alignItems: "flex-start", gap: 14, background: "rgba(255,122,80,0.12)", border: "1px solid rgba(255,154,117,0.35)" }}>
              <Icon name="rain" size={22} color="#FFB59A" />
              <div>
                <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Weather overlap</h2>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "#E3D3CB" }}>
                  {alerts[0].issuer.replace(" (mock)", "")}: {alerts[0].area} — {alerts[0].advice} {natureTrips ? `${natureTrips} planned trips list nature.` : ""}
                </p>
              </div>
            </section>
          )}
          <section className="pglass row" style={{ flex: "1 1 340px", alignItems: "flex-start", gap: 14 }}>
            <Icon name="lock" size={22} color="#8FE3D6" />
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Privacy by design</h2>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "#C4CEDD" }}>No names, phones or IDs leave VisitKH. Only opted-in trips are counted, and any group under 20 trips is shown as &ldquo;other&rdquo;.</p>
            </div>
          </section>
          <section className="pglass mono" style={{ flex: "1 1 340px", fontSize: 11.5, background: "rgba(0,0,0,0.25)" }}>
            <h2 style={{ fontFamily: "var(--body)", fontSize: 15, fontWeight: 600, marginBottom: 10 }}>Latest CamDX exchanges</h2>
            {log.map((e) => (
              <div key={e.seq} className="between" style={{ color: "#C4CEDD", marginBottom: 6 }}>
                <span>{e.time.slice(11, 19)} {(e.client ?? "?").split("/")[2]} → {e.service.split("/")[2]} {e.service.split("/")[4]}</span>
                <span style={{ color: e.status < 300 ? "#3DDBC4" : "#FF9A75" }}>{e.status}</span>
              </div>
            ))}
            <a href={`${GATEWAY}/console`} target="_blank" rel="noreferrer" style={{ color: "#8FE3D6", fontFamily: "var(--body)", fontSize: 12 }}>Open the live CamDX console →</a>
          </section>
        </div>
      </div>
    </main>
  );
}
