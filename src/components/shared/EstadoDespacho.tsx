"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { Despacho, EstadoDespacho as Estado, ModuloDespacho } from "@/lib/despachos";

interface Props {
  modulo: ModuloDespacho;
  /** Nombre de la lista para los textos (ej. "líderes"). */
  lista: string;
  volverHref: string;
  volverLabel: string;
}

const REFRESCO_MS = 3000;

const ESTADOS: Record<Estado, { texto: string; clase: string }> = {
  en_curso: { texto: "En curso", clase: "bg-blue-50 text-blue-700" },
  terminado: { texto: "Terminado", clase: "bg-emerald-50 text-emerald-700" },
  error: { texto: "Error", clase: "bg-red-50 text-red-700" },
  interrumpido: { texto: "Interrumpido", clase: "bg-amber-50 text-amber-700" },
};

function fecha(ms: number): string {
  return new Date(ms).toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

export default function EstadoDespacho({ modulo, lista, volverHref, volverLabel }: Props) {
  // undefined = cargando; null = nunca se ha hecho un despacho a esta lista.
  const [despacho, setDespacho] = useState<Despacho | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function cargar() {
      try {
        const d = await apiGet<Despacho | null>(`/api/despachos/ultimo?modulo=${modulo}`);
        if (!activo) return;
        setDespacho(d);
        setError(null);
        if (d?.estado === "en_curso") timer = setTimeout(cargar, REFRESCO_MS);
      } catch (err) {
        if (!activo) return;
        setError(err instanceof Error ? err.message : "Error al consultar el despacho");
        timer = setTimeout(cargar, REFRESCO_MS);
      }
    }

    cargar();
    return () => {
      activo = false;
      if (timer) clearTimeout(timer);
    };
  }, [modulo]);

  const canal = despacho?.canal === "sms" ? "SMS" : "Correo";
  const procesados = despacho ? despacho.enviados + despacho.omitidos.length + despacho.fallidos.length : 0;
  const porcentaje = despacho && despacho.total > 0 ? Math.round((procesados / despacho.total) * 100) : 0;

  return (
    <div className="max-w-3xl space-y-5">
      <Link href={volverHref} className="text-sm text-brand-600 hover:underline">
        ← {volverLabel}
      </Link>

      <h1 className="text-2xl font-bold text-slate-900">Estado último despacho a {lista}</h1>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {despacho === undefined && !error && <p className="text-sm text-slate-500">Cargando...</p>}

      {despacho === null && (
        <div className="card p-5 text-sm text-slate-600">Aún no se ha hecho ningún despacho a {lista}.</div>
      )}

      {despacho && (
        <>
          {despacho.simulacion && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Modo simulación (LABSMOBILE_TEST=1): no se entregó ningún SMS ni se cobró saldo.
            </div>
          )}
          {despacho.estado === "interrumpido" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              El despacho dejó de avanzar (probablemente se reinició el servidor). A quienes no aparecen como
              enviados, omitidos o fallidos no se les envió nada.
            </div>
          )}

          <div className="card space-y-4 p-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-slate-900">
                {canal} · {despacho.total} destinatario(s)
              </p>
              <span className={`badge ${ESTADOS[despacho.estado].clase}`}>{ESTADOS[despacho.estado].texto}</span>
            </div>

            <dl className="grid grid-cols-1 gap-2 text-slate-600 sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Enviado por</dt>
                <dd>{despacho.usuario || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Inicio</dt>
                <dd>{fecha(despacho.inicio)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Fin</dt>
                <dd>{despacho.fin ? fecha(despacho.fin) : "—"}</dd>
              </div>
            </dl>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>
                  {procesados} de {despacho.total} procesados
                </span>
                <span>{porcentaje}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-brand-600 transition-all" style={{ width: `${porcentaje}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-2xl font-bold text-emerald-700">{despacho.enviados}</p>
                <p className="text-xs text-emerald-700">{despacho.simulacion ? "Simulados" : "Enviados"}</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-2xl font-bold text-amber-700">{despacho.omitidos.length}</p>
                <p className="text-xs text-amber-700">Omitidos</p>
              </div>
              <div className="rounded-lg bg-red-50 p-3">
                <p className="text-2xl font-bold text-red-700">{despacho.fallidos.length}</p>
                <p className="text-xs text-red-700">Fallidos</p>
              </div>
            </div>

            {despacho.error && <p className="text-red-700">Error: {despacho.error}</p>}

            {despacho.omitidos.length > 0 && (
              <div>
                <p className="mb-1 text-amber-700">Omitidos ({despacho.omitidos.length}):</p>
                <ul className="list-disc pl-5 text-slate-600">
                  {despacho.omitidos.map((o) => (
                    <li key={o.id}>
                      {o.nombre}: {o.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {despacho.fallidos.length > 0 && (
              <div>
                <p className="mb-1 text-red-700">Fallidos ({despacho.fallidos.length}):</p>
                <ul className="list-disc pl-5 text-slate-600">
                  {despacho.fallidos.map((f) => (
                    <li key={f.id}>
                      {f.nombre}: {f.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {despacho.canal === "sms" && !despacho.simulacion && (
              <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                &quot;Enviado&quot; significa que LabsMobile aceptó el SMS. La entrega real (p. ej. números en el
                RNE) se ve en el historial de LabsMobile.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
