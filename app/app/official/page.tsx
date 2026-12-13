"use client";

import { useEffect, useState } from "react";
import { BottomNav, Icon, Orbs } from "@/components/ui";
import {
  errorText, licenceMeaning, recordTitle, sb, sbAll,
  type SbAlert, type SbDemand, type SbFacility, type SbGeoArea, type SbIncident, type SbLicense, type SbList, type SbRecord,
} from "@/lib/sandbox";

type Step = { ministry: string; title: string; detail: string; state: "ok" | "bad" | "info" | "loading" | "none"; url?: string };

const tone = {
  green: { bg: "var(--lagoon-soft)", fg: "var(--lagoon-text)" },
  red: { bg: "var(--red-soft)", fg: "var(--red-text)" },
  grey: { bg: "var(--grey-soft)", fg: "var(--ink-2)" },
};

const pick = (r: SbRecord, keys: string[]) =>
  keys.filter((k) => r[k] != null && r[k] !== "").map((k) => `${k.replace(/_/g, " ")}: ${String(r[k])}`).join(" · ");

function LicenceChain() {
  const [list, setList] = useState<SbLicense[] | null>(null);
  const [error, setError] = useState("");
  const [sel, setSel] = useState<SbLicense | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);

  useEffect(() => {
    sbAll<SbLicense>("mot", "licenses").then(setList).catch((e) => setError(errorText(e)));
  }, []);

  async function trace(l: SbLicense) {
    setSel(l);
    const m = licenceMeaning(l);
    const s: Step[] = [
      { ministry: "MOT", title: `Licence ${l.license_number}`, detail: `${l.license_type} · ${l.status} · ${l.issued_date} → ${l.expiry_date}. ${m.reason}`, state: m.verified ? "ok" : "bad", url: `/mot/open-api/v1/licenses/${l.id}` },
      { ministry: "MOC", title: "Licence holder", detail: "Looking up the organisation…", state: "loading" },
      { ministry: "MEF", title: "Tax registration & patent", detail: "Waiting…", state: "loading" },
    ];
    setSteps([...s]);
    if (l.holder_type !== "ORGANIZATION") {
      s[1] = { ministry: "MOC", title: "Licence holder", detail: `Held by a ${l.holder_type.toLowerCase()} (${l.holder_id}). Personal data is not requested.`, state: "info" };
      s[2] = { ministry: "MEF", title: "Tax registration & patent", detail: "Not applicable.", state: "none" };
      return setSteps([...s]);
    }
    try {
      const org = await sb<SbRecord>("moc", `organizations/${l.holder_id}`);
      const orgStatus = String(org.status ?? "unknown");
      s[1] = { ministry: "MOC", title: recordTitle(org), detail: pick(org, ["kind", "company_type", "status", "area_id"]) || orgStatus, state: /ACTIVE|REGISTERED/i.test(orgStatus) ? "ok" : "info", url: org._url as string };
    } catch (e) {
      s[1] = { ministry: "MOC", title: "Licence holder", detail: errorText(e), state: "bad" };
    }
    setSteps([...s]);
    try {
      const [tax, pat] = await Promise.all([
        sb<SbList<SbRecord>>("moc", `organizations/${l.holder_id}/tax-registrations`).catch(() => ({ items: [] as SbRecord[] })),
        sb<SbList<SbRecord>>("moc", `organizations/${l.holder_id}/patents`).catch(() => ({ items: [] as SbRecord[] })),
      ]);
      const t = tax.items?.[0], p = pat.items?.[0];
      s[2] = {
        ministry: "MEF",
        title: t || p ? "Registered with MEF" : "No MEF record found",
        detail: [t ? `Tax: ${pick(t, ["status", "tax_status", "registration_number", "tin"]) || t.id}` : "", p ? `Patent: ${pick(p, ["status", "year", "period", "patent_number"]) || p.id}` : ""].filter(Boolean).join(" · ") || "No tax registration or patent linked to this organisation.",
        state: t || p ? "ok" : "info",
        url: `/moc/open-api/v1/organizations/${l.holder_id}/tax-registrations`,
      };
    } catch (e) {
      s[2] = { ministry: "MEF", title: "Tax registration & patent", detail: errorText(e), state: "bad" };
    }
    setSteps([...s]);
  }

  if (error) return <div className="error">{error}</div>;
  if (!list) return <div className="card row" style={{ padding: 14 }}><span className="spinner" /> Loading MOT licences from the CamDX sandbox…</div>;

  return (
    <>
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{list.length} MOT licences in the sandbox. Tap one to trace it across ministries.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {list.map((l) => {
          const m = licenceMeaning(l);
          const c = tone[m.tone];
          return (
            <button key={l.id} onClick={() => trace(l)} className="card" style={{ border: sel?.id === l.id ? "2px solid var(--sunrise)" : "2px solid transparent", padding: "10px 14px", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, font: "inherit", color: "var(--ink)" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{l.license_number}</div>
                <div className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>{l.license_type} · holder {l.holder_id} · until {l.expiry_date}</div>
              </div>
              <span className="badge" style={{ background: c.bg, color: c.fg }}>{m.label}</span>
            </button>
          );
        })}
      </div>

      {sel && (
        <section className="glass" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 4 }} aria-live="polite">
          <h2 style={{ fontFamily: "var(--display)", fontSize: 18, marginBottom: 8 }}>Trust chain · {sel.license_number}</h2>
          {steps.map((st, i) => (
            <div key={i} style={{ display: "flex", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ width: 44, height: 26, borderRadius: 8, background: st.state === "ok" ? "var(--lagoon-soft)" : st.state === "bad" ? "var(--red-soft)" : "var(--grey-soft)", color: st.state === "ok" ? "var(--lagoon-text)" : st.state === "bad" ? "var(--red-text)" : "var(--ink-2)", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{st.ministry}</span>
                {i < steps.length - 1 && <span style={{ flex: 1, borderLeft: "2px dashed #D5CDC1", minHeight: 16 }} />}
              </div>
              <div style={{ paddingBottom: 12, minWidth: 0 }}>
                <div className="row" style={{ fontWeight: 600, fontSize: 14 }}>{st.state === "loading" && <span className="spinner" />}{st.title}</div>
                <div style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.45 }}>{st.detail}</div>
                {st.url && <div className="mono" style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>GET {st.url}</div>}
              </div>
            </div>
          ))}
          <div style={{ marginTop: 4, padding: 12, borderRadius: 14, background: licenceMeaning(sel).verified ? "var(--lagoon-soft)" : "var(--red-soft)", color: licenceMeaning(sel).verified ? "var(--lagoon-text)" : "var(--red-text)", fontSize: 13, fontWeight: 600 }}>
            {licenceMeaning(sel).verified
              ? "VisitKH can recommend this business. The MOC and MEF records are extra trust signals shown to the traveller."
              : "VisitKH will not recommend this business. Only an active, unexpired TOURISM licence counts."}
          </div>
        </section>
      )}
    </>
  );
}

