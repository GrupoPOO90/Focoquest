// M1 — RN03, RN19: implementa ConsultaDeHistorico (usada pelo M5 na dificuldade adaptativa).
import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { ConsultaDeHistorico, Relogio } from '../comum/interfaces.js';
import { RepositorioDeHistorico } from './RepositorioDeHistorico.js';

export class HistoricoPorConsultas implements ConsultaDeHistorico {
  private readonly repositorio: RepositorioDeHistorico;
  private readonly relogio: Relogio;

  constructor(repositorio: RepositorioDeHistorico, relogio: Relogio) {
    this.repositorio = repositorio;
    this.relogio = relogio;
  }

  // Média dos últimos N dias completos (de ontem para trás); hoje ainda está em andamento.
  mediaDeFocoPorDia(usuarioId: number, ultimosDias: number): number {
    if (ultimosDias <= 0) {
      return 0;
    }
    const hoje = diaLocal(this.relogio.agora());
    const de = inicioDoDia(somarDias(hoje, -ultimosDias));
    const ate = inicioDoDia(hoje);
    let total = 0;
    for (const bloco of this.repositorio.blocosNoPeriodo(usuarioId, de, ate)) {
      total += bloco.minutos;
    }
    return total / ultimosDias;
  }

  totalDeMinutosDeFoco(usuarioId: number): number {
    return this.repositorio.totalDeMinutosDeFoco(usuarioId);
  }

  pausasIgnoradas(usuarioId: number, de: Date, ate: Date): number {
    return this.repositorio.contarPausasIgnoradas(usuarioId, de, ate);
  }
}
