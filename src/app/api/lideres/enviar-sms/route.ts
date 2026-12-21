import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { enviarSmsAPersonas, type PersonaSms } from "@/lib/sms";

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

export async function POST(req: NextRequest) {
  try {
    const { liderIds, mensaje } = await req.json();

    if (!Array.isArray(liderIds) || liderIds.length === 0) {
      return NextResponse.json({ error: "Debe seleccionar al menos un líder" }, { status: 400 });
    }
    if (!mensaje || !String(mensaje).trim()) {
      return NextResponse.json({ error: "El mensaje es obligatorio" }, { status: 400 });
    }

    const [rows] = await pool.query<(PersonaSms & RowDataPacket)[]>(LIDERES_SQL, [liderIds]);
    const resultado = await enviarSmsAPersonas(rows, String(mensaje));
    return NextResponse.json(resultado);
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
