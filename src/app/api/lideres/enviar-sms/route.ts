import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { enviarSmsAPersonas, smsEnSimulacion, type PersonaSms } from "@/lib/sms";
import { crearDespacho, ejecutarEnSegundoPlano, hayDespachoEnCurso } from "@/lib/despachos";
import { verifySessionToken, COOKIE_NAME } from "@/lib/session";

const LIDERES_SQL = `
  SELECT l.id, l.nombre, l.apellidos, l.sexo, l.direccion, l.email, l.celular,
         b.nombre AS barrio_nombre,
         co.descripcion AS comuna_descripcion,
         p.nombre AS puesto_nombre
  FROM lideres l
  LEFT JOIN barrios b ON b.id = l.barrio_id
  LEFT JOIN comunas co ON co.id = l.comuna_id
  LEFT JOIN puestos p ON p.id = l.puesto_id
  WHERE l.id IN (?)
`;

/** Inicia el despacho en segundo plano y responde de inmediato con su id. */
export async function POST(req: NextRequest) {
  try {
    const { liderIds, mensaje } = await req.json();

    if (!Array.isArray(liderIds) || liderIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un líder" }, { status: 400 });
    }
    if (!mensaje || !String(mensaje).trim()) {
      return NextResponse.json({ error: "El mensaje es obligatorio" }, { status: 400 });
    }
    if (await hayDespachoEnCurso()) {
      return NextResponse.json({ error: "Ya hay un despacho en curso. Espere a que termine." }, { status: 409 });
    }

    const [rows] = await pool.query<(PersonaSms & RowDataPacket)[]>(LIDERES_SQL, [liderIds]);
    const usuario = (await verifySessionToken(req.cookies.get(COOKIE_NAME)?.value)) ?? "";
    const despachoId = await crearDespacho("lideres", "sms", usuario, rows.length, smsEnSimulacion());

    ejecutarEnSegundoPlano(despachoId, (avance) => enviarSmsAPersonas(rows, String(mensaje), avance));
    return NextResponse.json({ despachoId });
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
