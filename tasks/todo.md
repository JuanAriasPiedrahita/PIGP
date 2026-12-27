# Cada líder actualiza su propia ubicación (/captura)

## Contexto
- La geolocalización de líderes ya está en producción (commit `4af940c`):
  columnas `latitud`/`longitud`, "Ubicación líder" en el formulario de
  administración y el link "Mapa" en Líderes.
- En `/captura/perfil` ("Mi Cuenta") cada líder edita sus propios datos,
  pero todavía no su ubicación.

## Decisiones de diseño
- **Mismo link y mismo modal** que en administración: "Ubicación líder"
  arriba del formulario de "Mi Cuenta", con el pin arrastrable, "Usar mi
  ubicación" (GPS del celular) y "Quitar ubicación". Se reutiliza
  `UbicacionLider.tsx` + `MapaPin.tsx`, sin copiar código.
- **"Guardar" del modal graba de una vez** (el líder ya existe).
- **Seguridad:** ruta nueva `PUT /api/captura/perfil/ubicacion` que toma el
  id del líder **de su sesión**, nunca del cliente (igual que el resto de
  "Mi Cuenta"). Un líder no puede cambiar la ubicación de otro. Misma
  validación compartida (`parseCoordenadas`: ambas o ninguna, dentro de
  Colombia).
- **Sin cambios de base de datos** (las columnas ya existen).
- El guardado actual de "Mi Cuenta" no cambia (sigue sin tocar las
  coordenadas).
- **Rama aparte** `feature/ubicacion-captura`, igual que la vez anterior.

## Plan
- [x] Crear la rama `feature/ubicacion-captura` desde `main`.
- [x] `UbicacionLider.tsx`: prop opcional con la URL donde grabar (por
      defecto la de administración, así `/lideres` sigue igual).
- [x] API: `GET /api/captura/perfil` incluye `latitud`/`longitud`; ruta
      nueva `PUT /api/captura/perfil/ubicacion` (sesión de líder).
- [x] `CapturaPerfilForm.tsx`: link "Ubicación líder" arriba, usando la ruta
      de captura.
- [x] Verificar `tsc`, `next build` y probar en local: guardar, quitar,
      valores inválidos, sin sesión (401), que la sesión de admin no sirva
      para esta ruta (401), y que un líder solo cambie la suya (aunque
      mande el id de otro, se ignora). Datos de prueba restaurados.
- [x] Prueba visual del usuario (aprobó desplegar; la prueba con GPS del
      celular queda para producción, que tiene HTTPS).
- [x] Commit, merge a `main` y despliegue (aprobado por el usuario).

## Fuera de alcance (por ahora)
- Registrar en el log de acciones cuándo un líder cambia su ubicación (las
  rutas de `/captura` hoy no escriben en ese log).
- Distinguir en el mapa si la ubicación la puso el líder o la persona
  designada.

## Revisión

- **"Mi Cuenta" (`/captura/perfil`):** link "Ubicación líder" arriba del
  formulario, con el mismo modal del mapa (pin, "Usar mi ubicación",
  "Quitar ubicación"). "Guardar" graba de una vez.
- **API:** `GET /api/captura/perfil` trae las coordenadas; ruta nueva
  `PUT /api/captura/perfil/ubicacion` que usa el id de la sesión del líder
  (un id enviado por el cliente se ignora) y la misma validación
  `parseCoordenadas`. Sesión de admin o sin sesión: 401.
- **`UbicacionLider.tsx`:** prop opcional `urlGuardar`; en `/lideres` sigue
  igual.
- Sin cambios de base de datos.
