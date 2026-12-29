"use client";

// Mapa con un pin por líder ubicado (los de la lista actual, con sus
// filtros). Cargar con next/dynamic({ ssr: false }).
import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import { PEREIRA_CENTRO } from "@/lib/coordenadas";
import type { Lider } from "@/lib/types";
import { OsmTiles, pinIcon, toLatLng, type LatLng } from "./mapaComun";

interface Props {
  lideres: Lider[];
  onEdit: (id: number) => void;
}

// Al abrir, encuadra todos los pines (una sola vez: si luego se ubica un
// líder con el mapa abierto, la vista no salta).
function Encuadrar({ puntos }: { puntos: LatLng[] }) {
  const map = useMap();
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current || puntos.length === 0) return;
    hecho.current = true;
    map.fitBounds(L.latLngBounds(puntos), { padding: [30, 30], maxZoom: 16 });
  }, [map, puntos]);
  return null;
}

export default function MapaLideres({ lideres, onEdit }: Props) {
  const icon = useMemo(() => pinIcon(), []);
  const ubicados = useMemo(
    () =>
      lideres
        .map((l) => ({ lider: l, pos: toLatLng(l.latitud, l.longitud) }))
        .filter((x): x is { lider: Lider; pos: LatLng } => x.pos !== null),
    [lideres]
  );
  const puntos = useMemo(() => ubicados.map((u) => u.pos), [ubicados]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        <strong>{ubicados.length}</strong> de <strong>{lideres.length}</strong> líderes de la lista tienen ubicación.
        {ubicados.length < lideres.length && " Los demás no aparecen en el mapa."}
      </p>
      <MapContainer center={PEREIRA_CENTRO} zoom={13} className="h-[65vh] min-h-[320px] w-full rounded-lg border border-slate-200">
        <OsmTiles />
        <Encuadrar puntos={puntos} />
        {ubicados.map(({ lider: l, pos }) => (
          <Marker key={l.id} position={pos} icon={icon}>
            <Popup>
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-slate-900">{l.nombre} {l.apellidos}</p>
                <p className="text-slate-600">{l.celular}</p>
                <p className="text-slate-500">{[l.comuna_descripcion, l.barrio_nombre].filter(Boolean).join(" · ")}</p>
                {l.direccion && <p className="text-slate-500">{l.direccion}</p>}
                <button type="button" className="mt-1 text-brand-600 hover:underline" onClick={() => onEdit(l.id)}>
                  Editar
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
