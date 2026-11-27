// M5 — RN20: as conquistas do jogo, uma classe para cada.
import { diaDaSemana, inicioDoDia, somarDias } from '../comum/datas.js';
import { DiaCumprido, DiaVirou, FocoConcluido, MissaoConcluida } from '../comum/eventos.js';
import { Conquista, ContextoDaConquista } from './Conquista.js';

export class PrimeiroFoco extends Conquista {
  constructor() {
    super('PRIMEIRO_FOCO', 'Primeiro foco', 'Concluir o primeiro bloco de foco.');
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    return contexto.evento instanceof FocoConcluido;
  }
}

export class Streak7 extends Conquista {
  constructor() {
    super('STREAK_7', 'Streak de 7', 'Cumprir as metas 7 dias seguidos.');
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    return contexto.evento instanceof DiaCumprido && contexto.evento.streakAtual >= 7;
  }
}

export class DezHorasDeFoco extends Conquista {
  constructor() {
    super('DEZ_HORAS_DE_FOCO', '10 h de foco', 'Somar 600 minutos de foco concluído.');
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    return (
      contexto.evento instanceof FocoConcluido &&
      contexto.historico.totalDeMinutosDeFoco(contexto.usuarioId) >= 600
    );
  }
}

// Avaliada na virada para segunda: a semana que acabou (seg a dom) não teve pausa ignorada.
export class SemanaSemPausaIgnorada extends Conquista {
  constructor() {
    super(
      'SEMANA_SEM_PAUSA_IGNORADA',
      'Semana sem ignorar pausa',
      'Passar uma semana inteira (segunda a domingo) sem ignorar a pausa consciente.',
    );
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    const evento = contexto.evento;
    if (!(evento instanceof DiaVirou) || diaDaSemana(inicioDoDia(evento.novoDia)) !== 1) {
      return false;
    }
    const de = inicioDoDia(somarDias(evento.novoDia, -7));
    const ate = inicioDoDia(evento.novoDia);
    return contexto.historico.pausasIgnoradas(contexto.usuarioId, de, ate) === 0;
  }
}

export class PrimeiraMissao extends Conquista {
  constructor() {
    super('PRIMEIRA_MISSAO', 'Primeira missão', 'Concluir a primeira missão.');
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    return contexto.evento instanceof MissaoConcluida;
  }
}

// RN15: o nível já vem atualizado porque as conquistas são assinadas depois das recompensas.
export class Guerreiro extends Conquista {
  constructor() {
    super('GUERREIRO', 'Guerreiro', 'Chegar ao nível 5.');
  }

  foiAlcancada(contexto: ContextoDaConquista): boolean {
    return contexto.personagem.nivel(contexto.usuarioId) >= 5;
  }
}
