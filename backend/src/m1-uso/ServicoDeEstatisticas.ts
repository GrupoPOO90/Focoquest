// M1 — RN03: estatísticas semanais de foco e minutos de uso por app.
import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { Relogio } from '../comum/interfaces.js';
import { RepositorioDeApps } from './RepositorioDeApps.js';
import { RepositorioDeHistorico } from './RepositorioDeHistorico.js';
import { RepositorioDeSessoesDeUso } from './RepositorioDeSessoesDeUso.js';
import { FocoDoDia, SemanaDeFoco } from './SemanaDeFoco.js';

export type Periodo = 'hoje' | 'semana';

export interface EstatisticaDaSemana {
  inicio: string; // primeiro dos 7 dias
  fim: string; // último dos 7 dias (hoje, na semana atual)
  dias: FocoDoDia[]; // sempre 7 posições
  total: number;
  totalAnterior: number;
  variacaoPercentual: number | null;
}

export interface UsoDoApp {
  appId: string;
  nome: string;
  minutos: number;
}

export class ServicoDeEstatisticas {
  private readonly historico: RepositorioDeHistorico;
  private readonly sessoes: RepositorioDeSessoesDeUso;
  private readonly apps: RepositorioDeApps;
  private readonly relogio: Relogio;

  constructor(
    historico: RepositorioDeHistorico,
    sessoes: RepositorioDeSessoesDeUso,
    apps: RepositorioDeApps,
    relogio: Relogio,
  ) {
    this.historico = historico;
    this.sessoes = sessoes;
    this.apps = apps;
    this.relogio = relogio;
  }

  // RN03 (decisão do P18): a "semana" são os 7 dias locais terminando hoje; semanasAtras = 1
  // são os 7 dias antes desses, e assim por diante. Assim a comparação vale em qualquer dia.
  semana(usuarioId: number, semanasAtras: number): EstatisticaDaSemana {
    const hoje = diaLocal(this.relogio.agora());
    const inicio = somarDias(hoje, -6 - 7 * semanasAtras);
    const semana = this.carregarSemana(usuarioId, inicio);
    const anterior = this.carregarSemana(usuarioId, somarDias(inicio, -7));
    return {
      inicio,
      fim: somarDias(inicio, 6),
      dias: semana.dias(),
      total: semana.total(),
      totalAnterior: anterior.total(),
      variacaoPercentual: semana.variacaoContra(anterior),
    };
  }

  // RN03: minutos de uso por app (hoje, ou os 7 dias até hoje), do maior para o menor.
  usoPorApp(usuarioId: number, periodo: Periodo): UsoDoApp[] {
    const agora = this.relogio.agora();
    const hoje = diaLocal(agora);
    const primeiroDia = periodo === 'hoje' ? hoje : somarDias(hoje, -6);
    const de = inicioDoDia(primeiroDia);
    const ate = inicioDoDia(somarDias(hoje, 1));

    const minutosPorApp: Map<string, number> = new Map();
    for (const sessao of this.sessoes.listarDoUsuarioNoPeriodo(usuarioId, de, ate)) {
      for (let dia = primeiroDia; dia <= hoje; dia = somarDias(dia, 1)) {
        const antes = minutosPorApp.get(sessao.appId) ?? 0;
        minutosPorApp.set(sessao.appId, antes + sessao.minutosNoDia(dia, agora));
      }
    }
    return this.ordenar(minutosPorApp);
  }

  private carregarSemana(usuarioId: number, primeiroDia: string): SemanaDeFoco {
    const semana = new SemanaDeFoco(primeiroDia);
    const de = inicioDoDia(primeiroDia);
    const ate = inicioDoDia(somarDias(primeiroDia, 7));
    for (const bloco of this.historico.blocosNoPeriodo(usuarioId, de, ate)) {
      semana.adicionar(bloco.concluidoEm, bloco.minutos);
    }
    return semana;
  }

  // Do maior para o menor; os minutos são arredondados para baixo só na resposta.
  private ordenar(minutosPorApp: Map<string, number>): UsoDoApp[] {
    const lista: UsoDoApp[] = [];
    for (const [appId, minutos] of minutosPorApp) {
      const app = this.apps.buscar(appId);
      lista.push({ appId, nome: app === null ? appId : app.nome, minutos });
    }
    lista.sort((a, b) => b.minutos - a.minutos);
    return lista.map((uso) => ({ ...uso, minutos: Math.floor(uso.minutos) }));
  }
}
