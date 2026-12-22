import { reemplazarPlaceholders, type LiderPlaceholderData } from "@/lib/emailPlaceholders";
import type { AvanceDespacho } from "@/lib/despachos";

/** Un SMS estándar (alfabeto GSM 03.38) admite como máximo 160 caracteres. */
export const SMS_MAX_CHARS = 160;

/** Alfabeto básico GSM 03.38: cada carácter ocupa 1 posición. */
const GSM_BASICO =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
/** Extensión GSM: caracteres válidos que ocupan 2 posiciones. */
const GSM_EXTENDIDO = "^{}\\[~]|€\f";

const SIN_TILDE: Record<string, string> = {
  á: "a", é: "e", í: "i", ó: "o", ú: "u",
  Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U",
};

/** Quita las tildes de las vocales (la ñ se conserva: existe en GSM). */
export function quitarTildes(texto: string): string {
  return texto.replace(/[áéíóúÁÉÍÓÚ]/g, (c) => SIN_TILDE[c]);
}

/** Caracteres del texto que no caben en un SMS estándar (sin repetir). */
export function caracteresNoPermitidos(texto: string): string[] {
  const invalidos = new Set<string>();
  for (const c of texto) {
    if (!GSM_BASICO.includes(c) && !GSM_EXTENDIDO.includes(c)) invalidos.add(c);
  }
  return [...invalidos];
}

/** Largo del texto tal como lo cuenta el operador (extendidos valen 2). */
export function largoSms(texto: string): number {
  let largo = 0;
  for (const c of texto) largo += GSM_EXTENDIDO.includes(c) ? 2 : 1;
  return largo;
}

/**
 * Convierte un celular colombiano al formato que exige LabsMobile
 * (57 + 10 dígitos, sin "+"). Devuelve null si no parece un celular válido.
 */
export function normalizarCelularCO(celular: string | null): string | null {
  const digitos = (celular || "").replace(/\D/g, "");
  if (digitos.length === 10 && digitos.startsWith("3")) return `57${digitos}`;
  if (digitos.length === 12 && digitos.startsWith("573")) return digitos;
  return null;
}

/** Envía un SMS por la API JSON de LabsMobile. Lanza Error si falla. */
export async function sendSms(msisdn: string, mensaje: string): Promise<void> {
  const user = process.env.LABSMOBILE_USER;
  const token = process.env.LABSMOBILE_TOKEN;
  if (!user || !token) throw new Error("Faltan LABSMOBILE_USER / LABSMOBILE_TOKEN en la configuración");

  const body: Record<string, unknown> = { message: mensaje, recipient: [{ msisdn }] };
  if (process.env.LABSMOBILE_SENDER) body.tpoa = process.env.LABSMOBILE_SENDER;
  if (process.env.LABSMOBILE_TEST === "1") body.test = 1;

  const res = await fetch("https://api.labsmobile.com/json/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${user}:${token}`).toString("base64"),
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => null)) as { code?: string | number; message?: string } | null;
  if (!res.ok || !data || String(data.code) !== "0") {
    throw new Error(data?.message || `LabsMobile respondió HTTP ${res.status}`);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface PersonaSms extends LiderPlaceholderData {
  id: number;
}

export interface ResultadoEnvioSms {
  /** true si LABSMOBILE_TEST=1: LabsMobile no entregó ni cobró nada. */
  simulacion: boolean;
  enviados: number;
  omitidos: { id: number; nombre: string; motivo: string }[];
  fallidos: { id: number; nombre: string; error: string }[];
}

/** true si LABSMOBILE_TEST=1: LabsMobile no entrega ni cobra nada. */
export function smsEnSimulacion(): boolean {
  return process.env.LABSMOBILE_TEST === "1";
}

/**
 * Envía un SMS por persona: reemplaza placeholders, quita tildes y valida
 * celular, caracteres y largo (máx. 160) antes de enviar. Quien no cumple
 * queda en "omitidos" con el motivo; el texto nunca se corta. `avance`
 * (opcional) se llama tras cada persona con el resultado parcial.
 */
export async function enviarSmsAPersonas(
  personas: PersonaSms[],
  mensaje: string,
  avance?: AvanceDespacho
): Promise<ResultadoEnvioSms> {
  const resultado: ResultadoEnvioSms = {
    simulacion: smsEnSimulacion(),
    enviados: 0,
    omitidos: [],
    fallidos: [],
  };
  const delayMs = Number(process.env.SMS_DELAY_MS || 200);

  /** Procesa una persona; devuelve true si se intentó el envío. */
  async function procesar(p: PersonaSms): Promise<boolean> {
    const nombre = `${p.nombre} ${p.apellidos}`;

    const msisdn = normalizarCelularCO(p.celular);
    if (!msisdn) {
      resultado.omitidos.push({ id: p.id, nombre, motivo: "celular inválido" });
      return false;
    }

    const texto = quitarTildes(reemplazarPlaceholders(mensaje, p));
    const invalidos = caracteresNoPermitidos(texto);
    if (invalidos.length > 0) {
      resultado.omitidos.push({ id: p.id, nombre, motivo: `caracteres no permitidos: ${invalidos.join(" ")}` });
      return false;
    }
    const largo = largoSms(texto);
    if (largo > SMS_MAX_CHARS) {
      resultado.omitidos.push({ id: p.id, nombre, motivo: `mensaje muy largo (${largo} caracteres)` });
      return false;
    }

    try {
      await sendSms(msisdn, texto);
      resultado.enviados++;
    } catch (err) {
      resultado.fallidos.push({ id: p.id, nombre, error: err instanceof Error ? err.message : "Error desconocido" });
    }
    return true;
  }

  for (let i = 0; i < personas.length; i++) {
    const intentado = await procesar(personas[i]);
    await avance?.(resultado);
    if (intentado && i < personas.length - 1) await delay(delayMs);
  }

  return resultado;
}
