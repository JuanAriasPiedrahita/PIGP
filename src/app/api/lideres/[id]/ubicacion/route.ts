import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { parseCoordenadas } from "@/lib/coordenadas";
import { getClientIp, logAction } from "@/lib/accessLog";
import { verifySessionToken, COOKIE_NAME } from "@/lib/session";

// Graba solo la ubicación (pin del mapa) de un líder existente, sin tocar
// el resto de sus datos. Body JSON: { latitud, longitud } (ambos null = quitar).
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json().catch(() => ({}));
    const { data, error } = parseCoordenadas(body?.latitud, body?.longitud);
    if (error) return NextResponse.json({ error }, { status: 400 });

    const [rows] = await pool.query<RowDataPacket[]>("SELECT nombre, apellidos FROM lideres WHERE id = ?", [params.id]);
    if (rows.length === 0) return NextResponse.json({ error: "Líder no encontrado" }, { status: 404 });

    await pool.query("UPDATE lideres SET latitud = ?, longitud = ? WHERE id = ?", [data!.latitud, data!.longitud, params.id]);

    const admin = await verifySessionToken(req.cookies.get(COOKIE_NAME)?.value);
    if (admin) {
      const accion = data!.latitud == null ? "ubicación quitada" : "ubicación asignada";
      await logAction({ usuario: admin, ip: getClientIp(req), accion: `lider ${rows[0].nombre} ${rows[0].apellidos} ${accion}` });
    }

    return NextResponse.json(data);
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
