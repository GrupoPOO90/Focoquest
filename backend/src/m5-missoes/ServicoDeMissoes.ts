// M5 — RN18, RN19, D22: sorteia missões, acompanha o progresso pelos eventos e publica MissaoConcluida.
import { diaDaSemana, diaLocal, inicioDoDia, segundaDaSemana, somarDias } from '../comum/datas.js';
import {
  BarramentoDeEventos,
  DiaCumprido,
  DiaVirou,
  Evento,
  FocoConcluido,
  MissaoConcluida,
  PausaIgnorada,
} from '../comum/eventos.js';
import { ConsultaDeHistorico, Relogio } from '../comum/interfaces.js';
import { CalculadoraDeDificuldade } from './CalculadoraDeDificuldade.js';
import {
  ModeloDeMissao,
  MODELOS_DIARIOS,
  MODELOS_SEMANAIS,
  recompensaPara,
  sortearModelos,
} from './CatalogoDeMissoes.js';
import {
  EstadoDaMissao,
  Missao,
  PeriodoDaMissao,
  RecompensaDaMissao,
  TipoDeMissao,
} from './Missao.js';
import { RepositorioDeMissoes } from './RepositorioDeMissoes.js';
import { criarMissao } from './TiposDeMissao.js';

// D22: a ConsultaDeHistorico não conta dias cumpridos; com missões na semana anterior,
// a missão semanal "sem estourar meta" parte de 6 dias e o fator ajusta (7, 6 ou 5).
const BASE_DE_DIAS_CUMPRIDOS = 6;

export interface SituacaoDaMissao {
  id: number;
  periodo: PeriodoDaMissao;
  tipo: TipoDeMissao;
  titulo: string;
  alvo: number;
  progresso: number;
  estado: EstadoDaMissao;
  recompensaXp: number;
  recompensaMoedas: number;
  inicio: Date;
  fim: Date;
}

export class ServicoDeMissoes {
  private readonly missoes: RepositorioDeMissoes;
  private readonly historico: ConsultaDeHistorico;
  private readonly calculadora: CalculadoraDeDificuldade;
  private readonly relogio: Relogio;
  private readonly barramento: BarramentoDeEventos;
  private readonly aleatorio: () => number; // Math.random no main.ts; fixa nos testes

  constructor(
    missoes: RepositorioDeMissoes,
    historico: ConsultaDeHistorico,
    calculadora: CalculadoraDeDificuldade,
    relogio: Relogio,
    barramento: BarramentoDeEventos,
    aleatorio: () => number,
  ) {
    this.missoes = missoes;
    this.historico = historico;
    this.calculadora = calculadora;
    this.relogio = relogio;
    this.barramento = barramento;
    this.aleatorio = aleatorio;
  }

  // RN18: na virada, expira as vencidas e sorteia 3 diárias (e 2 semanais se for segunda).
  aoVirarDia(evento: DiaVirou): void {
    const virada = inicioDoDia(evento.novoDia);
    for (const missao of this.missoes.vencidas(virada)) {
      const recompensa = missao.expirar(virada);
      this.missoes.salvar(missao);
      this.pagar(missao, recompensa);
    }
    const ehSegunda = diaDaSemana(virada) === 1;
    for (const usuarioId of this.missoes.usuariosComMissoes()) {
      this.sortearDiarias(usuarioId, evento.novoDia);
      if (ehSegunda) {
        this.sortearSemanais(usuarioId, evento.novoDia);
      }
    }
  }

  // RN18: FocoConcluido, DiaCumprido e PausaIgnorada atualizam as missões ativas naquele instante.
  aoReceber(evento: Evento): void {
    if (evento instanceof DiaVirou || evento instanceof MissaoConcluida) {
      return;
    }
    const instante = instanteDo(evento);
    for (const missao of this.missoes.ativasNoInstante(evento.usuarioId, instante)) {
      const recompensa = missao.registrar(evento);
      this.missoes.salvar(missao);
      this.pagar(missao, recompensa);
    }
  }

  // Para a demo não depender da virada do dia: sorteia as do período atual que faltarem.
  garantirMissoes(usuarioId: number): void {
    const hoje = diaLocal(this.relogio.agora());
    this.sortearDiarias(usuarioId, hoje);
    this.sortearSemanais(usuarioId, segundaDaSemana(hoje));
  }

  listar(usuarioId: number): { diarias: SituacaoDaMissao[]; semanais: SituacaoDaMissao[] } {
    this.garantirMissoes(usuarioId);
    const atuais = this.missoes.doPeriodoAtual(usuarioId, this.relogio.agora()).map(situacao);
    return {
      diarias: atuais.filter((missao) => missao.periodo === 'DIARIA'),
      semanais: atuais.filter((missao) => missao.periodo === 'SEMANAL'),
    };
  }

