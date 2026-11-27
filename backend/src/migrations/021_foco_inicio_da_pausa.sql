-- M3 (Vitória) — RN11: guarda quando a pausa começou, para calcular o fim previsto da pausa
-- (o bloco pode ser concluído um pouco depois dos 25 minutos).
ALTER TABLE sessoes_foco ADD COLUMN pausa_inicio TEXT;
