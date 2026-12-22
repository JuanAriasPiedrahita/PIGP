import pool from "@/lib/db";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

/**
 * Despachos manuales de correo / SMS (tabla `despachos`). El envío corre en
 * segundo plano después de responder al navegador; aquí se registra el
 * avance para la pantalla "Estado último despacho".
 */

export type ModuloDespacho = "lideres" | "referidos";
export type CanalDespacho = "correo" | "sms";
export type EstadoDespacho = "en_curso" | "terminado" | "error" | "interrumpido";

export interface ResultadoDespacho {
  enviados: number;
  omitidos: { id: number; nombre: string; motivo: string }[];
  fallidos: { id: number; nombre: string; error: string }[];
}

/** Función que informa el avance tras cada destinatario. */
export type AvanceDespacho = (r: ResultadoDespacho) => Promise<void>;

export interface Despacho extends ResultadoDespacho {
  id: number;
  modulo: ModuloDespacho;
  canal: CanalDespacho;
  usuario: string;
  estado: EstadoDespacho;
  simulacion: boolean;
  total: number;
  /** Fechas en milisegundos (epoch): la pantalla las muestra en hora de Colombia. */
  inicio: number;
  fin: number | null;
  error: string | null;
}

/**
 * Un despacho "en curso" sin avance en este tiempo se considera
 * interrumpido (p. ej. se reinició el contenedor a mitad de envío). Es
 * holgado porque un solo correo puede tardar si el SMTP responde lento.
 */
const SEGUNDOS_SIN_AVANCE = 300;

/** true si hay un despacho (de cualquier lista o canal) avanzando ahora. */
export async function hayDespachoEnCurso(): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT 1 FROM despachos
     WHERE estado = 'en_curso' AND actualizado > NOW() - INTERVAL ? SECOND
     LIMIT 1`,
    [SEGUNDOS_SIN_AVANCE]
  );
  return rows.length > 0;
}

export async function crearDespacho(
  modulo: ModuloDespacho,
  canal: CanalDespacho,
  usuario: string,
  total: number,
  simulacion: boolean
): Promise<number> {
  const [res] = await pool.query<ResultSetHeader>(
    "INSERT INTO despachos (modulo, canal, usuario, total, simulacion) VALUES (?, ?, ?, ?, ?)",
    [modulo, canal, usuario, total, simulacion ? 1 : 0]
  );
  return res.insertId;
}

async function guardarAvance(id: number, r: ResultadoDespacho, fin?: "terminado" | "error", error?: string) {
  const detalle = JSON.stringify({ omitidos: r.omitidos, fallidos: r.fallidos, error: error ?? null });
  await pool.query(
    `UPDATE despachos
     SET enviados = ?, omitidos = ?, fallidos = ?, detalle = ?, actualizado = NOW()
         ${fin ? ", estado = ?, fin = NOW()" : ""}
     WHERE id = ?`,
    fin
      ? [r.enviados, r.omitidos.length, r.fallidos.length, detalle, fin, id]
      : [r.enviados, r.omitidos.length, r.fallidos.length, detalle, id]
  );
}

/**
 * Lanza el envío sin esperarlo. `tarea` recibe la función de avance y
 * devuelve el resultado final. Un fallo al guardar el avance no detiene el
 * envío; un error de la tarea deja el despacho en estado 'error'.
 */
export function ejecutarEnSegundoPlano(
  id: number,
  tarea: (avance: AvanceDespacho) => Promise<ResultadoDespacho>
): void {
  let ultimo: ResultadoDespacho = { enviados: 0, omitidos: [], fallidos: [] };

  const avance: AvanceDespacho = async (r) => {
    ultimo = r;
    try {
      await guardarAvance(id, r);
    } catch (err) {
      console.error(`[despacho ${id}] no se pudo guardar el avance:`, err);
    }
  };

  void tarea(avance)
    .then((final) => guardarAvance(id, final, "terminado"))
    .catch(async (err) => {
      console.error(`[despacho ${id}] error:`, err);
      const mensaje = err instanceof Error ? err.message : "Error desconocido";
      await guardarAvance(id, ultimo, "error", mensaje).catch((e) =>
        console.error(`[despacho ${id}] no se pudo registrar el error:`, e)
      );
    });
}

interface DespachoRow extends RowDataPacket {
  id: number;
  modulo: ModuloDespacho;
  canal: CanalDespacho;
  usuario: string;
  estado: "en_curso" | "terminado" | "error";
  simulacion: number;
  total: number;
  enviados: number;
  detalle: string | null;
  inicio_ts: number;
  fin_ts: number | null;
  segundos_sin_avance: number;
}

/** Último despacho de la lista indicada, o null si nunca se ha hecho uno. */
export async function ultimoDespacho(modulo: ModuloDespacho): Promise<Despacho | null> {
  const [rows] = await pool.query<DespachoRow[]>(
    `SELECT id, modulo, canal, usuario, estado, simulacion, total, enviados, detalle,
            UNIX_TIMESTAMP(inicio) AS inicio_ts, UNIX_TIMESTAMP(fin) AS fin_ts,
            TIMESTAMPDIFF(SECOND, actualizado, NOW()) AS segundos_sin_avance
     FROM despachos WHERE modulo = ? ORDER BY id DESC LIMIT 1`,
    [modulo]
  );
  const d = rows[0];
  if (!d) return null;

  let detalle: { omitidos?: Despacho["omitidos"]; fallidos?: Despacho["fallidos"]; error?: string | null } = {};
  try {
    detalle = d.detalle ? JSON.parse(d.detalle) : {};
  } catch {
    detalle = {};
  }

  const interrumpido = d.estado === "en_curso" && Number(d.segundos_sin_avance) > SEGUNDOS_SIN_AVANCE;

  return {
    id: d.id,
    modulo: d.modulo,
    canal: d.canal,
    usuario: d.usuario,
    estado: interrumpido ? "interrumpido" : d.estado,
    simulacion: d.simulacion === 1,
    total: d.total,
    enviados: d.enviados,
    omitidos: detalle.omitidos ?? [],
    fallidos: detalle.fallidos ?? [],
    inicio: Number(d.inicio_ts) * 1000,
    fin: d.fin_ts == null ? null : Number(d.fin_ts) * 1000,
    error: detalle.error ?? null,
  };
}
