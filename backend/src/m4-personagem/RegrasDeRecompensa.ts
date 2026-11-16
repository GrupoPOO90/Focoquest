// M4 — RN14, RN16: regras de recompensa. Cada uma cuida de um tipo de evento e ignora os outros.
import {
  DiaCumprido,
  Evento,
  FocoConcluido,
  MissaoConcluida,
  PausaIgnorada,
} from '../comum/eventos.js';
import { Personagem } from './Personagem.js';

// Polimorfismo: o SistemaDeRecompensa chama aplicar em todas, sem saber qual é qual.
export interface RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem, agora: Date): void;
}

// RN14: +1 XP por minuto de foco concluído.
export class XpPorMinuto implements RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem, agora: Date): void {
    if (evento instanceof FocoConcluido) {
      personagem.ganharXp(evento.minutos, agora);
    }
  }
}

// RN14, RN16: +10 XP, +5 HP e +5 moedas por bloco de foco concluído.
export class BonusDeBloco implements RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem, agora: Date): void {
    if (evento instanceof FocoConcluido) {
      personagem.ganharXp(10, agora);
      personagem.recuperarHp(5);
      personagem.ganharMoedas(5);
    }
  }
}

// RN16: −10 HP por pausa consciente ignorada.
export class PerdaDeHp implements RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem): void {
    if (evento instanceof PausaIgnorada) {
      personagem.perderHp(10);
    }
  }
}

// RN10, RN16: dia cumprido rende +5 × streak XP (no máximo 50) e +10 HP.
export class BonusDeStreak implements RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem, agora: Date): void {
    if (evento instanceof DiaCumprido) {
      personagem.ganharXp(Math.min(5 * evento.streakAtual, 50), agora);
      personagem.recuperarHp(10);
    }
  }
}

// RN14: a missão concluída rende o XP e as moedas que ela promete.
export class RecompensaDeMissao implements RegraDeRecompensa {
  aplicar(evento: Evento, personagem: Personagem, agora: Date): void {
    if (evento instanceof MissaoConcluida) {
      personagem.ganharXp(evento.recompensaXp, agora);
      personagem.ganharMoedas(evento.recompensaMoedas);
    }
  }
}
