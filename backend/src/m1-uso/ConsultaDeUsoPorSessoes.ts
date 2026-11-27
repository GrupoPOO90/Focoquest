// M1 — RN02: implementa ConsultaDeUso (usada pelo M3 na meta diária) somando as sessões do dia.
import { inicioDoDia, somarDias } from '../comum/datas.js';
import { ConsultaDeUso, Relogio } from '../comum/interfaces.js';
import { RepositorioDeSessoesDeUso } from './RepositorioDeSessoesDeUso.js';

export class ConsultaDeUsoPorSessoes implements ConsultaDeUso {
  private readonly sessoes: RepositorioDeSessoesDeUso;
  private readonly relogio: Relogio;

  constructor(sessoes: RepositorioDeSessoesDeUso, relogio: Relogio) {
    this.sessoes = sessoes;
    this.relogio = relogio;
  }

  // Minutos do app no dia local; a sessão aberta conta até agora.
  minutosNoDia(usuarioId: number, appId: string, dia: string): number {
    const de = inicioDoDia(dia);
    const ate = inicioDoDia(somarDias(dia, 1));
    const agora = this.relogio.agora();
    let total = 0;
    for (const sessao of this.sessoes.listarDoAppNoPeriodo(usuarioId, appId, de, ate)) {
      total += sessao.minutosNoDia(dia, agora);
    }
    return total;
  }
}
