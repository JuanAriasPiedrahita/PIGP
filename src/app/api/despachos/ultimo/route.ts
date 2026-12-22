import { NextRequest, NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db";
import { ultimoDespacho } from "@/lib/despachos";

/** GET /api/despachos/ultimo?modulo=lideres|referidos → último despacho o null. */
export async function GET(req: NextRequest) {
  const modulo = req.nextUrl.searchParams.get("modulo");
  if (modulo !== "lideres" && modulo !== "referidos") {
    return NextResponse.json({ error: "Módulo inválido" }, { status: 400 });
  }
  try {
    return NextResponse.json(await ultimoDespacho(modulo));
  } catch (err) {
    const { message, status } = friendlyDbError(err);
    return NextResponse.json({ error: message }, { status });
  }
}
