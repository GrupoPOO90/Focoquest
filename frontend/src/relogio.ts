// Hora mostrada no celular. No modo demo, o backend tem um relógio adiantado: guardamos a
// diferença (deslocamento) entre ele e o relógio do navegador e somamos a cada leitura.
import { useEffect, useState } from 'react';

export function agoraSimulado(deslocamentoMs: number): number {
  return Date.now() + deslocamentoMs;
}

// Instante simulado atualizado a cada segundo.
export function useAgora(deslocamentoMs: number): number {
  const [agora, setAgora] = useState(() => agoraSimulado(deslocamentoMs));
  useEffect(() => {
    setAgora(agoraSimulado(deslocamentoMs));
    const id = setInterval(() => setAgora(agoraSimulado(deslocamentoMs)), 1000);
    return () => clearInterval(id);
  }, [deslocamentoMs]);
  return agora;
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
});

const formatoDia = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
});

export function horaLocal(instanteMs: number): string {
  return formatoHora.format(instanteMs);
}

export function diaLocal(instanteMs: number): string {
  return formatoDia.format(instanteMs);
}

// 75 s → "01:15"; 3700 s → "1:01:40".
export function cronometro(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  const resto = s % 60;
  const mmss = `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
  return horas > 0 ? `${horas}:${mmss}` : mmss;
}
