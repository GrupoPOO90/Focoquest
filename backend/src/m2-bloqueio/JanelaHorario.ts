// M2 — RN05: faixa de horário [início, fim) em 'HH:MM', que pode cruzar a meia-noite.
import { diaLocal, horaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';

const MS_POR_MINUTO = 60 * 1000;

// 'HH:MM' → minutos desde 00:00 (ex.: '07:30' → 450). Lança HORARIO_INVALIDO se o texto for inválido.
function paraMinutos(horario: string): number {
  const partes = /^(\d{2}):(\d{2})$/.exec(horario);
  if (partes === null) {
    throw new ErroDeDominio('HORARIO_INVALIDO', `Horário inválido: "${horario}". Use HH:MM.`);
  }
  const horas = Number(partes[1]);
  const minutos = Number(partes[2]);
  if (horas > 23 || minutos > 59) {
    throw new ErroDeDominio('HORARIO_INVALIDO', `Horário inválido: "${horario}". Use HH:MM.`);
  }
  return horas * 60 + minutos;
}

export class JanelaHorario {
  readonly inicio: string;
  readonly fim: string;
  private readonly minutoInicio: number;
  private readonly minutoFim: number;

  constructor(inicio: string, fim: string) {
    this.minutoInicio = paraMinutos(inicio);
    this.minutoFim = fim === '24:00' ? 24 * 60 : paraMinutos(fim);
    if (this.minutoInicio === this.minutoFim) {
      throw new ErroDeDominio('HORARIO_INVALIDO', 'O início e o fim não podem ser iguais.');
    }
    this.inicio = inicio;
    this.fim = fim;
  }

  // Ex.: 23:00–07:00.
  cruzaMeiaNoite(): boolean {
    return this.minutoFim < this.minutoInicio;
  }

  contem(instante: Date): boolean {
    return this.diaDeInicio(instante) !== null;
  }

  // RN05: dia local em que começou a janela que contém o instante, ou null se estiver fora.
  // Numa janela 23:00–07:00, as 02:00 de terça pertencem à janela que começou na segunda.
  diaDeInicio(instante: Date): string | null {
    const [horas, minutos] = horaLocal(instante).split(':');
    const minutoDoDia = Number(horas) * 60 + Number(minutos);
    const hoje = diaLocal(instante);

    if (!this.cruzaMeiaNoite()) {
      const dentro = minutoDoDia >= this.minutoInicio && minutoDoDia < this.minutoFim;
      return dentro ? hoje : null;
    }
    if (minutoDoDia >= this.minutoInicio) {
      return hoje; // parte da noite: começou hoje
    }
    if (minutoDoDia < this.minutoFim) {
      return somarDias(hoje, -1); // parte da madrugada: começou ontem
    }
    return null;
  }

  // Instante em que termina a janela que começou no dia informado.
  fimDaJanela(diaDeInicio: string): Date {
    const diaDoFim = this.cruzaMeiaNoite() ? somarDias(diaDeInicio, 1) : diaDeInicio;
    return new Date(inicioDoDia(diaDoFim).getTime() + this.minutoFim * MS_POR_MINUTO);
  }
}
