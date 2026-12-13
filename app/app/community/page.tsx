"use client";

import { useEffect, useState } from "react";
import { BottomNav, Icon, KindBadge, Logo, Orbs, Stars, Sticker } from "@/components/ui";
import { visitkh } from "@/lib/camdx";
import { LangToggle, usdKhr, useT, type Key } from "@/lib/i18n";
import type { CommunityPlace } from "@/lib/types";

const AREAS: Record<string, { lat: number; lng: number }> = {
  "Kampot City": { lat: 10.6110, lng: 104.1815 },
  Bokor: { lat: 10.6270, lng: 104.0280 },
  "Teuk Chhou": { lat: 10.6700, lng: 104.1300 },
  "Kampong Trach": { lat: 10.5600, lng: 104.4700 },
};
const KINDS = ["food", "nature", "chill", "culture", "tour", "stay"] as const;
const GRAD: Record<string, [string, string]> = {
  food: ["#FFB07A", "#E9837A"], nature: ["#8FE3D6", "#12A594"], chill: ["#C9D3FF", "#7C8BA6"],
  culture: ["#E3B98A", "#9A6B3F"], tour: ["#9BB8FF", "#3D6E8A"], stay: ["#F4C7D9", "#B5648A"],
};

type Progress = { visited: string[]; reviewed: number; added: number };
const loadProgress = (): Progress => {
  try { return { visited: [], reviewed: 0, added: 0, ...JSON.parse(localStorage.getItem("vkh-progress") ?? "{}") }; } catch { return { visited: [], reviewed: 0, added: 0 }; }
};
const saveProgress = (p: Progress) => { try { localStorage.setItem("vkh-progress", JSON.stringify(p)); } catch {} };

