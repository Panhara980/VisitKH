"use client";

import { useEffect, useState } from "react";
import { BottomNav, Icon, Orbs } from "@/components/ui";
import { camdx, friendlyError, SERVICES, visitkh } from "@/lib/camdx";
import type { CheckResult, SocialListing } from "@/lib/types";
import { LangToggle, riel, usdKhr, useT, type Key } from "@/lib/i18n";

type Look = { c1: string; c2: string; pillBg: string; pillFg: string; label: Key; glyph: "ok" | "bad" | "none" };

function lookFor(r: CheckResult): Look {
  if (r.found && r.verified) return { c1: "#5FE0CC", c2: "#0B7366", pillBg: "var(--lagoon-soft)", pillFg: "var(--lagoon-text)", label: "L_VERIFIED", glyph: "ok" };
  if (r.found) return { c1: "#FF9C8A", c2: "#B42318", pillBg: "var(--red-soft)", pillFg: "var(--red-text)", label: r.status === "SUSPENDED" ? "L_SUSPENDED" : "L_EXPIRED", glyph: "bad" };
  return { c1: "#B9C3D6", c2: "#4A5874", pillBg: "var(--grey-soft)", pillFg: "var(--ink-2)", label: "L_NOTFOUND", glyph: "none" };
}

function Seal({ look }: { look: Look }) {
  return (
    <svg aria-hidden="true" width="96" height="104" viewBox="0 0 96 104" style={{ flexShrink: 0 }}>
      <defs>
        <radialGradient id="coin" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor={look.c1} /><stop offset="1" stopColor={look.c2} /></radialGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="0.1" /></linearGradient>
      </defs>
      <ellipse cx="48" cy="96" rx="30" ry="6" fill="#0F1E33" opacity="0.15" />
      <circle cx="48" cy="48" r="44" fill={look.c2} />
      <circle cx="48" cy="44" r="44" fill="url(#coin)" />
      <circle cx="48" cy="44" r="36" fill="none" stroke="url(#rim)" strokeWidth="2" />
      <path d="M48 22l16 7v12c0 10-7 17-16 20-9-3-16-10-16-20V29z" fill="#fff" opacity="0.95" />
      {look.glyph === "ok" && <path d="M40 42l6 6 11-12" fill="none" stroke={look.c2} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />}
      {look.glyph === "bad" && <path d="M41 35l14 14M55 35L41 49" fill="none" stroke={look.c2} strokeWidth="4.5" strokeLinecap="round" />}
      {look.glyph === "none" && <path d="M43 37a5 5 0 1 1 6.5 4.8c-1 .4-1.5 1.2-1.5 2.2v1.5M48 51v.5" fill="none" stroke={look.c2} strokeWidth="4" strokeLinecap="round" />}
      <ellipse cx="34" cy="20" rx="14" ry="6" fill="#fff" opacity="0.35" transform="rotate(-25 34 20)" />
    </svg>
  );
}

