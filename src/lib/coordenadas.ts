// Coordenadas de un líder (pin en el mapa). Ambas vacías = sin ubicación.
// Se valida que caigan dentro de Colombia para atajar valores absurdos
// (p. ej. latitud y longitud invertidas).

export const PEREIRA_CENTRO: [number, number] = [4.8133, -75.6961];

const LAT_MIN = -4.3, LAT_MAX = 13.5;
const LNG_MIN = -82, LNG_MAX = -66.8;

export interface Coordenadas {
  latitud: number | null;
  longitud: number | null;
}

export function parseCoordenadas(
  latRaw: unknown,
  lngRaw: unknown
): { data: Coordenadas; error?: undefined } | { data?: undefined; error: string } {
  const latStr = latRaw == null ? "" : String(latRaw).trim();
  const lngStr = lngRaw == null ? "" : String(lngRaw).trim();
  if (!latStr && !lngStr) return { data: { latitud: null, longitud: null } };

  const latitud = Number(latStr);
  const longitud = Number(lngStr);
  if (!latStr || !lngStr || !Number.isFinite(latitud) || !Number.isFinite(longitud)) {
    return { error: "Coordenadas inválidas" };
  }
  if (latitud < LAT_MIN || latitud > LAT_MAX || longitud < LNG_MIN || longitud > LNG_MAX) {
    return { error: "La ubicación debe estar dentro de Colombia" };
  }
  return { data: { latitud: Number(latitud.toFixed(6)), longitud: Number(longitud.toFixed(6)) } };
}
