"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomNav, Icon, KindBadge, Logo, Orbs, Sticker } from "@/components/ui";
import { visitkh } from "@/lib/camdx";
import { LangToggle, useT } from "@/lib/i18n";

type S = { ref?: string; name: string; kind: string; tag: string };
type R = { stars: number; as_described: boolean; report: boolean };

export default function RatePage() {
  const { t } = useT();
  const [stops, setStops] = useState<S[]>([]);
  const [rates, setRates] = useState<Record<string, R>>({});
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem("vkh-last-trip") ?? "null");
      const uniq = new Map<string, S>();
      for (const s of (x?.stops ?? []) as S[]) if (!uniq.has(s.ref ?? s.name)) uniq.set(s.ref ?? s.name, s);
      setStops([...uniq.values()].slice(0, 12));
    } catch {}
  }, []);

  const get = (k: string): R => rates[k] ?? { stars: 5, as_described: true, report: false };
  const upd = (k: string, p: Partial<R>) => setRates({ ...rates, [k]: { ...get(k), ...p } });

  async function send() {
    setBusy(true);
    try {
      const items = stops.map((s) => ({ ref: s.ref, name: s.name, ...get(s.ref ?? s.name) }));
      await visitkh("reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
      setDone(items.length);
      try { const p = JSON.parse(localStorage.getItem("vkh-progress") ?? "{}"); localStorage.setItem("vkh-progress", JSON.stringify({ visited: [], added: 0, ...p, reviewed: (p.reviewed ?? 0) + items.length })); } catch {}
    } finally { setBusy(false); }
  }

  return (
    <main className="phone">
      <Orbs />
      <div className="between" style={{ height: 40 }}><Logo /><LangToggle /></div>
      <div style={{ position: "relative" }}>
        <h1 className="h1">{t("rateTitle")}</h1>
        <p className="sub">{t("rateSub")}</p>
        <Sticker color="#DDF5F1" rotate={-6} style={{ position: "absolute", right: 0, top: -8 }}>Human check ✓</Sticker>
      </div>

      {done > 0 ? (
        <div className="glass" style={{ padding: 20, textAlign: "center" }}>
          <div style={{ fontSize: 40 }} aria-hidden="true">🙏</div>
          <p style={{ fontSize: 15, fontWeight: 600 }}>{t("rateThanks", { n: done })}</p>
          <Link href="/community" className="btn-primary" style={{ marginTop: 10 }}>{t("comTitle")}<span className="arrow"><Icon name="arrow" color="var(--ink)" /></span></Link>
        </div>
      ) : stops.length === 0 ? (
        <div className="card" style={{ padding: 16 }}><Link href="/">{t("build")} →</Link></div>
      ) : (
        <>
          {stops.map((s) => {
            const k = s.ref ?? s.name;
            const r = get(k);
            return (
              <div key={k} className="card" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, border: r.report ? "2px solid var(--red-text)" : "2px solid transparent" }}>
                <div className="row" style={{ gap: 10 }}>
                  <KindBadge kind={s.kind} n="" color={s.tag === "community" ? "#7C3AED" : "#0F1E33"} />
                  <b style={{ fontSize: 14, flex: 1 }}>{s.name}</b>
                </div>
                <div className="between">
                  <div role="radiogroup" aria-label={`Stars for ${s.name}`} className="row" style={{ gap: 2 }}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button key={i} role="radio" aria-checked={r.stars === i} aria-label={`${i}`} onClick={() => upd(k, { stars: i })} style={{ border: 0, background: "transparent", padding: 1, cursor: "pointer" }}>
                        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill={i <= r.stars ? "#FFB020" : "#E5DED3"}><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
                      </button>
                    ))}
                  </div>
                  <label className="row" style={{ fontSize: 12, gap: 6 }}><input type="checkbox" checked={r.as_described} onChange={() => upd(k, { as_described: !r.as_described })} style={{ width: 18, height: 18, accentColor: "var(--lagoon-text)" }} />{t("asDescribed")}</label>
                </div>
                <label className="row" style={{ fontSize: 12, gap: 6, color: "var(--red-text)" }}><input type="checkbox" checked={r.report} onChange={() => upd(k, { report: !r.report })} style={{ width: 18, height: 18, accentColor: "var(--red-text)" }} /><Icon name="flag" size={14} /> {t("report")}</label>
              </div>
            );
          })}
          <button className="btn-primary" disabled={busy} onClick={send}>{t("sendRatings")}<span className="arrow"><Icon name="arrow" color="var(--ink)" /></span></button>
        </>
      )}
      <BottomNav active="trip" />
    </main>
  );
}