/** Shrink a photo in the browser so uploads stay small. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function Milestone({ label, n, of }: { label: string; n: number; of: number }) {
  const done = n >= of;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ width: 30, height: 30, borderRadius: 10, background: done ? "#FFB020" : "var(--grey-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name={done ? "star" : "flag"} size={15} color={done ? "#fff" : "var(--ink-2)"} />
      </span>
      <div style={{ flex: 1 }}>
        <div className="between" style={{ fontSize: 12 }}><span>{label}</span><b>{Math.min(n, of)}/{of}</b></div>
        <div style={{ height: 6, borderRadius: 6, background: "#EDE6DC", marginTop: 4 }}><div style={{ height: 6, borderRadius: 6, width: `${Math.min(100, (n / of) * 100)}%`, background: done ? "#FFB020" : "var(--sunrise)" }} /></div>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const { t } = useT();
  const [places, setPlaces] = useState<CommunityPlace[] | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<Progress>({ visited: [], reviewed: 0, added: 0 });
  const [reviewing, setReviewing] = useState<CommunityPlace | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState("");

  const load = () => visitkh<CommunityPlace[]>("community").then(setPlaces).catch(() => setError("Can't reach VisitKH. Is the gateway running?"));
  useEffect(() => { load(); setProgress(loadProgress()); }, []);
  const bump = (p: Partial<Progress>) => { const next = { ...progress, ...p }; setProgress(next); saveProgress(next); };
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 3000); };

  return (
    <main className="phone">
      <Orbs a="#D9C8FF" b="#FFB59A" />
      <div className="between" style={{ height: 40 }}><Logo /><LangToggle /></div>
      <div style={{ position: "relative" }}>
        <h1 className="h1">{t("comTitle")}</h1>
        <p className="sub">{t("comSub")}</p>
        <Sticker color="#E9DDFF" rotate={8} style={{ right: 0, top: -6, position: "absolute" }}>{t("hiddenGem")}!</Sticker>
      </div>

      <section className="glass" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <b style={{ fontSize: 14 }}>{t("milestones")}</b>
        <Milestone label={t("mGem")} n={progress.visited.length} of={3} />
        <Milestone label={t("mReviewer")} n={progress.reviewed} of={3} />
        <Milestone label={t("mAdder")} n={progress.added} of={1} />
      </section>

      <button className="btn-primary" onClick={() => setAdding(true)}>
        {t("addPlace")}
        <span className="arrow"><span style={{ fontSize: 22, color: "var(--ink)", lineHeight: 1 }}>+</span></span>
      </button>

      {error && <div className="error">{error}</div>}
      {!places && !error && <div className="card row" style={{ padding: 14 }}><span className="spinner" /></div>}

      {places?.map((p) => {
        const g = GRAD[p.kind] ?? GRAD.nature;
        const visited = progress.visited.includes(p.id);
        return (
          <article key={p.id} className="card" style={{ overflow: "hidden" }}>
            <div style={{ position: "relative", height: 140, background: `linear-gradient(160deg, ${g[0]}, ${g[1]})` }}>
              {p.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photo} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              )}
              {!p.photo && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.5 }}><KindBadge kind={p.kind} n="" color="rgba(255,255,255,0.35)" /></div>}
              {p.gem && <Sticker color="#E9DDFF" rotate={-6} style={{ top: 10, left: 10, fontSize: 11 }}>{t("hiddenGem")}</Sticker>}
              <span className="badge" style={{ position: "absolute", right: 10, top: 10, background: "rgba(255,255,255,0.92)", color: "#5B21B6" }}>{t("tag_community")}</span>
            </div>
            <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="between" style={{ alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{p.lat == null ? t("locationTbc") : p.area} · {t(p.kind as Key)}</div>
                </div>
                <span style={{ fontFamily: "var(--display)", fontWeight: 800 }}>{p.price_usd ? usdKhr(p.price_usd) : t("free")}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)", lineHeight: 1.45 }}>{p.description}</p>
              <div className="row" style={{ gap: 8, fontSize: 12, flexWrap: "wrap" }}>
                {p.rating != null && <><Stars value={p.rating} /> <b>{p.rating}</b></>}
                <span style={{ color: "var(--muted)" }}>{t("reviewsN", { n: p.review_count })}</span>
                <span className="badge b-verified">{t("realVotes", { n: p.real_votes })}</span>
                {p.not_real_votes > 0 && <span className="badge b-suspended">{t("notRealVotes", { n: p.not_real_votes })}</span>}
              </div>
              <div style={{ fontSize: 11, color: p.added_by === "business" ? "var(--red-text)" : "var(--muted)" }}>{p.added_by === "business" ? t("byBusiness") : t("byTraveller")}</div>
              {p.reviews.slice(-2).reverse().map((r, i) => (
                <div key={i} style={{ fontSize: 12, padding: "6px 10px", borderRadius: 10, background: "var(--sand)", display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <Stars value={r.stars} size={11} /><span style={{ flex: 1 }}>{r.text}</span>
                </div>
              ))}
              <div className="row" style={{ marginTop: 4 }}>
                <button className="btn-ghost" style={{ flex: 1, height: 40, borderColor: visited ? "var(--sunrise)" : undefined, background: visited ? "var(--sunrise-soft)" : "#fff" }}
                  onClick={() => bump({ visited: visited ? progress.visited.filter((x) => x !== p.id) : [...progress.visited, p.id] })}>
                  {visited ? "✓ " : ""}{t("iWasHere")}
                </button>
                <button className="btn-coral" style={{ flex: 1, height: 40 }} onClick={() => setReviewing(p)}>{t("writeReview")}</button>
              </div>
            </div>
          </article>
        );
      })}

      {reviewing && <ReviewSheet place={reviewing} onClose={() => setReviewing(null)} onDone={() => { setReviewing(null); load(); bump({ reviewed: progress.reviewed + 1 }); flash(t("thanks")); }} />}
      {adding && <AddSheet onClose={() => setAdding(false)} onDone={() => { setAdding(false); load(); bump({ added: progress.added + 1 }); flash(t("thanks")); }} />}
      {toast && <div className="toast" role="status">{toast}</div>}
      <BottomNav active="gems" />
    </main>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Stars" className="row" style={{ gap: 6 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} stars`} onClick={() => onChange(i)} style={{ border: 0, background: "transparent", padding: 2, cursor: "pointer" }}>
          <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill={i <= value ? "#FFB020" : "#E5DED3"}><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
        </button>
      ))}
    </div>
  );
}

function PhotoInput({ value, onChange, label }: { value: string | null; onChange: (v: string | null) => void; label: string }) {
  return (
    <label className="row" style={{ gap: 10, cursor: "pointer", padding: 10, borderRadius: 14, border: "1.5px dashed #D5CDC1" }}>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 10 }} />
      ) : <Icon name="camera" size={22} color="var(--muted)" />}
      <span style={{ fontSize: 13 }}>{label}</span>
      <input type="file" accept="image/*" style={{ display: "none" }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await readPhoto(f)); }} />
    </label>
  );
}

function ReviewSheet({ place, onClose, onDone }: { place: CommunityPlace; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const [stars, setStars] = useState(5);
  const [real, setReal] = useState(true);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function post() {
    setBusy(true);
    try {
      await visitkh(`community/${place.id}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stars, real, text, photo }) });
      onDone();
    } finally { setBusy(false); }
  }
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t("writeReview")} onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <b style={{ fontSize: 17 }}>{t("writeReview")} · {place.name}</b>
        <StarPicker value={stars} onChange={setStars} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{t("wasReal")}</div>
          <div className="row">
            <button type="button" className={`tier ${real ? "on" : ""}`} onClick={() => setReal(true)}>{t("yes")}</button>
            <button type="button" className={`tier ${!real ? "on" : ""}`} onClick={() => setReal(false)}>{t("no")}</button>
          </div>
        </div>
        <label className="field" style={{ minHeight: 80 }}><span>{t("yourExperience")}</span><textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300} style={{ border: 0, outline: "none", resize: "none", font: "500 14px var(--body)", background: "transparent" }} /></label>
        <PhotoInput value={photo} onChange={setPhoto} label={t("addPhoto")} />
        <div className="row">
          <button className="btn-ghost" style={{ flex: 1 }} onClick={onClose}>{t("close")}</button>
          <button className="btn-coral" style={{ flex: 1.4 }} disabled={busy} onClick={post}>{t("post")}</button>
        </div>
      </div>
    </div>
  );
}

function AddSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const [f, setF] = useState({ name: "", kind: "food", area: "Kampot City", price_usd: "", description: "", added_by: "traveller" });
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit() {
    if (!f.name.trim()) { setErr(t("placeName")); return; }
    setBusy(true);
    try {
      await visitkh("community", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, ...AREAS[f.area], price_usd: Number(f.price_usd) || 0, gem: f.added_by === "traveller", vibes: [f.kind], photo }) });
      onDone();
    } catch { setErr("Could not save. Try a smaller photo."); } finally { setBusy(false); }
  }
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t("addPlace")} onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <b style={{ fontSize: 17 }}>{t("addPlace")}</b>
        <label className="field"><span>{t("placeName")}</span><input value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
          <label className="field"><span>{t("typeL")}</span><select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k} value={k}>{t(k as Key)}</option>)}</select></label>
          <label className="field"><span>{t("areaL")}</span><select value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</select></label>
        </div>
        <label className="field"><span>{t("priceL")}</span><input inputMode="decimal" value={f.price_usd} onChange={(e) => setF({ ...f, price_usd: e.target.value })} /></label>
        <label className="field" style={{ minHeight: 70 }}><span>{t("describe")}</span><textarea rows={2} maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} style={{ border: 0, outline: "none", resize: "none", font: "500 14px var(--body)", background: "transparent" }} /></label>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{t("iAm")}</div>
          <div className="row">
            <button type="button" className={`tier ${f.added_by === "traveller" ? "on" : ""}`} onClick={() => setF({ ...f, added_by: "traveller" })}>{t("travellerL")}</button>
            <button type="button" className={`tier ${f.added_by === "business" ? "on" : ""}`} onClick={() => setF({ ...f, added_by: "business" })}>{t("ownerL")}</button>
          </div>
          {f.added_by === "business" && <p style={{ fontSize: 12, color: "var(--lagoon-text)", margin: "8px 0 0" }}>{t("ownerNote")} <a href="/check">→</a></p>}
        </div>
        <PhotoInput value={photo} onChange={setPhoto} label={t("addPhoto")} />
        {err && <div className="error">{err}</div>}
        <div className="row">
          <button className="btn-ghost" style={{ flex: 1 }} onClick={onClose}>{t("close")}</button>
          <button className="btn-coral" style={{ flex: 1.4 }} disabled={busy} onClick={submit}>{t("submitPlace")}</button>
        </div>
      </div>
    </div>
  );
}
