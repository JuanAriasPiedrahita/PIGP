import nodemailer, { Transporter } from "nodemailer";
import { reemplazarPlaceholders, type LiderPlaceholderData } from "@/lib/emailPlaceholders";
import type { AvanceDespacho, ResultadoDespacho } from "@/lib/despachos";

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const from = `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM}>`;
  await getTransporter().sendMail({ from, to, subject, text });
}

export function getEmailDelayMs(): number {
  return Number(process.env.EMAIL_DELAY_MS || 500);
}

export { delay as waitEmailDelay };

export interface PersonaCorreo extends LiderPlaceholderData {
  id: number;
}

/**
 * Envía un correo por persona reemplazando placeholders en asunto y cuerpo,
 * con pausa EMAIL_DELAY_MS entre envíos. Quien no tiene email queda en
 * "omitidos". `avance` (opcional) se llama tras cada persona.
 */
export async function enviarCorreoAPersonas(
  personas: PersonaCorreo[],
  asunto: string,
  cuerpo: string,
  avance?: AvanceDespacho
): Promise<ResultadoDespacho> {
  const resultado: ResultadoDespacho = { enviados: 0, omitidos: [], fallidos: [] };
  const delayMs = getEmailDelayMs();

  for (let i = 0; i < personas.length; i++) {
    const p = personas[i];
    const nombre = `${p.nombre} ${p.apellidos}`;

    if (!p.email) {
      resultado.omitidos.push({ id: p.id, nombre, motivo: "sin email" });
      await avance?.(resultado);
      continue;
    }

    try {
      await sendMail(p.email, reemplazarPlaceholders(asunto, p), reemplazarPlaceholders(cuerpo, p));
      resultado.enviados++;
    } catch (err) {
      resultado.fallidos.push({ id: p.id, nombre, error: err instanceof Error ? err.message : "Error desconocido" });
    }
    await avance?.(resultado);

    if (i < personas.length - 1) await delay(delayMs);
  }

  return resultado;
}