  private sortearDiarias(usuarioId: number, dia: string): void {
    if (!this.missoes.existeNoPeriodo(usuarioId, 'DIARIA', inicioDoDia(dia))) {
      const modelos = sortearModelos(MODELOS_DIARIOS, 3, this.aleatorio);
      this.criarMissoes(usuarioId, modelos, dia, somarDias(dia, 1));
    }
  }

  private sortearSemanais(usuarioId: number, segunda: string): void {
    if (!this.missoes.existeNoPeriodo(usuarioId, 'SEMANAL', inicioDoDia(segunda))) {
      const modelos = sortearModelos(MODELOS_SEMANAIS, 2, this.aleatorio);
      this.criarMissoes(usuarioId, modelos, segunda, somarDias(segunda, 7));
    }
  }

  // O prazo cobre o período inteiro: [00:00 do primeiro dia, 00:00 do dia seguinte ao último).
  private criarMissoes(
    usuarioId: number,
    modelos: ModeloDeMissao[],
    de: string,
    ate: string,
  ): void {
    const taxa = this.taxaDaSemanaAnterior(usuarioId, de);
    for (const modelo of modelos) {
      const alvo = this.calculadora.calcularAlvo(
        modelo,
        this.mediaPara(usuarioId, modelo, taxa),
        taxa,
      );
      const missao = criarMissao({
        id: 0,
        usuarioId,
        periodo: modelo.periodo,
        tipo: modelo.tipo,
        alvo,
        progresso: 0,
        recompensa: recompensaPara(modelo, alvo),
        inicio: inicioDoDia(de),
        fim: inicioDoDia(ate),
        estado: 'ATIVA',
      });
      this.missoes.inserir(missao);
    }
  }

  // RN19: média do usuário nos últimos 7 dias, na unidade de cada tipo de missão.
  // Sem histórico a média é 0 e a calculadora devolve o mínimo do tipo.
  private mediaPara(usuarioId: number, modelo: ModeloDeMissao, taxa: number | null): number {
    if (modelo.tipo === 'MINUTOS_FOCO') {
      const porDia = this.historico.mediaDeFocoPorDia(usuarioId, 7);
      return modelo.periodo === 'DIARIA' ? porDia : porDia * 7;
    }
    if (modelo.tipo === 'DIAS_SEM_ESTOURAR' && modelo.periodo === 'SEMANAL') {
      return taxa === null ? 0 : BASE_DE_DIAS_CUMPRIDOS;
    }
    return 1; // missões de sim/não
  }

  // RN19: fração das missões da semana anterior (segunda a domingo) que foram concluídas.
  private taxaDaSemanaAnterior(usuarioId: number, dia: string): number | null {
    const segunda = segundaDaSemana(dia);
    const resumo = this.missoes.resumoDoPeriodo(
      usuarioId,
      inicioDoDia(somarDias(segunda, -7)),
      inicioDoDia(segunda),
    );
    return resumo.total === 0 ? null : resumo.concluidas / resumo.total;
  }

  // RN18: quem paga é o SistemaDeRecompensa (M4), que assina MissaoConcluida.
  private pagar(missao: Missao, recompensa: RecompensaDaMissao | null): void {
    if (recompensa !== null) {
      this.barramento.publicar(
        new MissaoConcluida(missao.usuarioId, missao.id, recompensa.xp, recompensa.moedas),
      );
    }
  }
}

// Instante do evento: a missão conta o evento se o prazo dela contém esse instante.
// O DiaCumprido chega na virada, mas vale para o dia que foi cumprido.
function instanteDo(evento: FocoConcluido | PausaIgnorada | DiaCumprido): Date {
  if (evento instanceof FocoConcluido) {
    return evento.concluidoEm;
  }
  if (evento instanceof PausaIgnorada) {
    return evento.ocorridaEm;
  }
  return inicioDoDia(evento.dia);
}

function situacao(missao: Missao): SituacaoDaMissao {
  const d = missao.dados();
  return {
    id: d.id,
    periodo: d.periodo,
    tipo: d.tipo,
    titulo: missao.titulo(),
    alvo: d.alvo,
    progresso: d.progresso,
    estado: d.estado,
    recompensaXp: d.recompensa.xp,
    recompensaMoedas: d.recompensa.moedas,
    inicio: d.inicio,
    fim: d.fim,
  };
}
