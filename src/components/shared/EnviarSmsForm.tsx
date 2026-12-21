"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiPostJson } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { LIDER_PLACEHOLDERS } from "@/lib/emailPlaceholders";
import {
  SMS_MAX_CHARS,
  caracteresNoPermitidos,
  largoSms,
  normalizarCelularCO,
  quitarTildes,
  type ResultadoEnvioSms,
} from "@/lib/sms";

export interface DestinatarioSms {
  id: number;
  nombre: string;
  apellidos: string;
  celular: string | null;
}

interface Props {
  titulo: string;
  /** Página a la que se vuelve (ej. "/lideres"). */
  volverHref: string;
  volverLabel: string;
  /** Clave de sessionStorage donde la lista dejó los seleccionados. */
  sessionKey: string;
  /** Endpoint POST que hace el envío. */
  endpoint: string;
  /** Nombre del campo de ids que espera el endpoint (ej. "liderIds"). */
  idsField: string;
  /** Texto para los destinatarios en plural (ej. "líder(es)"). */
  etiqueta: string;
}

export default function EnviarSmsForm({ titulo, volverHref, volverLabel, sessionKey, endpoint, idsField, etiqueta }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [destinatarios, setDestinatarios] = useState<DestinatarioSms[] | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [sending, setSending] = useState(false);
  const [placeholdersOpen, setPlaceholdersOpen] = useState(false);
  const [resultado, setResultado] = useState<ResultadoEnvioSms | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem(sessionKey);
    try {
      setDestinatarios(raw ? JSON.parse(raw) : []);
    } catch {
      setDestinatarios([]);
    }
  }, [sessionKey]);

  if (destinatarios === null) return null;

  const conCelular = destinatarios.filter((d) => normalizarCelularCO(d.celular));
  const sinCelular = destinatarios.filter((d) => !normalizarCelularCO(d.celular));
  const largo = largoSms(mensaje);
  const invalidos = caracteresNoPermitidos(mensaje);
  const usaPlaceholders = /\$\w+/.test(mensaje);

  function handleChange(valor: string) {
    const limpio = quitarTildes(valor);
    if (largoSms(limpio) > SMS_MAX_CHARS) {
      toast.show(`El SMS admite máximo ${SMS_MAX_CHARS} caracteres`, "error");
      return;
    }
    setMensaje(limpio);
  }

  async function handleSend() {
    if (!mensaje.trim()) {
      toast.show("Escriba el mensaje", "error");
      return;
    }
    setSending(true);
    try {
      const res = await apiPostJson<ResultadoEnvioSms>(endpoint, {
        [idsField]: conCelular.map((d) => d.id),
        mensaje,
      });
      setResultado(res);
      sessionStorage.removeItem(sessionKey);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Error al enviar los SMS", "error");
    } finally {
      setSending(false);
    }
  }

  if (resultado) {
    return (
      <div className="max-w-3xl space-y-5">
        <h1 className="text-2xl font-bold text-slate-900">{titulo}</h1>
        {resultado.simulacion && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            Modo simulación (LABSMOBILE_TEST=1): no se entregó ningún SMS ni se cobró saldo.
          </div>
        )}
        <div className="card space-y-3 p-5 text-sm">
          <p className="font-medium text-slate-900">
            {resultado.enviados} SMS {resultado.simulacion ? "simulado(s)" : "enviado(s)"}
          </p>
          {resultado.omitidos.length > 0 && (
            <div>
              <p className="mb-1 text-amber-700">Omitidos ({resultado.omitidos.length}):</p>
              <ul className="list-disc pl-5 text-slate-600">
                {resultado.omitidos.map((o) => (
                  <li key={o.id}>
                    {o.nombre}: {o.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resultado.fallidos.length > 0 && (
            <div>
              <p className="mb-1 text-red-700">Fallidos ({resultado.fallidos.length}):</p>
              <ul className="list-disc pl-5 text-slate-600">
                {resultado.fallidos.map((f) => (
                  <li key={f.id}>
                    {f.nombre}: {f.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button className="btn-primary" onClick={() => router.push(volverHref)}>
              Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Link href={volverHref} className="text-sm text-brand-600 hover:underline">
        ← {volverLabel}
      </Link>

      <h1 className="text-2xl font-bold text-slate-900">{titulo}</h1>

      <div className="card space-y-3 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Destinatarios ({conCelular.length} con celular válido)
        </p>
        {sinCelular.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <p className="mb-2 text-sm text-amber-600">Sin celular válido (no se les enviará):</p>
            <div className="flex flex-wrap gap-2">
              {sinCelular.map((d) => (
                <span key={d.id} className="badge bg-amber-50 text-amber-700">
                  {d.nombre} {d.apellidos}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="card overflow-hidden p-0">
        <button
          className="flex w-full items-center gap-2 px-5 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
          onClick={() => setPlaceholdersOpen((v) => !v)}
        >
          <span>{placeholdersOpen ? "▼" : "▶"}</span> Placeholders disponibles
        </button>
        {placeholdersOpen && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-5 py-2 font-medium">Placeholder</th>
                <th className="px-5 py-2 font-medium">Reemplaza con</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {LIDER_PLACEHOLDERS.map(([ph, desc]) => (
                <tr key={ph}>
                  <td className="px-5 py-2">
                    <code className="text-brand-700">{ph}</code>
                  </td>
                  <td className="px-5 py-2 text-slate-600">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {conCelular.length === 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Ninguno de los seleccionados tiene un celular válido.
        </div>
      ) : (
        <div className="card space-y-4 p-5">
          <div>
            <label className="field-label">Mensaje</label>
            <textarea
              value={mensaje}
              onChange={(e) => handleChange(e.target.value)}
              className="field-input min-h-[120px]"
              placeholder="Escriba el SMS. Puede usar placeholders como $nombre, $o, etc."
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>Las tildes se quitan automáticamente (la ñ se conserva).</span>
              <span className={largo >= SMS_MAX_CHARS ? "font-semibold text-amber-600" : ""}>
                {largo} / {SMS_MAX_CHARS}
              </span>
            </div>
          </div>

          {invalidos.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              Estos caracteres no se pueden enviar por SMS, quítelos: <strong>{invalidos.join(" ")}</strong>
            </div>
          )}
          {usaPlaceholders && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Los placeholders se reemplazan por los datos de cada persona y el mensaje puede crecer. A quien le
              quede de más de {SMS_MAX_CHARS} caracteres no se le envía (aparecerá como omitido). Deje margen.
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button className="btn-secondary" onClick={() => router.push(volverHref)} disabled={sending}>
              Cancelar
            </button>
            <button className="btn-primary" onClick={handleSend} disabled={sending || invalidos.length > 0}>
              {sending ? "Enviando..." : `Enviar SMS a ${conCelular.length} ${etiqueta}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
