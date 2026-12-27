# Geolocalización de líderes + mapa

## Contexto
- Los líderes tienen dirección, comuna y barrio, pero no coordenadas. Las
  direcciones no siguen un estándar, así que **no se calculan solas**: una
  persona designada ubica a mano a los líderes que ya existen.
- Mucha gente usa la app: los cambios deben ser **solo agregados**, sin
  mover ni cambiar lo que ya existe.

## Decisiones de diseño
- **Rama aparte** `feature/mapa-lideres` en GitHub. `main` no se toca hasta
  que se apruebe hacer merge.
- **Leaflet + OpenStreetMap** (gratis, sin clave). El mapa se carga solo en
  el navegador (import dinámico sin SSR), y únicamente al abrir uno de los
  modales, así que el resto de la app no se vuelve más pesada.
- **Base de datos:** dos columnas nuevas en `lideres`, `latitud` y
  `longitud` (`DECIMAL(9,6) NULL`). Como son opcionales, la versión actual
  de la app (main) sigue funcionando igual aunque ya existan.
  ⚠ La rama separa el **código**, no la base de datos. Las columnas se
  crean primero en local; en producción solo cuando apruebes el despliegue.
- **"Ubicación líder"** (link arriba del formulario de agregar/editar):
  abre un modal con el mapa centrado en Pereira (o en el punto ya guardado)
  - Se arrastra el pin o se toca el mapa para moverlo.
  - Botón "Usar mi ubicación" (GPS del navegador; en el celular pide
    permiso).
  - Botón "Quitar ubicación".
  - **Líder existente:** "Guardar" del modal graba de una vez en la base
    (endpoint nuevo `PUT /api/lideres/[id]/ubicacion` que solo toca
    latitud/longitud). El resto del formulario no se ve afectado.
  - **Líder nuevo** (todavía sin id): "Guardar" del modal deja las
    coordenadas en el formulario y se graban con el Guardar del formulario.
  - Debajo del link se ve "Ubicado" o "Sin ubicación".
- **"Mapa"** (link junto a "Estado último despacho"): abre un modal grande
  con el mapa de Pereira y un pin por líder con coordenadas. Al tocar un pin
  sale nombre, celular, comuna/barrio y un link "Editar". Encima del mapa:
  "X de Y líderes ubicados".
  - El mapa muestra los líderes de la lista actual, o sea que respeta los
    filtros activos (sin filtros = todos). Usa los datos que ya están
    cargados, sin consulta nueva. *(Confirmado.)*

## Plan
- [x] Crear la rama `feature/mapa-lideres` desde `main` y subirla a GitHub
      (push con la cuenta `JuanAriasPiedrahita`, autorizado por el usuario;
      luego se volvió a `reinel-arias`).
- [x] `sql/006_lideres_coordenadas.sql` (nuevo): `ALTER TABLE lideres ADD
      COLUMN latitud/longitud DECIMAL(9,6) NULL` (idempotente, mismo patrón
      que 003). También en `schema.sql`. **Ejecutado en local y en
      producción** (aprobado por el usuario); la app actual siguió sin
      errores.
- [x] Instalar `leaflet` 1.9 y `react-leaflet` 4.2 (la 5 exige React 19)
      y `@types/leaflet`.
- [x] API: incluir `latitud`/`longitud` en el GET de la lista, el GET por
      id y el POST de líderes; endpoint nuevo `PUT
      /api/lideres/[id]/ubicacion`. Validar el rango (Colombia) y aceptar
      vacío para quitar. Agregarlos al tipo `Lider`. El PUT actual no cambia.
- [x] `src/components/lideres/MapaPin.tsx` (nuevo): mapa con un pin
      arrastrable + "Usar mi ubicación" + "Quitar ubicación".
- [x] `src/components/lideres/MapaLideres.tsx` (nuevo): mapa con todos los
      pines y popups. Piezas comunes en `mapaComun.tsx`.
- [x] `Modal.tsx`: Escape cierra solo el modal de más arriba (antes cerraba
      también el formulario de abajo).
- [x] `LiderForm.tsx`: link "Ubicación líder" arriba + modal con
      `MapaPin` (componente `UbicacionLider.tsx`); en líder nuevo, enviar las
      coordenadas con el POST.
- [x] `lideres/page.tsx`: link "Mapa" junto a "Estado último despacho" +
      modal con `MapaLideres`. "Editar" desde el mapa abre el formulario
      encima del mapa; una ubicación grabada se refleja en la lista y el
      mapa sin recargar (no se pierde la página actual).
- [x] Verificar `tsc --noEmit`, `next build` y la API en local (script
      automático): ubicación válida, solo una coordenada, invertidas/fuera
      de Colombia, texto, líder inexistente (404), quitar, sin sesión (401),
      líder nuevo con y sin ubicación (registros de prueba borrados) y
      página `/lideres` compilando sin errores. Leaflet no entra en la carga
      inicial de `/lideres`.
- [x] Prueba visual del usuario en el navegador: funcionó.
- [x] Commit y push a la rama.

## Despliegue (paso aparte, cuando lo apruebes)
- [x] Crear las columnas en la base de producción (hecho antes).
- [x] Merge a `main` y desplegar (aprobado por el usuario).

## Fuera de alcance (por ahora)
- Calcular coordenadas desde la dirección (geocodificación).
- Coordenadas para Referidos.
- Agrupar pines cercanos (clustering) y mapas de calor por comuna.

## Revisión

- **Base de datos:** `lideres` tiene `latitud`/`longitud` (`DECIMAL(9,6)
  NULL`), migración idempotente `sql/006_lideres_coordenadas.sql`, también
  en `schema.sql`. Creadas en local y producción.
- **API:** la lista y el detalle traen las coordenadas; el POST las acepta;
  ruta nueva `PUT /api/lideres/[id]/ubicacion` que solo toca la ubicación
  (y deja rastro en el log de acciones). Validación compartida en
  `src/lib/coordenadas.ts` (ambas o ninguna, dentro de Colombia). El PUT de
  edición no cambió.
- **"Ubicación líder"** arriba del formulario (`UbicacionLider.tsx` +
  `MapaPin.tsx`): tocar/arrastrar el pin, "Usar mi ubicación" (GPS),
  "Quitar ubicación". En líder existente graba al instante; en líder nuevo,
  con el Guardar del formulario.
- **"Mapa"** junto a "Estado último despacho" (`MapaLideres.tsx`): pines de
  los líderes de la lista con los filtros activos, popup con datos y
  "Editar", contador "X de Y ubicados".
- **Leaflet + OpenStreetMap** (`leaflet` 1.9, `react-leaflet` 4.2), cargado
  solo al abrir un mapa.
- **`Modal.tsx`:** Escape cierra solo el modal de más arriba.
