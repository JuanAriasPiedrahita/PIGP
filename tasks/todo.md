# Enviar SMS a Líderes y Referidos (LabsMobile)

## Contexto
- Ya existe "Enviar correo" en Líderes y Referidos: selección con checkboxes,
  botón "Enviar correo (N)" → sessionStorage → página de redacción con
  placeholders (`$nombre`, `$o`, `$barrio`…) → `POST /api/.../enviar-correo`
  que envía uno por destinatario, con pausa entre envíos, y reporta
  enviados / omitidos / fallidos.
- Se replica ese mismo flujo para SMS con la API JSON de LabsMobile:
  `POST https://api.labsmobile.com/json/send`, autenticación Basic
  (email de la cuenta + **token de API**, que se genera en la sección
  "API Settings" de LabsMobile; no es la contraseña de la cuenta).
  Respuesta `code: "0"` = OK. Modo simulación `test: 1` (no envía ni cobra).
  Límite: 10 peticiones por segundo.
- `celular` es `VARCHAR(20) NOT NULL` sin formato garantizado. LabsMobile
  exige formato internacional sin "+": `57` + 10 dígitos (ej. 573001234567).

## Decisiones de diseño
- **Un SMS por destinatario** (igual que el correo), para que los
  placeholders se reemplacen por persona. Pausa entre envíos configurable.
- **Normalizar celular:** quitar todo lo que no sea dígito; 10 dígitos que
  empiezan por 3 → anteponer 57; 12 dígitos que empiezan por 573 → tal cual;
  cualquier otro → "omitido" (celular inválido).
- **Quitar tildes (á é í ó ú → a e i o u) automáticamente**, tanto en el
  texto escrito como en los valores de los placeholders ya reemplazados
  (ej. un barrio "Álamos" o un nombre "Inés"). Las vocales con tilde no
  existen en el alfabeto estándar del SMS (GSM): con una sola tilde el
  mensaje pasa a Unicode y su capacidad baja de 160 a 70 caracteres. La ñ
  sí existe en GSM y se conserva.
- **Máximo 160 caracteres, un solo SMS por persona** (pedido del usuario):
  - Al digitar, el cuadro de texto no deja pasar de 160 y muestra el
    contador (ej. "142 / 160").
  - Caracteres que no caben en un SMS estándar (emojis, comillas
    tipográficas, etc.) se marcan en pantalla y no dejan enviar.
  - Los placeholders cambian de largo según la persona ($nombre puede tener
    4 o 25 letras). Si al reemplazarlos el mensaje de alguien supera 160,
    a esa persona **no se le envía** y aparece en el reporte como omitida
    por "mensaje muy largo" (no se corta el texto a escondidas). La
    pantalla avisa de este riesgo cuando el mensaje usa placeholders.
- Credenciales solo en variables de entorno, nunca en el código.

## Plan
- [x] `src/lib/sms.ts` (nuevo): `sendSms(msisdn, mensaje)` con fetch a
      LabsMobile, `normalizarCelularCO()`, `quitarTildes()`, pausa entre
      envíos. Variables: `LABSMOBILE_USER`, `LABSMOBILE_TOKEN`,
      `LABSMOBILE_SENDER` (opcional), `LABSMOBILE_TEST` (1 = simulación),
      `SMS_DELAY_MS`.
- [x] `.env.example`: documentar esas variables.
- [x] `src/app/api/lideres/enviar-sms/route.ts` y
      `src/app/api/referidos/enviar-sms/route.ts` (nuevos): mismo patrón que
      `enviar-correo` pero con celular y sin asunto. Quitan tildes después
      de reemplazar placeholders. Reportan enviados, omitidos (celular
      inválido o mensaje > 160) y fallidos.
- [x] `src/components/shared/EnviarSmsForm.tsx` (nuevo): formulario
      compartido (destinatarios, placeholders, mensaje con tope de 160,
      contador, aviso de caracteres no permitidos, botón enviar) para no
      duplicarlo en dos páginas.
- [x] `src/app/lideres/enviar-sms/page.tsx` y
      `src/app/referidos/enviar-sms/page.tsx` (nuevos): páginas delgadas que
      usan `EnviarSmsForm`.
- [x] `src/app/lideres/page.tsx` y `src/app/referidos/page.tsx`: botón
      "Enviar SMS (N)" junto a "Enviar correo (N)", guardando también el
      celular en sessionStorage.
- [x] Verificar `tsc --noEmit`. (Sin errores; funciones de texto y celular
      probadas con casos reales.)
- [x] Probar en local con `LABSMOBILE_TEST=1` (aparece en el historial de
      LabsMobile sin cobrar) y luego un envío real a tu propio celular.
      (Simulación OK. Envío real: rechazado al número del usuario porque
      está en el RNE de la CRC; a otro número llegó correctamente.)

## Fuera de alcance
- Desplegar a producción (.243): paso aparte cuando lo apruebes (hay que
  agregar las variables a `~/pigp.env`).
- Campo de autorización de datos (Ley 1581) y opción de "darse de baja":
  recomendado antes de envíos masivos, pero es otro cambio.
- Confirmación de entrega por SMS (`ackurl`) y consulta de saldo.

## Revisión

- Líderes y Referidos tienen un botón "Enviar SMS (N)" junto a "Enviar
  correo (N)". Lleva a una pantalla de redacción compartida
  (`EnviarSmsForm`) con los mismos placeholders del correo.
- Reglas del mensaje: las tildes se quitan al escribir y también en los
  datos que entran por placeholders (la ñ se conserva); tope de 160
  caracteres al digitar, con contador; los caracteres que no caben en un
  SMS estándar (emojis, comillas curvas) se marcan y bloquean el envío.
- En el servidor, por persona: se normaliza el celular a `57XXXXXXXXXX`, se
  reemplazan placeholders, se quitan tildes y se valida de nuevo. Si el
  celular es inválido, hay caracteres no permitidos o el mensaje queda de
  más de 160, esa persona se omite con el motivo; el texto nunca se corta.
- Toda la lógica vive en `src/lib/sms.ts`; las dos rutas de API solo
  consultan la base y llaman a `enviarSmsAPersonas`. Cambiar de proveedor
  solo afecta a `sendSms`.
- La pantalla muestra el resultado (enviados, omitidos con motivo,
  fallidos) y avisa cuando fue modo simulación.
- Verificado: `tsc --noEmit` sin errores; funciones de texto/celular con
  casos reales; credenciales aceptadas por LabsMobile; simulación y envío
  real exitosos.
- Hallazgo: los números inscritos en el RNE de la CRC son rechazados por
  el operador **y LabsMobile igual cobra el intento**. PIGP lo reporta
  como "enviado" porque solo ve que LabsMobile aceptó el mensaje; la
  entrega real se ve en el historial de LabsMobile.
