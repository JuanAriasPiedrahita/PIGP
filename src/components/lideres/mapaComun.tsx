"use client";

// Piezas comunes de los mapas de líderes. Solo se importa desde componentes
// cargados con next/dynamic({ ssr: false }), porque Leaflet usa `window`.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { TileLayer } from "react-leaflet";

export type LatLng = [number, number];

// Pin dibujado en SVG (evita el problema de los íconos por defecto de
// Leaflet, que no cargan bien con el empaquetador de Next).
export function pinIcon(color = "#2563eb") {
  return L.divIcon({
    className: "",
    html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 40" width="28" height="40">
      <path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 40 14 40s14-15.7 14-26.1C28 6.2 21.7 0 14 0z" fill="${color}" stroke="#fff" stroke-width="2"/>
      <circle cx="14" cy="14" r="5" fill="#fff"/>
    </svg>`,
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -36],
  });
}

export function OsmTiles() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
    />
  );
}

export function toLatLng(lat: unknown, lng: unknown): LatLng | null {
  if (lat == null || lng == null || lat === "" || lng === "") return null;
  const a = Number(lat), b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : null;
}
