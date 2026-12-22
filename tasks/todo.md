# Despachos en segundo plano + "Estado último despacho"

## Contexto
- Hoy el envío de correo y de SMS ocurre **dentro de la petición** del
  navegador: la pantalla queda en "Enviando..." hasta que sale el último
  mensaje. Con muchos destinatarios nginx corta a los 60 s (error 504)
  aunque el envío sigue, y se pierde el resultado.
- PIGP corre en producción como un proceso Node permanente (contenedor
  Docker, igual que los crons que ya tiene), así que puede seguir enviando
  después de responder al navegador.

## Decisiones de diseño
- **El envío arranca y la API responde de inmediato** con el número de
  despacho; el envío sigue en segundo plano con la misma pausa de hoy
  (`EMAIL_DELAY_MS` / `SMS_DELAY_MS`). Ya no depende del timeout de nginx.
- **El progreso se guarda en la base de datos** (tabla nueva `despachos`),
  no en memoria, para que el estado no se pierda al recargar la página ni
  al reiniciar el contenedor. Se actualiza tras cada destinatario.
- **"Último despacho" es por lista**: en Líderes se ve el último despacho
  hecho a líderes y en Referidos el último a referidos, sea correo o SMS.
  ("Colaboradores" lo interpreto como Referidos.)
- **Un despacho a la vez**: si hay uno en curso, el botón de enviar
  responde "Ya hay un despacho en curso" para no duplicar mensajes ni
  superar los límites de LabsMobile / Brevo.
- **Si el contenedor se reinicia a mitad de envío** (por ejemplo, un
  despliegue), el envío se detiene. Un despacho "en curso" que no avanza
  hace más de 5 minutos se muestra como **"Interrumpido"**, con cuántos
  alcanzaron a salir. (Se subió de 2 a 5 min porque un solo correo puede
  tardar si el SMTP responde lento, y no debe marcarse como interrumpido.)
- MySQL de producción guarda las horas en UTC: la API entrega las fechas
  como epoch y la pantalla las muestra en hora de Colombia.

## Plan
- [x] `sql/005_despachos.sql` (nuevo): tabla `despachos` (id, modulo
      lideres/referidos, canal correo/sms, usuario, estado, total, enviados,
      omitidos, fallidos, simulación, detalle de omitidos y fallidos,
      inicio, última actualización, fin). `CREATE TABLE IF NOT EXISTS`.
      También agregada a `schema.sql`. **Creada en desarrollo y en
      producción** (aprobado por el usuario).
- [x] `src/lib/despachos.ts` (nuevo): crear despacho, registrar avance,
      terminar, consultar el último de una lista, y saber si hay uno en curso.
- [x] Mover el ciclo de envío de correo (hoy repetido en las dos rutas) a
      una función compartida `enviarCorreoAPersonas`, igual a la de SMS, y
      que ambas informen el avance después de cada persona.
- [x] Las 4 rutas (`lideres`/`referidos` × `enviar-correo`/`enviar-sms`):
      validan, consultan destinatarios, crean el despacho, lanzan el envío
      sin esperarlo y responden `{ despachoId }`.
- [x] `GET /api/despachos/ultimo?modulo=lideres|referidos` (nuevo).
- [x] Pantalla "Estado último despacho" (componente compartido + páginas
      `/lideres/ultimo-despacho` y `/referidos/ultimo-despacho`): canal,
      quién lo envió, hora de inicio/fin, estado, barra de progreso
      (enviados+omitidos+fallidos / total), modo simulación, y las listas
      de omitidos con motivo y fallidos con error. Se refresca sola cada
      3 s mientras está en curso.
- [x] Enlace **"Estado último despacho"** arriba de las listas de Líderes y
      Referidos.
- [x] Pantallas de redactar correo y SMS: al enviar, llevan directo a la
      pantalla de estado (en vez de esperar el resultado).
- [x] Verificar `tsc --noEmit` y probar en local. (`tsc` OK. Como el
      `.env` local tiene `LABSMOBILE_TEST=0`, la prueba automática se hizo
      **sin enviar nada real**: SMS a un líder con celular inválido y correo
      a un referido sin email, ambos "omitidos"; 401 sin sesión; 409 con
      otro despacho en curso; "interrumpido" tras 6 min sin avance; horas
      en hora de Colombia. Registros de prueba borrados.)
- [ ] Prueba visual del usuario en el navegador, idealmente con
      `LABSMOBILE_TEST=1` para ver la barra avanzar con varios SMS.
      (El usuario pidió desplegar sin hacerla; queda por verificar en
      producción con el primer despacho real.)

## Despliegue (paso aparte, cuando lo apruebes)
- La tabla ya está creada en producción; falta desplegar el código.
- Con esto ya no hace falta subir el timeout de nginx.

## Fuera de alcance
- Historial de todos los despachos (solo se muestra el último por lista,
  aunque la tabla guarda todos).
- Cancelar un despacho en curso.
- Reanudar automáticamente un despacho interrumpido.

## Revisión

- **Envío en segundo plano:** las 4 rutas de envío (correo/SMS × líderes/
  referidos) crean un registro en `despachos`, lanzan el envío sin
  esperarlo y responden al instante. Ya no dependen del timeout de nginx,
  así que no hace falta subirlo.
- **Avance en base de datos:** tras cada destinatario se guardan enviados,
  omitidos y fallidos (con motivo / error). Un fallo al guardar el avance
  no detiene el envío.
- **Un despacho a la vez** (409 "Ya hay un despacho en curso").
- **Interrumpido:** si un despacho en curso no avanza en 5 min (p. ej. el
  contenedor se reinició), se muestra como interrumpido y deja de bloquear.
- **Pantalla "Estado último despacho"** (`EstadoDespacho.tsx`, compartida),
  enlazada bajo el título de Líderes y de Referidos: canal, quién lo envió,
  inicio/fin en hora de Colombia, barra de progreso, contadores, listas de
  omitidos y fallidos, aviso de simulación y de RNE. Se refresca cada 3 s
  mientras está en curso.
- Los formularios de correo y SMS llevan a esa pantalla al enviar (el SMS
  ya no tiene su propio panel de resultado).
- **Limpieza:** el ciclo de correo, que estaba copiado en dos rutas, quedó
  en `enviarCorreoAPersonas` (`mailer.ts`). El correo omitido ahora dice
  el motivo ("sin email").
- Tabla creada en desarrollo y producción; también en `schema.sql`.
