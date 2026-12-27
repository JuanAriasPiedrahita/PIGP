"use client";

// Link "Ubicación líder" del formulario + modal con el mapa para poner el pin.
// - Líder existente: "Guardar" graba de una vez (PUT /api/lideres/[id]/ubicacion).
// - Líder nuevo: "Guardar" deja las coordenadas en el formulario; se graban
//   con el Guardar del formulario.
import { useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { apiPutJson } from "@/lib/api";
import type { LatLng } from "./mapaComun";

const MapaPin = dynamic(() => import("./MapaPin"), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-slate-400">Cargando mapa...</p>,
});

interface Props {
  liderId?: number;
  valor: LatLng | null;
  onChange: (pos: LatLng | null) => void;
  // Dónde grabar al dar "Guardar". Por defecto, la ruta de administración del
  // líder `liderId`; en /captura se usa la del propio líder en sesión.
  urlGuardar?: string;
}

export function UbicacionLider({ liderId, valor, onChange, urlGuardar }: Props) {
  const url = urlGuardar ?? (liderId ? `/api/lideres/${liderId}/ubicacion` : null);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [borrador, setBorrador] = useState<LatLng | null>(valor);
  const [saving, setSaving] = useState(false);

  function abrir() {
    setBorrador(valor);
    setOpen(true);
  }

  async function guardar() {
    if (url) {
      setSaving(true);
      try {
        await apiPutJson(url, {
          latitud: borrador ? borrador[0] : null,
          longitud: borrador ? borrador[1] : null,
        });
        toast.show(borrador ? "Ubicación guardada" : "Ubicación quitada", "success");
      } catch (err) {
        toast.show(err instanceof Error ? err.message : "Error al guardar la ubicación", "error");
        return;
      } finally {
        setSaving(false);
      }
    }
    onChange(borrador);
    setOpen(false);
  }

  return (
    <>
      <div className="flex items-center gap-2 text-sm">
        <button type="button" onClick={abrir} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="2.5" />
          </svg>
          Ubicación líder
        </button>
        <span className={valor ? "text-emerald-600" : "text-slate-400"}>
          {valor ? "· Ubicado" : "· Sin ubicación"}
        </span>
      </div>

      {open &&
        createPortal(
          <Modal open onClose={() => setOpen(false)} title="Ubicación líder" widthClass="max-w-3xl">
            <MapaPin posicion={borrador} onChange={setBorrador} />
            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={guardar} disabled={saving}>
                {saving ? "Guardando..." : "Guardar"}
              </button>
            </div>
            {!url && (
              <p className="mt-2 text-right text-xs text-slate-500">
                La ubicación se guardará al guardar el líder.
              </p>
            )}
          </Modal>,
          document.body
        )}
    </>
  );
}
