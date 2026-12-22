import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { enviarCorreoAPersonas, type PersonaCorreo } from "@/lib/mailer";
import { crearDespacho, ejecutarEnSegundoPlano, hayDespachoEnCurso } from "@/lib/despachos";
import { verifySessionToken, COOKIE_NAME } from "@/lib/session";

const REFERIDOS_SQL = `
  SELECT r.id, r.nombre, r.apellidos, r.sexo, r.direccion, r.email, r.celular,
         b.nombre AS barrio_nombre,
         co.descripcion AS comuna_descripcion,
         p.nombre AS puesto_nombre
  FROM referidos r
  LEFT JOIN barrios b ON b.id = r.barrio_id
  LEFT JOIN comunas co ON co.id = r.comuna_id
  LEFT JOIN puestos p ON p.id = r.puesto_id
  WHERE r.id IN (?)
`;

/** Inicia el despacho en segundo plano y responde de inmediato con su id. */
export async function POST(req: NextRequest) {
  try {
    const { referidoIds, asunto, cuerpo } = await req.json();

    if (!Array.isArray(referidoIds) || referidoIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un referido" }, { status: 400 });
    }
    if (!asunto || !String(asunto).trim()) {
      return NextResponse.json({ error: "El asunto es obligatorio" }, { status: 400 });
    }
    if (!cuerpo || !String(cuerpo).trim()) {
      return NextResponse.json({ error: "El cuerpo del mensaje es obligatorio" }, { status: 400 });
    }
    if (await hayDespachoEnCurso()) {
      return NextResponse.json({ error: "Ya hay un despacho en curso. Espere a que termine." }, { status: 409 });
    }

    const [rows] = await pool.query<(PersonaCorreo & RowDataPacket)[]>(REFERIDOS_SQL, [referidoIds]);
    const usuario = (await verifySessionToken(req.cookies.get(COOKIE_NAME)?.value)) ?? "";
    const despachoId = await crearDespacho("referidos", "correo", usuario, rows.length, false);

    ejecutarEnSegundoPlano(despachoId, (avance) =>
      enviarCorreoAPersonas(rows, String(asunto), String(cuerpo), avance)
    );
    return NextResponse.json({ despachoId });
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
