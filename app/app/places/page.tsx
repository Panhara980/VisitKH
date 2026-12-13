"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon, Orbs } from "@/components/ui";
import { camdx, friendlyError, SERVICES, visitkh } from "@/lib/camdx";
import { haversineKm } from "@/lib/planner";
import { tripFromQuery, tripToQuery } from "@/lib/trip";
import { LangToggle, riel, usdKhr, useT, type Key } from "@/lib/i18n";
import type { Attraction, CheckResult, Licence, MustItem, SocialListing } from "@/lib/types";

type Alt = { tag: Key; l: Licence; why: string };
type Item =
  | { id: number; status: "checking"; query: string }
  | { id: number; status: "verified"; query: string; l: Licence }
  | { id: number; status: "public"; query: string; a: Attraction }
  | { id: number; status: "bad"; query: string; why: string; source?: string; alts: Alt[]; picked: number; keep: boolean }
  | { id: number; status: "error"; query: string; message: string };

const STAYS = ["hotel", "guesthouse", "homestay", "resort"];
const QUICK = ["Secret Lake", "Riverside Pepper Crab Kitchen", "Secret Riverside Glamping KH", "Fast Bokor Moto Tours"];

function guessCategories(name: string, social?: SocialListing, found?: Licence): string[] {
  if (found) return STAYS.includes(found.category) ? STAYS : [found.category];
  const s = `${name} ${social?.category ?? ""}`.toLowerCase();
  if (/accommodation|guest|hotel|room|glamping|stay|bungalow|resort|hostel|homestay/.test(s)) return STAYS;
  if (/tour|moto|jeep|trip|kayak|cruise|adventure/.test(s)) return ["tour_operator"];
  return ["restaurant"];
}

