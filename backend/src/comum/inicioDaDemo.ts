// Comum — DEMO_INICIO: o instante em que a demo começa, igual para o seed e para o relógio de demo.
// Assim a apresentação não depende da hora real em que ela acontece.
import { diaDaSemana, diaLocal, horaLocal, inicioDoDia } from './datas.js';

export const DEMO_INICIO_PADRAO = '08:50';

const MS_POR_MINUTO = 60 * 1000;
const SO_HORARIO = /^(\d{2}):(\d{2})$/;
const DATA_E_HORARIO = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;

// 'HH:MM' → esse horário (local) no dia de hoje; 'AAAA-MM-DDTHH:MM' → essa data e hora locais.
// "agoraReal" é a hora do sistema, usada só para saber qual é o dia de hoje.
export function lerInicioDaDemo(texto: string | undefined, agoraReal: Date): Date {
  const valor = texto === undefined || texto.trim() === '' ? DEMO_INICIO_PADRAO : texto.trim();
  const soHorario = SO_HORARIO.exec(valor);
  if (soHorario) {
    return instanteLocal(diaLocal(agoraReal), soHorario[1], soHorario[2], valor);
  }
  const completo = DATA_E_HORARIO.exec(valor);
  if (completo) {
    return instanteLocal(completo[1], completo[2], completo[3], valor);
  }
  throw new Error(`DEMO_INICIO inválido: '${valor}'. Use 'HH:MM' ou 'AAAA-MM-DDTHH:MM'.`);
}

// Para as mensagens do terminal: '2026-11-30 08:50' (hora local).
export function textoDoInicio(inicio: Date): string {
  return `${diaLocal(inicio)} ${horaLocal(inicio)}`;
}

// O perfil Estudo do seed só bloqueia de segunda a sexta: no fim de semana o roteiro não funciona.
export function avisoDeFimDeSemana(inicio: Date): string | null {
  const semana = diaDaSemana(inicio);
  if (semana !== 0 && semana !== 6) {
    return null;
  }
  return (
    `ATENÇÃO: DEMO_INICIO cai num ${semana === 0 ? 'domingo' : 'sábado'} (${diaLocal(inicio)}). ` +
    'O perfil Estudo só bloqueia de segunda a sexta, então o roteiro da apresentação não funciona. ' +
    "Use uma data de dia útil, por exemplo DEMO_INICIO='2026-11-30T08:50'."
  );
}

function instanteLocal(dia: string, horas: string, minutos: string, original: string): Date {
  const h = Number(horas);
  const m = Number(minutos);
  if (h > 23 || m > 59 || Number.isNaN(Date.parse(dia + 'T00:00:00Z'))) {
    throw new Error(`DEMO_INICIO inválido: '${original}'. Use 'HH:MM' ou 'AAAA-MM-DDTHH:MM'.`);
  }
  return new Date(inicioDoDia(dia).getTime() + (h * 60 + m) * MS_POR_MINUTO);
}
