import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { enviarSmsAPersonas, type PersonaSms } from "@/lib/sms";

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

export async function POST(req: NextRequest) {
  try {
    const { referidoIds, mensaje } = await req.json();

    if (!Array.isArray(referidoIds) || referidoIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un referido" }, { status: 400 });
    }
    if (!mensaje || !String(mensaje).trim()) {
      return NextResponse.json({ error: "El mensaje es obligatorio" }, { status: 400 });
    }

    const [rows] = await pool.query<(PersonaSms & RowDataPacket)[]>(REFERIDOS_SQL, [referidoIds]);
    const resultado = await enviarSmsAPersonas(rows, String(mensaje));
    return NextResponse.json(resultado);
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