function AreaSafety() {
  const [areas, setAreas] = useState<SbGeoArea[] | null>(null);
  const [areaId, setAreaId] = useState("");
  const [data, setData] = useState<{ incidents: SbIncident[]; alerts: SbAlert[]; demand: SbDemand[] } | null>(null);
  const [facilities, setFacilities] = useState<SbFacility[] | null>(null);
  useEffect(() => { sbAll<SbFacility>("moh", "facilities").then(setFacilities).catch(() => setFacilities([])); }, []);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    sbAll<SbGeoArea>("mop", "geo-areas").then((a) => {
      setAreas(a);
      const kampot = a.find((x) => /kampot/i.test(x.name_en ?? ""));
      setAreaId(kampot?.id ?? "ALL");
    }).catch((e) => setError(errorText(e)));
  }, []);

  useEffect(() => {
    if (!areaId) return;
    setLoading(true); setError("");
    const load = areaId === "ALL"
      ? Promise.all([sbAll<SbIncident>("mpwt", "incidents"), sbAll<SbAlert>("mpwt", "public-alerts"), sbAll<SbDemand>("mot", "tourism-demand")])
      : Promise.all([
          sb<SbList<SbIncident>>("mop", `geo-areas/${areaId}/incidents`, { limit: "100" }).then((r) => r.items),
          sb<SbList<SbAlert>>("mop", `geo-areas/${areaId}/public-alerts`, { limit: "100" }).then((r) => r.items),
          sb<SbList<SbDemand>>("mop", `geo-areas/${areaId}/tourism-demand`, { limit: "100" }).then((r) => r.items),
        ]);
    load.then(([incidents, alerts, demand]) => setData({ incidents, alerts, demand }))
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, [areaId]);

  const name = (id: string) => areas?.find((a) => a.id === id)?.name_en ?? id;
  const openIncidents = data?.incidents.filter((i) => !["RESOLVED", "REJECTED"].includes(i.status)) ?? [];
  const activeAlerts = data?.alerts.filter((a) => a.status === "ACTIVE") ?? [];
  const demand = [...(data?.demand ?? [])].sort((a, b) => a.period.localeCompare(b.period));
  const maxTrips = Math.max(1, ...demand.map((d) => d.trip_count ?? 0));

  return (
    <>
      <label className="field">
        <span>Area (MOP geo-areas)</span>
        <select value={areaId} onChange={(e) => setAreaId(e.target.value)} disabled={!areas}>
          <option value="ALL">All areas</option>
          {areas?.map((a) => <option key={a.id} value={a.id}>{a.name_en ?? a.id} {a.level ? `· ${a.level.toLowerCase()}` : ""}</option>)}
        </select>
      </label>
      {error && <div className="error">{error}</div>}
      {loading && <div className="card row" style={{ padding: 14 }}><span className="spinner" /> Asking MPWT and MOT through the sandbox…</div>}

      {data && !loading && (
        <>
          <section className="card" style={{ padding: 14 }}>
            <div className="between"><b>Road incidents · MPWT</b><span className="badge b-moved">{openIncidents.length} open</span></div>
            {openIncidents.length === 0 && <p style={{ fontSize: 13, color: "var(--muted)", margin: "8px 0 0" }}>No open incidents. Routes are clear.</p>}
            {openIncidents.slice(0, 6).map((i) => (
              <div key={i.id} style={{ padding: "8px 0", borderBottom: "1px solid #F0EBE3", fontSize: 13 }}>
                <b>{i.incident_type}</b> · {i.severity} · {i.status}
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{name(i.area_id)} {i.road_id ? `· ${i.road_id}` : ""} · {i.report_count} reports · {i.reported_at?.slice(0, 10)}</div>
              </div>
            ))}
          </section>

          <section className="card" style={{ padding: 14 }}>
            <div className="between"><b>Public alerts · MPWT</b><span className="badge b-moved">{activeAlerts.length} active</span></div>
            {activeAlerts.length === 0 && <p style={{ fontSize: 13, color: "var(--muted)", margin: "8px 0 0" }}>No active alerts.</p>}
            {activeAlerts.slice(0, 6).map((a) => (
              <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid #F0EBE3", fontSize: 13 }}>
                <b>{a.title}</b>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{a.alert_type} · {a.severity} · {name(a.area_id)} · {a.starts_at?.slice(0, 10)}{a.ends_at ? ` → ${a.ends_at.slice(0, 10)}` : ""}</div>
              </div>
            ))}
          </section>

          <section className="card" style={{ padding: 14 }}>
            <b>Health facilities nearby · MOH</b>
            <p style={{ fontSize: 12, color: "var(--muted)", margin: "4px 0 8px" }}>Shown to travellers for safety. VisitKH reads facility locations only, never patient records.</p>
            {(facilities ?? []).filter((f) => areaId === "ALL" || f.area_id === areaId).slice(0, 5).map((f) => (
              <div key={f.id} style={{ padding: "7px 0", borderBottom: "1px solid #F0EBE3", fontSize: 13 }}>
                <b>{f.facility_name}</b>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{f.facility_type.replace("_", " ").toLowerCase()} · {name(f.area_id)}{f.programs?.length ? ` · ${f.programs.join(", ")}` : ""}</div>
              </div>
            ))}
            {facilities && facilities.filter((f) => areaId === "ALL" || f.area_id === areaId).length === 0 && <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>No facilities listed for this area.</p>}
          </section>

          <section className="card" style={{ padding: 14 }}>
            <b>Tourism demand · MOT</b>
            <p style={{ fontSize: 12, color: "var(--muted)", margin: "4px 0 10px" }}>Official monthly trips (aggregated; small cells suppressed). VisitKH&apos;s planned trips add a forward-looking view.</p>
            {demand.length === 0 && <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>No demand records for this area.</p>}
            {demand.slice(-8).map((d) => (
              <div key={d.id} style={{ marginBottom: 8 }}>
                <div className="between" style={{ fontSize: 12 }}><span>{d.period} · {name(d.area_id)}</span><b>{d.trip_count ?? "suppressed"}</b></div>
                <div style={{ height: 6, borderRadius: 6, background: "#EDE6DC" }}><div style={{ height: 6, borderRadius: 6, background: "var(--lagoon)", width: `${((d.trip_count ?? 0) / maxTrips) * 100}%` }} /></div>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}

export default function OfficialPage() {
  const [tab, setTab] = useState<"chain" | "area">("chain");
  return (
    <main className="phone">
      <Orbs a="#C9D3FF" b="#8FE3D6" />
      <div>
        <span className="badge b-verified"><Icon name="shield" size={12} stroke={2.4} /> CamDX Hackathon sandbox · fictional data</span>
        <h1 className="h1" style={{ marginTop: 10 }}>Official data check</h1>
        <p className="sub">Live from the organisers&apos; sandbox API, linked by shared IDs across ministries.</p>
      </div>
      <div role="tablist" className="glass" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", padding: 4, borderRadius: 16 }}>
        {([["chain", "Licence trust chain"], ["area", "Area safety & demand"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ height: 38, border: 0, borderRadius: 12, background: tab === k ? "var(--ink)" : "transparent", color: tab === k ? "#fff" : "var(--muted)", font: `${tab === k ? 600 : 500} 13px var(--body)`, cursor: "pointer" }}>{label}</button>
        ))}
      </div>
      {tab === "chain" ? <LicenceChain /> : <AreaSafety />}
      <BottomNav active="check" />
    </main>
  );
}
