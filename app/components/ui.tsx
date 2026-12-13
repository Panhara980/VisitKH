"use client";

import Link from "next/link";
import type { StopTag } from "@/lib/planner";
import { useT, riel, type Key } from "@/lib/i18n";

export function Logo({ size = 32, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <span className="row" style={{ gap: 8 }}>
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32">
        <defs>
          <linearGradient id="vkh-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFA270" />
            <stop offset="1" stopColor="#FF6A45" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="10" fill="url(#vkh-logo)" />
        <path d="M16 7c4 0 7 3 7 7 0 5-7 11-7 11s-7-6-7-11c0-4 3-7 7-7z" fill="#fff" />
        <path d="M12.8 14.2l2.3 2.3 4.2-4.4" fill="none" stroke="#FF6A45" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: size * 0.7, letterSpacing: -0.6, color: dark ? "#fff" : "var(--ink)" }}>
        visit<span style={{ color: dark ? "#FF9A75" : "var(--sunrise)" }}>KH</span>
      </span>
    </span>
  );
}

const paths = {
  pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  cal: <><rect x="4" y="5" width="16" height="16" rx="4" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  shield: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  back: <path d="M15 6l-6 6 6 6" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12l4 4 10-10" />,
  x: <path d="M7 7l10 10M17 7L7 17" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  rain: <><path d="M7 16a5 5 0 1 1 1-9.9A6 6 0 0 1 19 9a4 4 0 0 1-1 7.9" /><path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2" /></>,
  share: <><path d="M12 15V3M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>,
  route: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  gem: <><path d="M6 3h12l3 6-9 12L3 9z" /><path d="M3 9h18M9 3l3 6 3-6M12 9v12" /></>,
  ticket: <><path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z" /><path d="M14 4v12" strokeDasharray="2 2" /></>,
  star: <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  flag: <><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>,
};

export function Icon({ name, size = 18, color = "currentColor", stroke = 2 }: { name: keyof typeof paths; size?: number; color?: string; stroke?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {paths[name]}
    </svg>
  );
}

export function BottomNav({ active }: { active: "plan" | "trip" | "gems" | "check" | "pass" | "province" }) {
  const { t } = useT();
  const items = [
    { key: "plan", href: "/", label: t("navPlan"), icon: "pin" },
    { key: "trip", href: "/trip", label: t("navTrip"), icon: "cal" },
    { key: "gems", href: "/community", label: t("navGems"), icon: "gem" },
    { key: "check", href: "/check", label: t("navCheck"), icon: "shield" },
    { key: "pass", href: "/pass", label: t("navPass"), icon: "ticket" },
  ] as const;
  return (
    <nav className="nav" aria-label="Main">
      {items.map((i) => (
        <Link key={i.key} href={i.href} className={active === i.key ? "active" : ""} aria-current={active === i.key ? "page" : undefined}>
          <Icon name={i.icon} size={22} color={active === i.key ? "var(--sunrise)" : "var(--muted)"} stroke={active === i.key ? 2.2 : 2} />
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

const TAGS: Record<StopTag, string> = {
  verified: "b-verified",
  pick: "b-pick",
  pickPublic: "b-pick",
  public: "b-public",
  event: "b-event",
  moved: "b-moved",
  own: "b-own",
  community: "b-community",
};

export function StopBadge({ tag, licence }: { tag: StopTag; licence?: string }) {
  const { t } = useT();
  const cls = TAGS[tag];
  const label = t(`tag_${tag}` as Key);
  const showNo = licence && licence.startsWith("MOT-") && (tag === "verified" || tag === "pick" || tag === "moved");
  return (
    <span className={`badge ${cls}`}>
      {(tag === "verified" || tag === "pick") && <Icon name="check" size={11} stroke={3} />}
      {label}
      {showNo ? ` · ${licence!.split("-").slice(2, 3)[0]}-${licence!.split("-")[4]}` : ""}
    </span>
  );
}

export function Orbs({ a = "#FFB59A", b = "#8FE3D6" }: { a?: string; b?: string }) {
  return (
    <>
      <div aria-hidden="true" className="orb" style={{ width: 320, height: 320, background: a, opacity: 0.5, top: -100, right: -110 }} />
      <div aria-hidden="true" className="orb" style={{ width: 300, height: 300, background: b, opacity: 0.45, top: 380, left: -140 }} />
    </>
  );
}

export function money(n: number) {
  return n === 0 ? "Free" : `$${Math.round(n)}`;
}

/** A dollar price with its riel equivalent underneath (or beside it with stack={false}). */
export function Usd({ v, unit, stack = true, free = true, dark = false }: { v: number; unit?: React.ReactNode; stack?: boolean; free?: boolean; dark?: boolean }) {
  const { t } = useT();
  if (v === 0 && free) return <>{t("free")}</>;
  return (
    <span style={{ display: "inline-flex", flexDirection: stack ? "column" : "row", alignItems: stack ? "flex-end" : "baseline", gap: stack ? 0 : 6, lineHeight: 1.15, whiteSpace: "nowrap" }}>
      <span>${Math.round(v).toLocaleString("en-US")}{unit}</span>
      <span className="khr" style={dark ? { color: "#C4CEDD" } : undefined}>{riel(v)}</span>
    </span>
  );
}

export function Sticker({ children, style, color = "#fff", rotate = -4 }: { children: React.ReactNode; style?: React.CSSProperties; color?: string; rotate?: number }) {
  return <span className="sticker" aria-hidden="true" style={{ background: color, transform: `rotate(${rotate}deg)`, ...style }}>{children}</span>;
}


// ---- place-type icons (map pins + lists)
export const KIND_PATHS: Record<string, string> = {
  stay: '<path d="M3 18v-6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6M3 14h18M6 9V6h5v3"/>',
  food: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4"/>',
  nature: '<path d="M3 20l6-11 4 6 3-4 5 9z"/>',
  culture: '<path d="M12 2l3 5H9zM6 10h12M7 10v9M17 10v9M12 10v9M4 21h16"/>',
  tour: '<path d="M3 16c3 2 6 2 9 0s6-2 9 0"/><path d="M6 14l2-6h8l2 6"/><path d="M12 8V4"/>',
  transport: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/>',
  event: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  chill: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  own: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  city: '<path d="M4 21V9l5-3v15M9 21V4l7 3v14M16 21v-9l4 2v7"/>',
};

export function kindSvg(kind: string, color = "#fff", size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${KIND_PATHS[kind] ?? KIND_PATHS.nature}</svg>`;
}

export function KindBadge({ kind, n, color, onClick, label }: { kind: string; n: number | string; color: string; onClick?: () => void; label?: string }) {
  const inner = (
    <>
      <span dangerouslySetInnerHTML={{ __html: kindSvg(kind, "#fff", 15) }} style={{ display: "flex" }} />
      <span style={{ position: "absolute", right: -4, bottom: -4, minWidth: 16, height: 16, padding: "0 3px", borderRadius: 8, background: "#fff", color: "var(--ink)", font: "700 10px var(--body)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>{n}</span>
    </>
  );
  const style: React.CSSProperties = { position: "relative", width: 30, height: 30, flexShrink: 0, borderRadius: 10, background: color, display: "flex", alignItems: "center", justifyContent: "center", border: 0, padding: 0, cursor: onClick ? "pointer" : "default" };
  return onClick ? <button type="button" onClick={onClick} aria-label={label} style={style}>{inner}</button> : <span style={style}>{inner}</span>;
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span aria-label={`${value} out of 5`} style={{ display: "inline-flex", gap: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(value) ? "#FFB020" : "#E5DED3"}><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
      ))}
    </span>
  );
}
