-- =====================================================================
-- Despachos manuales de correo / SMS a Líderes y Referidos. Cada envío
-- crea una fila y se va actualizando tras cada destinatario, porque el
-- envío corre en segundo plano: la pantalla "Estado último despacho"
-- lee de aquí el avance y el resultado.
--
-- Idempotente (CREATE TABLE IF NOT EXISTS). Ejecutar sourceando el
-- archivo con el cliente `mysql`.
-- =====================================================================

USE PIGP;

CREATE TABLE IF NOT EXISTS despachos (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  modulo       ENUM('lideres','referidos')                    NOT NULL,
  canal        ENUM('correo','sms')                           NOT NULL,
  usuario      VARCHAR(100)                                   NOT NULL DEFAULT '',
  estado       ENUM('en_curso','terminado','error')           NOT NULL DEFAULT 'en_curso',
  simulacion   TINYINT(1)                                     NOT NULL DEFAULT 0,
  total        INT UNSIGNED                                   NOT NULL DEFAULT 0,
  enviados     INT UNSIGNED                                   NOT NULL DEFAULT 0,
  omitidos     INT UNSIGNED                                   NOT NULL DEFAULT 0,
  fallidos     INT UNSIGNED                                   NOT NULL DEFAULT 0,
  -- JSON con las listas { omitidos: [...], fallidos: [...] } y, si el
  -- despacho termina en 'error', el mensaje del error.
  detalle      MEDIUMTEXT                                     NULL,
  inicio       DATETIME                                       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado  DATETIME                                       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fin          DATETIME                                       NULL,
  KEY idx_despachos_modulo (modulo, id)
) ENGINE=InnoDB;
