// O que toda aba recebe do App: hora simulada, recarga e avisos.
import { useEffect, useState } from 'react';
import type { Toast } from './componentes/Avisos';
import type { SituacaoDoApp } from './tipos';

export interface PropsDeTela {
  agora: number; // instante simulado, em ms
  versao: number; // muda quando os dados podem ter mudado
  recarregar: () => void;
  avisar: (texto: string, tipo: Toast['tipo']) => void;
  mostrarErro: (erro: unknown) => void;
  apps: SituacaoDoApp[];
}

// Carrega dados da API sempre que alguma dependência muda (em geral, a versão).
export function useDados<T>(
  carregar: () => Promise<T>,
  dependencias: unknown[],
  mostrarErro: (erro: unknown) => void,
): T | null {
  const [dados, setDados] = useState<T | null>(null);
  useEffect(() => {
    let cancelado = false;
    carregar()
      .then((novos) => {
        if (!cancelado) setDados(novos);
      })
      .catch(mostrarErro);
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);
  return dados;
}

// "2026-11-18" → "18/11".
export function diaCurto(dia: string): string {
  return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

// 135 → "2h 15min"; 40 → "40 min".
export function duracao(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
}