function nameFromInput(raw: string) {
  const t = raw.trim();
  if (!/[/.]/.test(t) || !/^https?:|www\.|\.com/.test(t)) return t;
  const seg = t.replace(/[?#].*$/, "").split("/").filter(Boolean).pop() ?? t;
  return decodeURIComponent(seg).replace(/[-_+]/g, " ").replace(/@.*$/, "").trim();
}

function PlacesInner() {
  const router = useRouter();
  const trip = tripFromQuery(useSearchParams());
  const { t } = useT();
  const preset = trip.must; // places already picked on the Plan screen
  const [input, setInput] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [social, setSocial] = useState<SocialListing[]>([]);

  useEffect(() => {
    visitkh<Attraction[]>("attractions").then(setAttractions).catch(() => {});
    visitkh<SocialListing[]>("social-candidates").then(setSocial).catch(() => {});
  }, []);

  const update = (id: number, next: Item) => setItems((xs) => xs.map((x) => (x.id === id ? next : x)));

  const picksCoords = () => [
    ...preset.flatMap((m) => { const a = m.k === "A" ? attractions.find((x) => x.id === m.id) : undefined; return a ? [{ lat: a.lat, lng: a.lng }] : []; }),
    ...items.flatMap((x): { lat: number; lng: number }[] => (x.status === "verified" ? [{ lat: x.l.lat, lng: x.l.lng }] : x.status === "public" ? [{ lat: x.a.lat, lng: x.a.lng }] : [])),
  ];

  async function add(raw: string) {
    const query = nameFromInput(raw);
    if (!query) return;
    const id = Date.now();
    setItems((xs) => [...xs, { id, status: "checking", query }]);
    setInput("");
    try {
      const r = await camdx<CheckResult>(SERVICES.checkLicence, { name: query });
      if (r.found && r.verified) return update(id, { id, status: "verified", query, l: r });
      const att = !r.found ? attractions.find((a) => a.name.toLowerCase().includes(query.toLowerCase()) || query.toLowerCase().includes(a.name.toLowerCase())) : undefined;
      if (att) return update(id, { id, status: "public", query: att.name, a: att });

      const soc = social.find((s) => s.name.toLowerCase() === query.toLowerCase());
      const found = r.found ? (r as Licence) : undefined;
      const cats = guessCategories(query, soc, found);
      // share of the daily budget each kind of place may use (same rule as the planner)
      const capFor = (c: string[]) => Math.round(trip.budget * (c.includes("hotel") ? 0.6 : c.includes("restaurant") ? 0.4 : 0.5));
      const [inBudget, all] = await Promise.all([
        camdx<{ items: Licence[] }>(SERVICES.listLicensed, { category: cats.join(","), maxPrice: String(capFor(cats)) }),
        camdx<{ items: Licence[] }>(SERVICES.listLicensed, { category: cats.join(",") }),
      ]);
      const pts = picksCoords();
      const near = (l: Licence) => (pts.length ? Math.min(...pts.map((p) => haversineKm(p, l))) : 0);
      const fit = (l: Licence) => l.vibes.filter((v) => trip.vibes.includes(v)).length;
      const value = (l: Licence) => fit(l) * 2 - near(l) / 3; // vibe match, minus a penalty for every 3 km from the traveller's picks
      const ranked = [...inBudget.items].sort((a, b) => value(b) - value(a) || a.price_usd - b.price_usd);
      const alts: Alt[] = [];
      const reason = (l: Licence) => {
        const v = l.vibes.filter((x) => trip.vibes.includes(x));
        const d = near(l);
        return [v.length ? v.join(" & ") : l.district, pts.length && d < 2 ? "near your picks" : ""].filter(Boolean).join(", ");
      };
      if (ranked[0]) alts.push({ tag: "BEST", l: ranked[0], why: reason(ranked[0]) });
      const cheapest = [...inBudget.items].filter((l) => l.licence_no !== ranked[0]?.licence_no).sort((a, b) => a.price_usd - b.price_usd)[0];
      if (cheapest) alts.push({ tag: "CHEAP", l: cheapest, why: reason(cheapest) });
      const cap = capFor(cats);
      const splurge = all.items.filter((l) => l.price_usd > cap && l.price_usd <= cap * 2).sort((a, b) => value(b) - value(a))[0];
      if (splurge) alts.push({ tag: "SPLURGE", l: splurge, why: `${reason(splurge)} · ${usdKhr(splurge.price_usd - cap)} above your usual` });

      const why = found
        ? found.status === "SUSPENDED" ? t("licSuspended") : t("licExpired")
        : t("noLicence");
      update(id, { id, status: "bad", query: found?.name ?? query, why, source: soc?.source, alts, picked: 0, keep: false });
    } catch (e) {
      update(id, { id, status: "error", query, message: friendlyError(e) });
    }
  }

  const must: MustItem[] = useMemo(
    () =>
      items.flatMap((x): MustItem[] => {
        if (x.status === "verified") return [{ k: "L", id: x.l.licence_no }];
        if (x.status === "public") return [{ k: "A", id: x.a.id }];
        if (x.status === "bad") {
          const out: MustItem[] = [];
          if (x.picked >= 0 && x.alts[x.picked]) out.push({ k: "L", id: x.alts[x.picked].l.licence_no });
          if (x.keep) out.push({ k: "O", name: x.query });
          return out;
        }
        return [];
      }),
    [items],
  );
  const allMust: MustItem[] = [...preset.filter((p) => !must.some((m) => JSON.stringify(m) === JSON.stringify(p))), ...must];
  const presetNames = preset.flatMap((m) => (m.k === "A" ? [attractions.find((a) => a.id === m.id)?.name ?? m.id] : []));

  const spend = items.reduce((s, x) => {
    if (x.status === "verified") return s + x.l.price_usd;
    if (x.status === "public") return s + x.a.entry_fee_usd;
    if (x.status === "bad" && x.alts[x.picked]) return s + x.alts[x.picked].l.price_usd;
    return s;
  }, 0);

  return (
    <main className="phone" style={{ gap: 12 }}>
      <Orbs a="#FFB59A" b="#C9D3FF" />
      <div className="between" style={{ height: 40 }}>
        <Link href="/" className="icon-btn" aria-label="Back"><Icon name="back" stroke={2.2} /></Link>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{t("step2")}</span>
        <div className="row"><LangToggle /><Link href={`/trip?${tripToQuery(trip)}`} style={{ fontSize: 13, fontWeight: 600, textDecoration: "none" }}>{t("skip")}</Link></div>
      </div>
      <div>
        <h1 className="h1" style={{ fontSize: 28 }}>{t("placesLove")}</h1>
        <p className="sub">{t("placesSub")}</p>
        {presetNames.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>{presetNames.map((n) => <span key={n} className="badge b-pick"><Icon name="check" size={11} stroke={3} />{n}</span>)}</div>}
      </div>

      <form className="glass" style={{ display: "flex", gap: 8, padding: 6, borderRadius: 18 }} onSubmit={(e) => { e.preventDefault(); add(input); }}>
        <label style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, paddingLeft: 10, minWidth: 0 }}>
          <Icon name="link" color="var(--muted)" />
          <span className="sr-only">Place name or link</span>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("searchPh")} style={{ flex: 1, minWidth: 0, border: 0, background: "transparent", font: "500 14px var(--body)", color: "var(--ink)", outline: "none" }} />
        </label>
        <button className="btn-dark" type="submit" style={{ height: 40 }}>{t("add")}</button>
      </form>

      {items.length === 0 && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 8 }}>{t("tryOne")}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {QUICK.map((q) => <button key={q} className="chip" onClick={() => add(q)}>{q}</button>)}
          </div>
        </div>
      )}

      {items.map((x) => {
        if (x.status === "checking")
          return <div key={x.id} className="card row" style={{ padding: 14, gap: 12 }}><span className="spinner" /> <span style={{ fontSize: 14 }}>{t("checking", { q: x.query })}</span></div>;
        if (x.status === "error")
          return <div key={x.id} className="error">{x.message}</div>;
        if (x.status === "verified" || x.status === "public") {
          const ok = x.status === "verified";
          return (
            <div key={x.id} className="card row" style={{ padding: "10px 14px", gap: 12 }}>
              <span style={{ width: 36, height: 36, borderRadius: 12, background: ok ? "var(--lagoon-soft)" : "var(--grey-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name={ok ? "shield" : "pin"} color={ok ? "var(--lagoon-text)" : "var(--ink-2)"} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{ok ? x.l.name : x.a.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  {ok ? `${t("motVerified")} · ${usdKhr(x.l.price_usd)} · ${x.l.price_usd <= trip.budget ? t("fitsBudget") : t("overBudget")}` : `${t("publicPlace")} · ${x.a.entry_fee_usd ? usdKhr(x.a.entry_fee_usd) : t("free")} · ${t("bestAt", { t: x.a.best_time })}`}
                </div>
              </div>
              <button aria-label={`Remove ${x.query}`} onClick={() => setItems((xs) => xs.filter((y) => y.id !== x.id))} style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--muted)" }}><Icon name="x" size={16} /></button>
            </div>
          );
        }
        return (
          <section key={x.id} className="glass" style={{ padding: 14, borderRadius: 22, border: "1px solid #FFD2C2", display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="row" style={{ gap: 12 }}>
              <span style={{ width: 36, height: 36, borderRadius: 12, background: "var(--red-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="x" color="var(--red-text)" stroke={2.4} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{x.query}</div>
                <div style={{ fontSize: 12, color: "var(--red-text)", fontWeight: 600 }}>{x.source ? `${t("fromSource", { s: x.source })} · ` : ""}{x.why}</div>
              </div>
            </div>
            {x.alts.length > 0 ? (
              <>
                <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)" }}>{t("altIntro", { b: usdKhr(trip.budget) })}</p>
                <div role="radiogroup" aria-label="Choose a verified alternative" style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -14px", padding: "0 14px 4px" }}>
                  {x.alts.map((a, i) => {
                    const on = x.picked === i;
                    return (
                      <button key={a.l.licence_no} role="radio" aria-checked={on} onClick={() => update(x.id, { ...x, picked: on ? -1 : i })}
                        style={{ flex: "0 0 160px", textAlign: "left", padding: 10, borderRadius: 16, border: `2px solid ${on ? "var(--sunrise)" : "transparent"}`, background: on ? "#FFF4EE" : "#fff", display: "flex", flexDirection: "column", gap: 4, cursor: "pointer", color: "var(--ink)", boxShadow: on ? "none" : "0 2px 8px rgba(15,30,51,0.06)" }}>
                        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.5, color: on ? "#C2410C" : "var(--muted)" }}>{t(a.tag)}</span>
                        <span style={{ fontWeight: 600, fontSize: 13, lineHeight: 1.25 }}>{a.l.name}</span>
                        <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 16 }}>${a.l.price_usd} <span style={{ fontSize: 11, fontWeight: 500, fontFamily: "var(--body)", color: "var(--muted)" }}>/ {a.l.price_unit}</span></span>
                        <span className="khr">{riel(a.l.price_usd)}</span>
                        <span style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.35 }}>{a.why}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)" }}>{t("noAlt")}</p>
            )}
            <label className="row" style={{ fontSize: 12, color: "var(--muted)" }}>
              <input type="checkbox" checked={x.keep} onChange={() => update(x.id, { ...x, keep: !x.keep })} style={{ width: 18, height: 18, accentColor: "var(--ink)" }} />
              {t("keepOwn")}
            </label>
          </section>
        );
      })}

      {items.length > 0 && (
        <div className="glass" style={{ padding: "10px 14px", borderRadius: 16, display: "flex", flexDirection: "column", gap: 6 }}>
          <div className="between" style={{ fontSize: 12 }}><span style={{ color: "var(--muted)" }}>{t("picksPerDay")}</span><b>${spend} {t("of")} ${trip.budget} <span className="khr">({riel(spend)})</span></b></div>
          <div style={{ height: 8, borderRadius: 999, background: "#EDE6DC" }}>
            <div style={{ height: 8, borderRadius: 999, background: spend > trip.budget ? "var(--sunrise)" : "var(--lagoon)", width: `${Math.min(100, (spend / trip.budget) * 100)}%` }} />
          </div>
        </div>
      )}

      <button className="btn-primary" onClick={() => router.push(`/trip?${tripToQuery({ ...trip, must: allMust })}`)} disabled={items.some((x) => x.status === "checking")}>
        {allMust.length ? t("planAround") : t("planRoute")}
        <span className="arrow"><Icon name="arrow" color="var(--ink)" stroke={2.4} /></span>
      </button>
    </main>
  );
}

export default function PlacesPage() {
  return (
    <Suspense>
      <PlacesInner />
    </Suspense>
  );
}
