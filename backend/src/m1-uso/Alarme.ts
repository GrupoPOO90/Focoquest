// M1 — RN04, D23: alarme de um app num horário; toca uma vez por dia local, a partir do horário.
import { diaLocal, horaLocal } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';

export interface DadosDoAlarme {
  id: number;
  appId: string;
  horario: string; // 'HH:MM' local
  ativo: boolean;
  ultimoDisparo: Date | null;
}

export class Alarme {
  readonly id: number; // 0 enquanto não foi gravado
  readonly usuarioId: number;
  readonly appId: string;
  private horario: string;
  private ativo: boolean;
  private ultimoDisparo: Date | null;

  constructor(
    id: number,
    usuarioId: number,
    appId: string,
    horario: string,
    ativo: boolean,
    ultimoDisparo: Date | null,
  ) {
    validarHorario(horario);
    this.id = id;
    this.usuarioId = usuarioId;
    this.appId = appId;
    this.horario = horario;
    this.ativo = ativo;
    this.ultimoDisparo = ultimoDisparo;
  }

  static criar(usuarioId: number, appId: string, horario: string): Alarme {
    return new Alarme(0, usuarioId, appId, horario, true, null);
  }

  mudarHorario(horario: string): void {
    validarHorario(horario);
    this.horario = horario;
  }

  definirAtivo(ativo: boolean): void {
    this.ativo = ativo;
  }

  // RN04: ativo, já passou do horário hoje e ainda não tocou neste dia local.
  // 'HH:MM' com dois dígitos pode ser comparado como texto.
  deveTocar(agora: Date): boolean {
    if (!this.ativo || horaLocal(agora) < this.horario) {
      return false;
    }
    return this.ultimoDisparo === null || diaLocal(this.ultimoDisparo) !== diaLocal(agora);
  }

  registrarDisparo(agora: Date): void {
    this.ultimoDisparo = agora;
  }

  dados(): DadosDoAlarme {
    return {
      id: this.id,
      appId: this.appId,
      horario: this.horario,
      ativo: this.ativo,
      ultimoDisparo: this.ultimoDisparo,
    };
  }
}

// 'HH:MM' de 00:00 a 23:59; senão HORARIO_INVALIDO.
function validarHorario(horario: string): void {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) {
    throw new ErroDeDominio('HORARIO_INVALIDO', `Horário inválido: "${horario}". Use HH:MM.`);
  }
}