export default function CheckPage() {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [social, setSocial] = useState<SocialListing[]>([]);
  const [res, setRes] = useState<{ r: CheckResult; ms: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { visitkh<SocialListing[]>("social-candidates").then(setSocial).catch(() => {}); }, []);

  async function check(name: string) {
    if (!name.trim()) return;
    setQ(name); setLoading(true); setError("");
    const t0 = performance.now();
    try {
      const r = await camdx<CheckResult>(SERVICES.checkLicence, { name: name.trim() });
      setRes({ r, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      setError(friendlyError(e)); setRes(null);
    } finally { setLoading(false); }
  }

  const samples = [...social.map((s) => s.name), "Fast Bokor Moto Tours", "Green Pepper Riverside Guesthouse"];
  const notFound = res && !res.r.found ? res.r : undefined;
  const soc = notFound ? social.find((s) => s.name.toLowerCase() === notFound.query.toLowerCase()) : undefined;
  const look = res ? lookFor(res.r) : null;

  const rows: [string, string][] = !res ? [] : res.r.found
    ? [[t("rLicence"), res.r.licence_no], [t("rCategory"), res.r.category.replace("_", " ")], [res.r.status === "ACTIVE" ? t("rValid") : t("rStatus"), res.r.status === "ACTIVE" ? new Date(res.r.expires_on).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : res.r.status]]
    : [[t("rLicence"), t("rNone")], [t("rRegistry"), t("rMot")], [t("rChecked"), new Date(res.r.checked_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })]];

  const message = !res ? "" : res.r.found && res.r.verified ? t("msgVerified")
    : res.r.found && res.r.status === "SUSPENDED" ? t("msgSuspended")
    : res.r.found ? t("msgExpired")
    : t("msgNotFound");

  return (
    <main className="phone">
      <Orbs a="#C9D3FF" b="#8FE3D6" />
      <div>
        <div className="between" style={{ marginBottom: 6 }}><span /><LangToggle /></div>
        <h1 className="h1">{t("isLicensed")}</h1>
        <p className="sub">{t("checkedLive")}</p>
        <a href="/official" className="badge b-verified" style={{ marginTop: 10, height: 28, textDecoration: "none" }}>
          <Icon name="shield" size={12} stroke={2.4} /> {t("officialLink")}
        </a>
      </div>

      <form className="glass" style={{ display: "flex", gap: 8, padding: 6, borderRadius: 20 }} onSubmit={(e) => { e.preventDefault(); check(q); }}>
        <label style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, paddingLeft: 10, minWidth: 0 }}>
          <Icon name="search" color="var(--muted)" />
          <span className="sr-only">Place name</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("checkPh")} style={{ flex: 1, minWidth: 0, border: 0, background: "transparent", font: "500 14px var(--body)", color: "var(--ink)", outline: "none" }} />
        </label>
        <button type="submit" className="btn-dark">{t("checkBtn")}</button>
      </form>

      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 8 }}>{t("socialTry")}</div>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px", padding: "0 20px 4px" }}>
          {samples.map((s) => <button key={s} className="chip" onClick={() => check(s)}>{s}</button>)}
        </div>
      </div>

      {loading && <div className="card row" style={{ padding: 14 }}><span className="spinner" /> {t("asking")}</div>}
      {error && <div className="error">{error}</div>}

      {res && look && !loading && (
        <section aria-live="polite" className="glass" style={{ borderRadius: 28, padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="row" style={{ gap: 16 }}>
            <Seal look={look} />
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <span className="badge" style={{ alignSelf: "flex-start", height: 24, background: look.pillBg, color: look.pillFg, letterSpacing: 0.6, fontWeight: 700 }}>{t(look.label)}</span>
              <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 20, lineHeight: 1.15 }}>{res.r.found ? res.r.name : res.r.query}</span>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>
                {res.r.found ? `${res.r.district} · ${usdKhr(res.r.price_usd)} / ${res.r.price_unit}` : soc ? t("seenOn", { s: soc.source, p: `${soc.claimed_price_usd} (${riel(soc.claimed_price_usd)})` }) : t("searchedByName")}
              </span>
            </div>
          </div>
          <div className="card" style={{ padding: "4px 14px" }}>
            {rows.map(([k, v]) => (
              <div key={k} className="between" style={{ padding: "9px 0", borderBottom: "1px solid #F0EBE3", fontSize: 13 }}>
                <span style={{ color: "var(--muted)" }}>{k}</span><b style={{ textAlign: "right" }}>{v}</b>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, fontWeight: 500 }}>{message}</p>
          <span className="mono" style={{ fontSize: 10.5, color: "var(--muted)" }}>CamDX · MOT/licence-registry/checkLicence · signed · {res.ms} ms</span>
        </section>
      )}
      <BottomNav active="check" />
    </main>
  );
}
