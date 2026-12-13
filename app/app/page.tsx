"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BottomNav, Icon, Logo, Orbs, Sticker } from "@/components/ui";
import { LangToggle, riel, usdKhr, useT, type Key } from "@/lib/i18n";
import { datesBetween, DEFAULT_TRIP, tripToQuery, VIBES } from "@/lib/trip";
import type { MustItem } from "@/lib/types";

const VIBE_ICON: Record<string, React.ReactNode> = {
  nature: <path d="M5 21c0-9 6-15 15-16-1 9-7 15-15 16zM5 21l7-7" />,
  chill: <><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /></>,
  food: <><path d="M3 11h18a9 9 0 0 1-18 0z" /><path d="M8 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4" /></>,
  culture: <><path d="M12 2l3 5H9zM6 10h12M7 10v9M17 10v9M12 10v9M4 21h16" /></>,
  adventure: <path d="M3 20l6-11 4 6 3-4 5 9z" />,
  nightlife: <path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" />,
};

const TIERS: { key: Key; usd: number }[] = [
  { key: "saver", usd: 20 },
  { key: "comfort", usd: 45 },
  { key: "treat", usd: 90 },
];

const GROUPS: { key: Key; n: number }[] = [
  { key: "solo", n: 1 },
  { key: "couple", n: 2 },
  { key: "friends", n: 4 },
  { key: "group", n: 12 },
];

// Kampot highlights (public places from the attractions data)
const PLACES = [
  { id: "ATT-08", name: "Kampot Riverside", sub: "sunset · food stalls", photo: "/kampot-riverside.webp", sticker: "stickerSunset" as Key, g: ["#FFB07A", "#E9837A"] },
  { id: "ATT-01", name: "Bokor National Park", sub: "Wat Sampov Pram · cool air", photo: "/places/bokor-wat-sampov-pram.jpg", g: ["#3D6E8A", "#17867A"], art: "mountain" },
  { id: "ATT-07", name: "Secret Lake", sub: "lake · pepper farms", g: ["#8FE3D6", "#12A594"], art: "lake", sticker: "stickerStudent" as Key },
  { id: "ATT-12", name: "Pepper Farms (Kon Sat)", sub: "farm walk", g: ["#7BB36A", "#3F6B3A"], art: "leaf", sticker: "stickerPepper" as Key },
  { id: "ATT-06", name: "Kampot Salt Fields", sub: "landscape · sunset", g: ["#C9D3FF", "#7C8BA6"], art: "salt" },
  { id: "ATT-04", name: "Phnom Chhngok Cave", sub: "7th-century temple", g: ["#E3B98A", "#9A6B3F"], art: "temple" },
];

