import { NextRequest, NextResponse } from "next/server";
import pool, { friendlyDbError } from "@/lib/db";
import { parseCoordenadas } from "@/lib/coordenadas";
import { requireLider } from "@/lib/requireLider";

// El líder autenticado graba su propia ubicación (pin del mapa) desde "Mi
// Cuenta". El id sale de la sesión, nunca del cliente.
// Body JSON: { latitud, longitud } (ambos null = quitar).
export async function PUT(req: NextRequest) {
  const lider = await requireLider(req);
  if (!lider) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const { data, error } = parseCoordenadas(body?.latitud, body?.longitud);
    if (error) return NextResponse.json({ error }, { status: 400 });

    await pool.query("UPDATE lideres SET latitud = ?, longitud = ? WHERE id = ?", [data!.latitud, data!.longitud, lider.id]);
    return NextResponse.json(data);
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
