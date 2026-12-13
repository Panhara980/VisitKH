"use client";

import QRCode from "qrcode";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomNav, Icon, Logo, Orbs, Sticker } from "@/components/ui";
import { LangToggle, riel, usdKhr, useT } from "@/lib/i18n";

type Last = { query: string; start: string; end: string; group: number; totalPP: number; pass: { feePP: number; discount: number; savingPP: number; partners: string[] } };
const FALLBACK: Last = { query: "", start: "2026-12-18", end: "2026-12-20", group: 4, totalPP: 85, pass: { feePP: 5, discount: 0.15, savingPP: 6, partners: ["Green Pepper Riverside Guesthouse", "Bokor Viewpoint Café", "Riverside Pepper Crab Kitchen", "Kampot River Tours Co.", "Old Market Noodle House"] } };

export default function PassPage() {
  const { t, lang } = useT();
  const [trip, setTrip] = useState<Last>(FALLBACK);
  const [active, setActive] = useState(false);
  const [qr, setQr] = useState("");
  const [passId, setPassId] = useState("");

  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem("vkh-last-trip") ?? "null");
      if (x?.pass) setTrip(x);
      const saved = localStorage.getItem("vkh-pass");
      if (saved) { setPassId(saved); setActive(true); }
    } catch {}
  }, []);

  useEffect(() => {
    if (!active || !passId) return;
    QRCode.toDataURL(`VISITKH-PASS|${passId}|${trip.start}|${trip.end}|${trip.group}`, { margin: 1, width: 360, color: { dark: "#0F1E33", light: "#FFFFFF" } }).then(setQr);
  }, [active, passId, trip]);

  function subscribe() {
    const id = `VKH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setPassId(id); setActive(true);
    try { localStorage.setItem("vkh-pass", id); } catch {}
  }
  const fmt = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString(lang === "km" ? "km-KH" : "en-GB", { day: "numeric", month: "short" });

  return (
    <main className="phone">
      <Orbs a="#FFB59A" b="#C9D3FF" />
      <div className="between" style={{ height: 40 }}><Logo /><LangToggle /></div>

      <section style={{ position: "relative", padding: 22, borderRadius: 28, color: "#fff", background: "linear-gradient(140deg, #0F1E33 0%, #24385C 60%, #3B2A55 100%)", boxShadow: "0 20px 40px rgba(15,30,51,0.3)", overflow: "hidden" }}>
        <span aria-hidden="true" style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: "#FF7A50", opacity: 0.35, filter: "blur(40px)", right: -60, top: -60 }} />
        <Sticker color="#FF7A50" rotate={7} style={{ right: 14, top: 14 }}>-{Math.round(trip.pass.discount * 100)}%</Sticker>
        <div className="row" style={{ gap: 8, position: "relative" }}><Icon name="ticket" color="#FF9A75" size={22} /><b style={{ fontSize: 18 }}>{t("passTitle")}</b></div>
        <h1 style={{ position: "relative", fontSize: 26, lineHeight: 1.2, margin: "10px 0 6px", fontFamily: lang === "km" ? "'Kantumruy Pro'" : "var(--display)" }}>{t("passHero")}</h1>
        <p style={{ position: "relative", margin: 0, fontSize: 13, color: "#C4CEDD" }}>{t("passValid", { a: fmt(trip.start), b: fmt(trip.end) })} · Kampot</p>

        {active ? (
          <div style={{ position: "relative", marginTop: 16, padding: 14, borderRadius: 20, background: "#fff", color: "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <span className="badge b-verified"><Icon name="check" size={12} stroke={3} /> {t("passActive")}</span>
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`VisitKH Pass QR code ${passId}`} style={{ width: 200, height: 200 }} />
            ) : <span className="spinner" />}
            <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{passId}</span>
          </div>
        ) : (
          <div style={{ position: "relative", marginTop: 16 }}>
            <div style={{ fontFamily: "var(--display)", fontSize: 34, fontWeight: 800 }}>${trip.pass.feePP} <span style={{ fontSize: 13, fontWeight: 500, fontFamily: "var(--body)", color: "#C4CEDD" }}>{t("passPrice", { x: "" }).replace(/^\s*/, "")} · {riel(trip.pass.feePP)}</span></div>
            <div style={{ color: "#8FE3D6", fontWeight: 700, marginTop: 2 }}>{t("passSave", { x: usdKhr(Math.max(0, trip.pass.savingPP)) })}</div>
            <button className="btn-coral" style={{ width: "100%", marginTop: 14, height: 52, fontSize: 15 }} onClick={subscribe}>{t("buyNow")}</button>
          </div>
        )}
      </section>

      <section className="glass" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        {[t("passHow1"), t("passHow2"), t("passHow3", { d: Math.round(trip.pass.discount * 100) })].map((s, i) => (
          <div key={i} className="row" style={{ gap: 12 }}>
            <span style={{ width: 30, height: 30, borderRadius: 10, background: "var(--sunrise-soft)", color: "var(--sunrise-text)", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</span>
            <span style={{ fontSize: 14 }}>{s}</span>
          </div>
        ))}
      </section>

      <section className="card" style={{ padding: 16 }}>
        <b style={{ fontSize: 15 }}>{t("passPartners")} · {trip.pass.partners.length}</b>
        {trip.pass.partners.map((p) => (
          <div key={p} className="between" style={{ padding: "9px 0", borderBottom: "1px solid #F0EBE3", fontSize: 13 }}>
            <span>{p}</span><span className="badge b-pick">-{Math.round(trip.pass.discount * 100)}%</span>
          </div>
        ))}
        {!trip.query && <p style={{ fontSize: 12, color: "var(--muted)", margin: "10px 0 0" }}><Link href="/">{t("build")} →</Link></p>}
      </section>
      <p style={{ textAlign: "center", fontSize: 11, color: "var(--muted)", margin: 0 }}>{t("passDemo")}</p>
      <BottomNav active="pass" />
    </main>
  );
}
