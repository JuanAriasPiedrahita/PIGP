"use client";

// Mapa para ubicar a un líder: un pin que se arrastra (o se pone tocando el
// mapa) y un botón para usar el GPS del navegador. Cargar con
// next/dynamic({ ssr: false }).
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { PEREIRA_CENTRO } from "@/lib/coordenadas";
import { OsmTiles, pinIcon, type LatLng } from "./mapaComun";

interface Props {
  posicion: LatLng | null;
  onChange: (pos: LatLng | null) => void;
}

function ClickParaUbicar({ onPick }: { onPick: (pos: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

// Mueve la vista solo cuando cambia `destino` (GPS), no al arrastrar el pin.
function IrA({ destino }: { destino: { pos: LatLng } | null }) {
  const map = useMap();
  useEffect(() => {
    if (destino) map.setView(destino.pos, Math.max(map.getZoom(), 17));
  }, [destino, map]);
  return null;
}

export default function MapaPin({ posicion, onChange }: Props) {
  const icon = useMemo(() => pinIcon(), []);
  const [destino, setDestino] = useState<{ pos: LatLng } | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [errorGps, setErrorGps] = useState("");

  function usarMiUbicacion() {
    if (!navigator.geolocation) {
      setErrorGps("Este navegador no permite obtener la ubicación.");
      return;
    }
    setBuscando(true);
    setErrorGps("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos: LatLng = [p.coords.latitude, p.coords.longitude];
        onChange(pos);
        setDestino({ pos });
        setBuscando(false);
      },
      (err) => {
        setErrorGps(
          err.code === err.PERMISSION_DENIED
            ? "Permiso de ubicación denegado. Actívelo en el navegador o ubique el pin a mano."
            : "No se pudo obtener la ubicación. Intente de nuevo o ubique el pin a mano."
        );
        setBuscando(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary" onClick={usarMiUbicacion} disabled={buscando}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
          </svg>
          {buscando ? "Buscando..." : "Usar mi ubicación"}
        </button>
        {posicion && (
          <button type="button" className="btn-ghost" onClick={() => onChange(null)}>
            Quitar ubicación
          </button>
        )}
        <span className="text-xs text-slate-500">
          {posicion
            ? `${posicion[0].toFixed(6)}, ${posicion[1].toFixed(6)}`
            : "Toque el mapa para poner el pin."}
        </span>
      </div>
      {errorGps && <p className="text-sm text-red-600">{errorGps}</p>}

      <MapContainer
        center={posicion ?? PEREIRA_CENTRO}
        zoom={posicion ? 17 : 13}
        className="h-[55vh] min-h-[300px] w-full rounded-lg border border-slate-200"
      >
        <OsmTiles />
        <ClickParaUbicar onPick={onChange} />
        <IrA destino={destino} />
        {posicion && (
          <Marker
            position={posicion}
            icon={icon}
            draggable
            eventHandlers={{
              dragend(e) {
                const { lat, lng } = e.target.getLatLng();
                onChange([lat, lng]);
              },
            }}
          />
        )}
      </MapContainer>
      <p className="text-xs text-slate-500">Arrastre el pin para ajustar la posición exacta.</p>
    </div>
  );
}
