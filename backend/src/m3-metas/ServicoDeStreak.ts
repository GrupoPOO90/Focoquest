// M3 — RN10, D17: fecha cada dia que termina, grava os dias cumpridos e publica DiaCumprido.
import { diaLocal } from '../comum/datas.js';
import { BarramentoDeEventos, DiaCumprido, DiaVirou } from '../comum/eventos.js';
import { ConsultaDeUso, Relogio } from '../comum/interfaces.js';
import { RepositorioDeDiasCumpridos } from './RepositorioDeDiasCumpridos.js';
import { RepositorioDeLimites } from './RepositorioDeLimites.js';
import { Streak } from './Streak.js';

// Situação de hoje para a tela:
//   EM_ANDAMENTO: nenhuma meta em risco; EM_RISCO: algum app passou de 80% (AVISO);
//   NAO_CUMPRIDO: algum app já estourou, então hoje não vai contar; SEM_METAS: sem metas não há dia cumprido.
export type SituacaoDeHoje = 'EM_ANDAMENTO' | 'EM_RISCO' | 'NAO_CUMPRIDO' | 'SEM_METAS';

export interface ResumoDaStreak {
  atual: number;
  melhor: number;
  hoje: SituacaoDeHoje;
}

export class ServicoDeStreak {
  private readonly limites: RepositorioDeLimites;
  private readonly diasCumpridos: RepositorioDeDiasCumpridos;
  private readonly consultaDeUso: ConsultaDeUso;
  private readonly relogio: Relogio;
  private readonly barramento: BarramentoDeEventos;

  constructor(
    limites: RepositorioDeLimites,
    diasCumpridos: RepositorioDeDiasCumpridos,
    consultaDeUso: ConsultaDeUso,
    relogio: Relogio,
    barramento: BarramentoDeEventos,
  ) {
    this.limites = limites;
    this.diasCumpridos = diasCumpridos;
    this.consultaDeUso = consultaDeUso;
    this.relogio = relogio;
    this.barramento = barramento;
  }

  // RN10: o main.ts assina DiaVirou e chama este método. Avalia o dia que terminou para cada
  // usuário com metas; o bônus de XP fica com o M4, que ouve DiaCumprido.
  aoVirarDia(evento: DiaVirou): void {
    for (const usuarioId of this.limites.usuariosComMeta()) {
      if (!this.diaFoiCumprido(usuarioId, evento.diaEncerrado)) {
        continue;
      }
      // Se o mesmo dia chegar duas vezes, não grava nem publica de novo (o XP não dobra).
      if (!this.diasCumpridos.registrar(usuarioId, evento.diaEncerrado)) {
        continue;
      }
      // A streak é contada como estava no começo do novo dia.
      const streak = new Streak(this.diasCumpridos.listar(usuarioId), evento.novoDia);
      this.barramento.publicar(new DiaCumprido(usuarioId, evento.diaEncerrado, streak.atual()));
    }
  }

  consultar(usuarioId: number): ResumoDaStreak {
    const hoje = diaLocal(this.relogio.agora());
    const streak = new Streak(this.diasCumpridos.listar(usuarioId), hoje);
    return {
      atual: streak.atual(),
      melhor: streak.melhor(),
      hoje: this.situacaoDoDia(usuarioId, hoje),
    };
  }

  // D17: dia cumprido = tinha pelo menos uma meta e nenhum app com meta estourou no dia.
  private diaFoiCumprido(usuarioId: number, dia: string): boolean {
    const situacao = this.situacaoDoDia(usuarioId, dia);
    return situacao === 'EM_ANDAMENTO' || situacao === 'EM_RISCO';
  }

  private situacaoDoDia(usuarioId: number, dia: string): SituacaoDeHoje {
    const limites = this.limites.listarDoUsuario(usuarioId);
    if (limites.length === 0) {
      return 'SEM_METAS';
    }
    let algumEmAviso = false;
    for (const limite of limites) {
      const status = limite.status(this.consultaDeUso.minutosNoDia(usuarioId, limite.appId, dia));
      if (status === 'ESTOURADO') {
        return 'NAO_CUMPRIDO';
      }
      if (status === 'AVISO') {
        algumEmAviso = true;
      }
    }
    return algumEmAviso ? 'EM_RISCO' : 'EM_ANDAMENTO';
  }
}
