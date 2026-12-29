# Ajustes visuales de ubicación en Líderes

## Contexto
- La geolocalización de líderes está en producción (commits `4af940c` y
  `9ccd1b6`).
- Pedido: (1) en la lista, ver de un vistazo qué líderes ya tienen
  ubicación; (2) en el mapa, mostrar la dirección en el popup del pin.

## Decisiones de diseño
- **Lista (columna "Ubicación"):** el nombre de la comuna se pone en verde
  (`text-emerald-600`, el mismo verde de "· Ubicado" en el formulario) si
  el líder tiene latitud y longitud. Si no, queda del color actual. El
  barrio no cambia. Con el mapa abierto, al guardar una ubicación la
  comuna cambia de color sin recargar (la lista ya se actualiza en memoria).
- **Popup del mapa:** debajo de la línea "comuna · barrio" se agrega la
  dirección, con el mismo estilo.
- Sin cambios en la API ni en la base de datos: los datos ya vienen en la
  lista.
- Rama aparte `feature/ajustes-ubicacion`, como las veces anteriores.

## Plan
- [x] Crear la rama `feature/ajustes-ubicacion` desde `main`.
- [x] `LiderTable.tsx`: comuna en verde si el líder tiene ubicación.
- [x] `MapaLideres.tsx`: dirección en el popup, debajo de comuna y barrio.
- [x] Verificar `tsc` y `next build`.
- [x] Prueba visual del usuario: se ve bien.
- [x] Commit, merge a `main` y despliegue (aprobado por el usuario).

## Revisión

- **Lista de líderes:** en la columna "Ubicación" la comuna sale en verde
  (con tooltip "Tiene ubicación en el mapa") si el líder tiene latitud y
  longitud; si no, igual que antes.
- **Mapa:** el popup del pin muestra la dirección debajo de comuna y barrio.
- Sin cambios de API ni de base de datos.
