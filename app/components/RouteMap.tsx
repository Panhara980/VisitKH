"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { Circle, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { kindSvg } from "./ui";

export type MapStop = { n: number | string; name: string; lat: number; lng: number; color: string; kind?: string; idx?: number };
export type MapZone = { lat: number; lng: number; label: string };

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { paddingTopLeft: [30, 150], paddingBottomRight: [30, 40] });
  }, [map, points]);
  return null;
}

export default function RouteMap({ stops, zones, onPick }: { stops: MapStop[]; zones: MapZone[]; onPick?: (idx: number) => void }) {
  const points = stops.map((s) => [s.lat, s.lng] as [number, number]);
  const key = points.map((p) => p.join(",")).join("|");
  return (
    <MapContainer center={[10.61, 104.18]} zoom={11} zoomControl={false} attributionControl style={{ width: "100%", height: "100%" }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      {zones.map((z) => (
        <Circle key={z.label + z.lat} center={[z.lat, z.lng]} radius={3500} pathOptions={{ color: "#C2410C", weight: 1, fillColor: "#FFB07A", fillOpacity: 0.25 }}>
          <Tooltip direction="top" permanent>{z.label}</Tooltip>
        </Circle>
      ))}
      <Polyline positions={points} pathOptions={{ color: "#0F1E33", weight: 8, opacity: 0.15 }} />
      <Polyline positions={points} pathOptions={{ color: "#FF7A50", weight: 4, dashArray: "8 8" }} />
      {stops.map((s, i) => (
        <Marker
          key={`${s.n}-${s.lat}-${i}`}
          position={[s.lat, s.lng]}
          icon={L.divIcon({
            className: "",
            html: `<div class="kpin" style="background:${s.color}">${kindSvg(s.kind ?? "city", "#fff", 16)}<span class="n">${s.n}</span></div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
          })}
          title={`${s.n}. ${s.name}`}
          eventHandlers={onPick && s.idx != null ? { click: () => onPick(s.idx!) } : undefined}
        />
      ))}
      <FitBounds key={key} points={points} />
    </MapContainer>
  );
}
