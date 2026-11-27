// Comum — RN02: dia e hora locais em America/Sao_Paulo; o dia vira às 00:00.
// Um "dia" é sempre um texto 'YYYY-MM-DD' no horário local; um "instante" é um Date.

const FUSO = 'America/Sao_Paulo';
const MS_POR_MINUTO = 60 * 1000;

// Formatador que quebra um instante em ano, mês, dia, hora... no fuso de São Paulo.
const formatador = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

interface PartesLocais {
  ano: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
  segundo: number;
}

export interface MinutosDoDia {
  dia: string;
  minutos: number;
}

function partesLocais(instante: Date): PartesLocais {
  const partes = formatador.formatToParts(instante);
  function valor(tipo: string): number {
    const parte = partes.find((p) => p.type === tipo);
    return Number(parte?.value);
  }
  return {
    ano: valor('year'),
    mes: valor('month'),
    dia: valor('day'),
    hora: valor('hour'),
    minuto: valor('minute'),
    segundo: valor('second'),
  };
}

function doisDigitos(numero: number): string {
  return String(numero).padStart(2, '0');
}

// Dia local do instante, ex.: '2026-11-15'.
export function diaLocal(instante: Date): string {
  const p = partesLocais(instante);
  return `${p.ano}-${doisDigitos(p.mes)}-${doisDigitos(p.dia)}`;
}

// Hora local do instante, ex.: '23:50'.
export function horaLocal(instante: Date): string {
  const p = partesLocais(instante);
  return `${doisDigitos(p.hora)}:${doisDigitos(p.minuto)}`;
}

// Dia da semana local do instante: 0 = domingo, 1 = segunda ... 6 = sábado.
export function diaDaSemana(instante: Date): number {
  // O dia do calendário não depende de fuso, então dá para lê-lo em UTC.
  return new Date(diaLocal(instante) + 'T00:00:00Z').getUTCDay();
}

// Instante em que o dia local começa (00:00 em São Paulo).
export function inicioDoDia(dia: string): Date {
  const meiaNoiteUtc = new Date(dia + 'T00:00:00Z');
  // Quanto o relógio local está à frente do UTC (em São Paulo, −3 h).
  const p = partesLocais(meiaNoiteUtc);
  const localComoUtc = Date.UTC(p.ano, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo);
  const diferencaMs = localComoUtc - meiaNoiteUtc.getTime();
  return new Date(meiaNoiteUtc.getTime() - diferencaMs);
}

// Soma n dias (n pode ser negativo) a um dia, ex.: somarDias('2026-11-30', 1) → '2026-12-01'.
export function somarDias(dia: string, n: number): string {
  const data = new Date(dia + 'T00:00:00Z');
  data.setUTCDate(data.getUTCDate() + n);
  return data.toISOString().slice(0, 10);
}

// Segunda-feira da semana do dia. A semana vai de segunda a domingo.
export function segundaDaSemana(dia: string): string {
  const semana = diaDaSemana(inicioDoDia(dia));
  const diasDesdeSegunda = semana === 0 ? 6 : semana - 1;
  return somarDias(dia, -diasDesdeSegunda);
}

// RN02: divide o intervalo [inicio, fim) entre os dias locais que ele toca.
// Ex.: de 23:50 a 00:20 → 10 minutos num dia e 20 no seguinte.
// Os minutos não são arredondados: quem soma decide como arredondar.
export function minutosPorDia(inicio: Date, fim: Date): MinutosDoDia[] {
  const resultado: MinutosDoDia[] = [];
  let atual = inicio;
  while (atual < fim) {
    const dia = diaLocal(atual);
    const inicioDoProximoDia = inicioDoDia(somarDias(dia, 1));
    const corte = fim < inicioDoProximoDia ? fim : inicioDoProximoDia;
    resultado.push({ dia, minutos: (corte.getTime() - atual.getTime()) / MS_POR_MINUTO });
    atual = corte;
  }
  return resultado;
}
