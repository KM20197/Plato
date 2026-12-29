-- Migração 0005 — v1.1.1 (normalização segura de datas para ISO UTC com strftime)
-- Mantém o valor original se strftime não puder interpretar (nunca grava NULL).
UPDATE modulos
SET abre_em = COALESCE(strftime('%Y-%m-%dT%H:%M:%fZ', abre_em), abre_em)
WHERE abre_em IS NOT NULL AND abre_em != '';

UPDATE modulos
SET fecha_em = COALESCE(strftime('%Y-%m-%dT%H:%M:%fZ', fecha_em), fecha_em)
WHERE fecha_em IS NOT NULL AND fecha_em != '';
