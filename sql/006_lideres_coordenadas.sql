-- =====================================================================
-- Agrega a `lideres` las coordenadas de su ubicación (latitud/longitud),
-- asignadas a mano arrastrando un pin en el mapa (Leaflet + OSM).
-- Ambas son opcionales (NULL = líder sin ubicar), así que no afectan a
-- versiones de la app que no las usan.
-- DECIMAL(9,6) da ~11 cm de precisión.
--
-- Igual que 003: el MySQL de producción no acepta "ADD COLUMN IF NOT
-- EXISTS", así que la idempotencia se logra con un procedimiento temporal
-- que revisa information_schema antes de agregar cada columna.
--
-- Ejecutar con el cliente `mysql` (sourceando el archivo completo, por
-- ejemplo `docker exec -i mysql mysql -u<user> -p<pass> < archivo.sql`).
-- Si se ejecuta con un driver que no entiende DELIMITER (mysql2 con
-- multipleStatements), quitar las líneas "DELIMITER" y los "$$".
-- =====================================================================

USE PIGP;

DELIMITER $$

DROP PROCEDURE IF EXISTS pigp_add_column_if_missing $$

CREATE PROCEDURE pigp_add_column_if_missing(
  IN p_table VARCHAR(64),
  IN p_column VARCHAR(64),
  IN p_ddl VARCHAR(500)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = p_table AND COLUMN_NAME = p_column
  ) THEN
    SET @ddl = p_ddl;
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END $$

DELIMITER ;

CALL pigp_add_column_if_missing(
  'lideres', 'latitud',
  'ALTER TABLE lideres ADD COLUMN latitud DECIMAL(9,6) NULL AFTER direccion'
);

CALL pigp_add_column_if_missing(
  'lideres', 'longitud',
  'ALTER TABLE lideres ADD COLUMN longitud DECIMAL(9,6) NULL AFTER latitud'
);

DROP PROCEDURE IF EXISTS pigp_add_column_if_missing;