function PlaceArt({ art }: { art?: string }) {
  const p: Record<string, React.ReactNode> = {
    mountain: <><path d="M0 80 L40 30 L62 55 L90 20 L130 80z" fill="rgba(255,255,255,0.35)" /><circle cx="100" cy="22" r="9" fill="#FFE3C4" /></>,
    lake: <><ellipse cx="65" cy="58" rx="48" ry="14" fill="rgba(255,255,255,0.45)" /><path d="M10 45 q20 -25 40 0 M70 42 q15 -20 30 0" stroke="#fff" strokeWidth="3" fill="none" opacity="0.6" /></>,
    leaf: <><path d="M30 75c0-30 25-50 60-52-3 30-25 50-60 52z" fill="rgba(255,255,255,0.4)" /><circle cx="95" cy="62" r="5" fill="#2E2E2E" /><circle cx="104" cy="66" r="5" fill="#2E2E2E" /><circle cx="99" cy="72" r="5" fill="#2E2E2E" /></>,
    salt: <>{[20, 45, 70, 95].map((x) => <rect key={x} x={x} y="40" width="20" height="30" rx="3" fill="rgba(255,255,255,0.45)" />)}<path d="M15 38 l10 -12 l10 12z M80 38 l10 -14 l10 14z" fill="#fff" opacity="0.7" /></>,
    temple: <><path d="M65 10 l8 14 h-16z M45 30 h40 v8 h-40z M50 38 h30 v34 h-30z" fill="rgba(255,255,255,0.5)" /><path d="M10 80 C30 40 100 40 120 80z" fill="rgba(0,0,0,0.15)" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 130 80" style={{ position: "absolute", left: 0, right: 0, bottom: 34, width: "100%", height: 80 }}>{art ? p[art] : null}</svg>;
}

export default function PlanPage() {
  const router = useRouter();
  const { t, lang, rate } = useT();
  const [trip, setTrip] = useState(DEFAULT_TRIP);
  const [picked, setPicked] = useState<string[]>([]);
  const set = (patch: Partial<typeof trip>) => setTrip({ ...trip, ...patch });
  useEffect(() => {
    // "raise my budget" link from the trip screen: /?budget=60
    const b = Number(new URLSearchParams(window.location.search).get("budget"));
    if (b >= 10 && b <= 150) setTrip((x) => ({ ...x, budget: b }));
  }, []);
  const toggleVibe = (v: string) =>
    set({ vibes: trip.vibes.includes(v) ? trip.vibes.filter((x) => x !== v) : trip.vibes.length < 3 ? [...trip.vibes, v] : trip.vibes });
  const days = datesBetween(trip.start, trip.end).length;
  const total = trip.budget * trip.group * days;

  function go() {
    const must: MustItem[] = picked.map((id) => ({ k: "A", id }));
    router.push(`/places?${tripToQuery({ ...trip, must })}`);
  }

  return (
    <main className="phone">
      <Orbs />
      <div className="between" style={{ height: 40 }}>
        <Logo />
        <LangToggle />
      </div>

      <div>
        <h1 className="h1">{t("whereNext")}</h1>
        <p className="sub">{t("onlyLicensed")}</p>
      </div>

      <div style={{ position: "relative" }}>
        <div style={{ position: "relative", height: 200, borderRadius: 26, overflow: "hidden", boxShadow: "0 18px 40px rgba(15,30,51,0.22)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kampot-riverside.webp" alt="Boats on the Kampot river at sunset, with Bokor mountain behind" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,30,51,0) 45%, rgba(15,30,51,0.55) 100%)" }} />
          <span style={{ position: "absolute", left: 12, bottom: 12, display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 999, background: "rgba(255,255,255,0.22)", border: "1px solid rgba(255,255,255,0.5)", backdropFilter: "blur(14px)", color: "#fff", fontSize: 12, fontWeight: 600 }}>
            <Icon name="shield" size={13} stroke={2.4} /> {t("verifiedPlaces", { n: 26 })}
          </span>
        </div>
        <Sticker color="#FF7A50" rotate={6} style={{ top: -10, right: 14 }}>{t("stickerPepper")}</Sticker>
        <Sticker color="#FFF3C4" rotate={-5} style={{ top: 18, left: -6 }}>{t("stickerSunset")}</Sticker>
      </div>

      <form className="glass" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }} onSubmit={(e) => { e.preventDefault(); go(); }}>
        <div className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="route" color="var(--lagoon-text)" />
          <label style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <span>{t("from")}</span>
            <input value={trip.from} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <Icon name="arrow" size={16} color="var(--muted)" />
          <label style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <span>{t("to")}</span>
            <select value="KAMPOT" onChange={() => {}}><option value="KAMPOT">Kampot</option></select>
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
          <label className="field"><span>{t("arrive")}</span><input type="date" value={trip.start} onChange={(e) => set({ start: e.target.value, end: e.target.value > trip.end ? e.target.value : trip.end })} /></label>
          <label className="field"><span>{t("leave")}</span><input type="date" value={trip.end} min={trip.start} onChange={(e) => set({ end: e.target.value })} /></label>
        </div>

        {/* travellers */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="field" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span>{t("travellers")}</span>
              <b style={{ fontSize: 15 }}>{trip.group === 1 ? t("person") : t("people", { n: trip.group })}</b>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button type="button" aria-label="Fewer travellers" onClick={() => set({ group: Math.max(1, trip.group - 1) })} style={{ width: 36, height: 36, borderRadius: 12, border: 0, background: "var(--sand)", fontSize: 18, cursor: "pointer" }}>−</button>
              <button type="button" aria-label="More travellers" onClick={() => set({ group: Math.min(30, trip.group + 1) })} style={{ width: 36, height: 36, borderRadius: 12, border: 0, background: "var(--ink)", color: "#fff", fontSize: 18, cursor: "pointer" }}>+</button>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {GROUPS.map((g) => (
              <button key={g.key} type="button" className={`tier ${trip.group === g.n ? "on" : ""}`} onClick={() => set({ group: g.n })}>
                {t(g.key)}<br /><span style={{ fontWeight: 500, fontSize: 11, opacity: 0.8 }}>{g.n === 12 ? "10+" : g.n}</span>
              </button>
            ))}
          </div>
          {trip.group > 10 && <span className="badge b-pick" style={{ alignSelf: "flex-start", height: "auto", padding: "4px 10px", whiteSpace: "normal" }}>{t("bigGroupHint")}</span>}
        </div>

        {/* budget */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="between" style={{ fontSize: 13, fontWeight: 600 }}>
            <span>{t("budgetPP")}</span>
            <span style={{ textAlign: "right" }}>
              <span style={{ fontFamily: "var(--display)", fontSize: 20, fontWeight: 800 }}>${trip.budget}</span>
              <span style={{ display: "block", fontSize: 11, fontWeight: 500, color: "var(--muted)" }}>{riel(trip.budget)}</span>
            </span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {TIERS.map((x) => (
              <button key={x.key} type="button" className={`tier ${trip.budget === x.usd ? "on" : ""}`} onClick={() => set({ budget: x.usd })}>
                {t(x.key)}<br /><span style={{ fontWeight: 500, fontSize: 11, opacity: 0.8 }}>${x.usd}</span><br /><span style={{ fontWeight: 500, fontSize: 9.5, opacity: 0.7 }}>{riel(x.usd)}</span>
              </button>
            ))}
          </div>
          <input type="range" aria-label={t("budgetPP")} min={10} max={150} step={5} value={trip.budget} onChange={(e) => set({ budget: Number(e.target.value) })} />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{t("tripTotal", { x: usdKhr(total), n: trip.group, d: days })}</span>
          <span style={{ fontSize: 11, color: rate.live ? "var(--lagoon-text)" : "var(--muted)" }}>{rate.live ? t("rateLive", { r: rate.usdKhr.toLocaleString("en-US"), d: rate.date }) : t("rateDefault", { r: rate.usdKhr.toLocaleString("en-US") })}</span>
          {trip.budget < 25 && <span className="badge b-pick" style={{ alignSelf: "flex-start", height: "auto", padding: "4px 10px", whiteSpace: "normal" }}>{t("lowBudgetTip")}</span>}
        </div>

        {/* vibes */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{t("vibeTitle")} <span style={{ fontWeight: 400, color: "var(--muted)" }}>· {t("pickUp3")}</span></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {VIBES.map((v) => (
              <button key={v} type="button" className={`chip ${trip.vibes.includes(v) ? "on" : ""}`} aria-pressed={trip.vibes.includes(v)} onClick={() => toggleVibe(v)} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{VIBE_ICON[v]}</svg>
                {t(v as Key)}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: 2 }}>
          {t("build")}
          <span className="arrow"><Icon name="arrow" color="var(--ink)" stroke={2.4} /></span>
        </button>
      </form>

      {/* Places in Kampot */}
      <section>
        <div className="between" style={{ alignItems: "flex-end", marginBottom: 10 }}>
          <div>
            <h2 style={{ fontFamily: lang === "km" ? "'Kantumruy Pro', var(--display)" : "var(--display)", fontSize: 20, fontWeight: 700, letterSpacing: lang === "km" ? 0 : -0.5 }}>{t("placesIn")}</h2>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{t("placesInSub")}</span>
          </div>
          {picked.length > 0 && <span className="badge b-pick">{picked.length} {t("added")}</span>}
        </div>
        <div className="hscroll">
          {PLACES.map((p) => {
            const on = picked.includes(p.id);
            return (
              <div key={p.id} style={{ position: "relative", width: 150, height: 196, borderRadius: 22, overflow: "hidden", background: `linear-gradient(160deg, ${p.g[0]}, ${p.g[1]})`, boxShadow: "0 10px 24px rgba(15,30,51,0.15)" }}>
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                ) : <PlaceArt art={p.art} />}
                <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(15,30,51,0.6) 100%)" }} />
                {p.sticker && <Sticker color="#FFF3C4" rotate={-6} style={{ top: 10, left: 8, fontSize: 10, padding: "3px 7px", boxShadow: "2px 2px 0 var(--ink)" }}>{t(p.sticker)}</Sticker>}
                <button type="button" aria-pressed={on} aria-label={`${on ? t("added") : t("add")}: ${p.name}`} onClick={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                  style={{ position: "absolute", top: 8, right: 8, width: 34, height: 34, borderRadius: 12, border: "2px solid #fff", background: on ? "var(--sunrise)" : "rgba(255,255,255,0.3)", backdropFilter: "blur(8px)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  {on ? <Icon name="check" size={16} stroke={3} /> : <span style={{ fontSize: 20, lineHeight: 1 }}>+</span>}
                </button>
                <div style={{ position: "absolute", left: 12, right: 10, bottom: 10, color: "#fff" }}>
                  <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.2 }}>{p.name}</div>
                  <div style={{ fontSize: 11, opacity: 0.9 }}>{p.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <BottomNav active="plan" />
    </main>
  );
}
