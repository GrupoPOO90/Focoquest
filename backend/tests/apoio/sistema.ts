// Apoio aos testes: liga os módulos do mesmo jeito que o main.ts, com banco em memória e relógio falso.
// Os testes de ponta a ponta usam isto para conferir o sistema inteiro pela API.
import { criarApp } from '../../src/app.js';
import { BarramentoDeEventos, DiaVirou, PausaIgnorada } from '../../src/comum/eventos.js';
import { AgendadorDiario } from '../../src/m1-uso/AgendadorDiario.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { ConsultaDeUsoPorSessoes } from '../../src/m1-uso/ConsultaDeUsoPorSessoes.js';
import { HistoricoPorConsultas } from '../../src/m1-uso/HistoricoPorConsultas.js';
import { RepositorioDeAlarmes } from '../../src/m1-uso/RepositorioDeAlarmes.js';
import { RepositorioDeHistorico } from '../../src/m1-uso/RepositorioDeHistorico.js';
import { ServicoDeAlarmes } from '../../src/m1-uso/ServicoDeAlarmes.js';
import { ServicoDeEstatisticas } from '../../src/m1-uso/ServicoDeEstatisticas.js';
import { RepositorioDeApps } from '../../src/m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from '../../src/m1-uso/RepositorioDeSessoesDeUso.js';
import { BloqueioPorQuantidade } from '../../src/m1-uso/BloqueioPorQuantidade.js';
import {
  criarRotasDeAlarmes,
  criarRotasDeEstatisticas,
  criarRotasDeUso,
} from '../../src/m1-uso/rotas.js';
import { ServicoDeUsoDeApps } from '../../src/m1-uso/ServicoDeUsoDeApps.js';
import { BloqueadorComposto } from '../../src/m2-bloqueio/BloqueadorComposto.js';
import { BloqueioParaNaoEssenciais } from '../../src/m2-bloqueio/BloqueioParaNaoEssenciais.js';
import { BloqueioComLiberacao } from '../../src/m2-bloqueio/BloqueioComLiberacao.js';
import { BloqueioPorAgenda } from '../../src/m2-bloqueio/BloqueioPorAgenda.js';
import { PausaConsciente } from '../../src/m2-bloqueio/PoliticaDeDesbloqueio.js';
import { RepositorioDePerfis } from '../../src/m2-bloqueio/RepositorioDePerfis.js';
import { RepositorioDeTentativas } from '../../src/m2-bloqueio/RepositorioDeTentativas.js';
import { criarRotasDePerfis, criarRotasDeTentativas } from '../../src/m2-bloqueio/rotas.js';
import { ServicoDePausaConsciente } from '../../src/m2-bloqueio/ServicoDePausaConsciente.js';
import { ServicoDePerfis } from '../../src/m2-bloqueio/ServicoDePerfis.js';
import { BloqueioPorFoco } from '../../src/m3-metas/BloqueioPorFoco.js';
import { BloqueioPorLimite } from '../../src/m3-metas/BloqueioPorLimite.js';
import { RepositorioDeDiasCumpridos } from '../../src/m3-metas/RepositorioDeDiasCumpridos.js';
import { RepositorioDeFoco } from '../../src/m3-metas/RepositorioDeFoco.js';
import { RepositorioDeLimites } from '../../src/m3-metas/RepositorioDeLimites.js';
import {
  criarRotasDeFoco,
  criarRotasDeMetas,
  criarRotasDeStreak,
} from '../../src/m3-metas/rotas.js';
import { ServicoDeFoco } from '../../src/m3-metas/ServicoDeFoco.js';
import { ServicoDeMetas } from '../../src/m3-metas/ServicoDeMetas.js';
import { ServicoDeStreak } from '../../src/m3-metas/ServicoDeStreak.js';
import {
  BonusDeBloco,
  BonusDeStreak,
  PerdaDeHp,
  RecompensaDeMissao,
  XpPorMinuto,
} from '../../src/m4-personagem/RegrasDeRecompensa.js';
import { RepositorioDeInventario } from '../../src/m4-personagem/RepositorioDeInventario.js';
import { RepositorioDeItens } from '../../src/m4-personagem/RepositorioDeItens.js';
import { ServicoDeLoja } from '../../src/m4-personagem/ServicoDeLoja.js';
import { RepositorioDePersonagens } from '../../src/m4-personagem/RepositorioDePersonagens.js';
import { criarRotasDeLoja, criarRotasDePersonagem } from '../../src/m4-personagem/rotas.js';
import { ServicoDePersonagem } from '../../src/m4-personagem/ServicoDePersonagem.js';
import { SistemaDeRecompensa } from '../../src/m4-personagem/SistemaDeRecompensa.js';
import { DificuldadeAdaptativa } from '../../src/m5-missoes/CalculadoraDeDificuldade.js';
import { RepositorioDeConquistas } from '../../src/m5-missoes/RepositorioDeConquistas.js';
import { ServicoDeConquistas } from '../../src/m5-missoes/ServicoDeConquistas.js';
import {
  DezHorasDeFoco,
  Guerreiro,
  PrimeiraMissao,
  PrimeiroFoco,
  SemanaSemPausaIgnorada,
  Streak7,
} from '../../src/m5-missoes/TiposDeConquista.js';
import { RepositorioDeMissoes } from '../../src/m5-missoes/RepositorioDeMissoes.js';
import { criarRotasDeConquistas, criarRotasDeMissoes } from '../../src/m5-missoes/rotas.js';
import { ServicoDeMissoes } from '../../src/m5-missoes/ServicoDeMissoes.js';
import { criarBancoDeTeste } from './banco.js';

// aleatorio: função de sorteio das missões; 0 sempre escolhe o primeiro modelo da lista.
export function montarSistema(inicioIso: string, aleatorio: () => number = () => 0) {
  const banco = criarBancoDeTeste();
  const relogio = new RelogioFalso(inicioIso);
  const barramento = new BarramentoDeEventos();
  const agendador = new AgendadorDiario(relogio, barramento);

  // M1 (repositórios)
  const repositorioDeApps = new RepositorioDeApps(banco);
  const repositorioDeSessoesDeUso = new RepositorioDeSessoesDeUso(banco);
  const consultaDeUso = new ConsultaDeUsoPorSessoes(repositorioDeSessoesDeUso, relogio);

  // M2
  const repositorioDePerfis = new RepositorioDePerfis(banco);
  const appsEssenciais = ['telefone', 'mensagens'];
  const servicoDePerfis = new ServicoDePerfis(repositorioDePerfis, relogio);
  const repositorioDeTentativas = new RepositorioDeTentativas(banco);
  const servicoDePausaConsciente = new ServicoDePausaConsciente(
    repositorioDeTentativas,
    relogio,
    barramento,
    new PausaConsciente(),
  );
  const repositorioDeLimites = new RepositorioDeLimites(banco);
  const bloqueioPorLimite = new BloqueioPorLimite(repositorioDeLimites, consultaDeUso);
  const bloqueioPorQuantidade = new BloqueioPorQuantidade(repositorioDeSessoesDeUso);
  const bloqueadorComposto = new BloqueadorComposto([
    bloqueioPorQuantidade,
    new BloqueioComLiberacao(
      new BloqueioParaNaoEssenciais(new BloqueioPorAgenda(repositorioDePerfis), appsEssenciais),
      repositorioDeTentativas,
    ),
    new BloqueioComLiberacao(bloqueioPorLimite, repositorioDeTentativas),
  ], []);

  // M1 (serviço de uso)
  const servicoDeUso = new ServicoDeUsoDeApps(
    repositorioDeApps,
    repositorioDeSessoesDeUso,
    relogio,
    bloqueadorComposto,
    servicoDePausaConsciente,
    bloqueadorComposto,
  );

  const repositorioDeHistorico = new RepositorioDeHistorico(banco);
  const servicoDeEstatisticas = new ServicoDeEstatisticas(
    repositorioDeHistorico,
    repositorioDeSessoesDeUso,
    repositorioDeApps,
    relogio,
  );
  const consultaDeHistorico = new HistoricoPorConsultas(repositorioDeHistorico, relogio);
  const servicoDeAlarmes = new ServicoDeAlarmes(
    new RepositorioDeAlarmes(banco),
    repositorioDeSessoesDeUso,
    repositorioDeApps,
    relogio,
  );

  // M3
  const servicoDeMetas = new ServicoDeMetas(repositorioDeLimites, consultaDeUso, relogio);
  const repositorioDeFoco = new RepositorioDeFoco(banco);
  bloqueadorComposto.adicionar(
    new BloqueioComLiberacao(
      new BloqueioParaNaoEssenciais(
        new BloqueioPorFoco(repositorioDeFoco, ['instagram', 'tiktok', 'youtube', 'x', 'jogo']),
        appsEssenciais,
      ),
      repositorioDeTentativas,
    ),
  );
  const servicoDeFoco = new ServicoDeFoco(repositorioDeFoco, relogio, barramento);
  barramento.assinar('PausaIgnorada', (evento) => {
    if (evento instanceof PausaIgnorada) {
      servicoDeFoco.aoIgnorarPausa(evento);
    }
  });

  const servicoDeStreak = new ServicoDeStreak(
    repositorioDeLimites,
    new RepositorioDeDiasCumpridos(banco),
    consultaDeUso,
    relogio,
    barramento,
  );
  barramento.assinar('DiaVirou', (evento) => {
    if (evento instanceof DiaVirou) {
      servicoDeStreak.aoVirarDia(evento);
    }
  });

  // M4
  // RN14, RN16: cada evento passa por todas as regras da lista.
  // Uma regra nova de recompensa entra só acrescentando uma classe nesta lista.
  const repositorioDePersonagens = new RepositorioDePersonagens(banco);
  const sistemaDeRecompensa = new SistemaDeRecompensa(repositorioDePersonagens, relogio, [
    new XpPorMinuto(),
    new BonusDeBloco(),
    new PerdaDeHp(),
    new BonusDeStreak(),
    new RecompensaDeMissao(),
  ]);
  barramento.assinar('FocoConcluido', (evento) => sistemaDeRecompensa.receber(evento));
  barramento.assinar('PausaIgnorada', (evento) => sistemaDeRecompensa.receber(evento));
  barramento.assinar('DiaCumprido', (evento) => sistemaDeRecompensa.receber(evento));
  barramento.assinar('MissaoConcluida', (evento) => sistemaDeRecompensa.receber(evento));
  // ATENÇÃO: as Conquistas (M5) precisam ser assinadas DEPOIS destas linhas. O barramento entrega
  // na ordem das assinaturas, então assim elas já enxergam o nível atualizado pela recompensa.
  const servicoDePersonagem = new ServicoDePersonagem(repositorioDePersonagens, relogio);
  // RN17: compra e poção gravam personagem e inventário numa transação só.
  const servicoDeLoja = new ServicoDeLoja(
    banco,
    new RepositorioDeItens(banco),
    new RepositorioDeInventario(banco),
    repositorioDePersonagens,
  );

  // M5
  // RN18, RN19: assinado DEPOIS do streak (M3). Na virada, o DiaCumprido do dia que fechou
  // chega antes de as missões vencerem, e ainda conta para elas.
  const repositorioDeMissoes = new RepositorioDeMissoes(banco);
  const servicoDeMissoes = new ServicoDeMissoes(
    repositorioDeMissoes,
    consultaDeHistorico,
    new DificuldadeAdaptativa(),
    relogio,
    barramento,
    aleatorio,
  );
  barramento.assinar('DiaVirou', (evento) => {
    if (evento instanceof DiaVirou) {
      servicoDeMissoes.aoVirarDia(evento);
    }
  });
  barramento.assinar('FocoConcluido', (evento) => servicoDeMissoes.aoReceber(evento));
  barramento.assinar('DiaCumprido', (evento) => servicoDeMissoes.aoReceber(evento));
  barramento.assinar('PausaIgnorada', (evento) => servicoDeMissoes.aoReceber(evento));
  // RN20: as conquistas são assinadas DEPOIS do SistemaDeRecompensa (M4) e das missões.
  // O barramento entrega na ordem das assinaturas: assim, quando a conquista confere o nível
  // (Guerreiro), o XP do mesmo evento já foi somado e salvo pelo M4.
  const servicoDeConquistas = new ServicoDeConquistas(
    new RepositorioDeConquistas(banco),
    repositorioDeMissoes,
    [
      new PrimeiroFoco(),
      new Streak7(),
      new DezHorasDeFoco(),
      new SemanaSemPausaIgnorada(),
      new PrimeiraMissao(),
      new Guerreiro(),
    ],
    consultaDeHistorico,
    servicoDePersonagem,
    relogio,
  );
  barramento.assinar('DiaVirou', (evento) => servicoDeConquistas.receber(evento));
  barramento.assinar('PausaIgnorada', (evento) => servicoDeConquistas.receber(evento));
  barramento.assinar('FocoConcluido', (evento) => servicoDeConquistas.receber(evento));
  barramento.assinar('DiaCumprido', (evento) => servicoDeConquistas.receber(evento));
  barramento.assinar('MissaoConcluida', (evento) => servicoDeConquistas.receber(evento));

  const app = criarApp([
    criarRotasDeUso(servicoDeUso),
    criarRotasDeEstatisticas(servicoDeEstatisticas),
    criarRotasDeAlarmes(servicoDeAlarmes),
    criarRotasDePerfis(servicoDePerfis),
    criarRotasDeTentativas(servicoDePausaConsciente),
    criarRotasDeMetas(servicoDeMetas),
    criarRotasDeFoco(servicoDeFoco),
    criarRotasDeStreak(servicoDeStreak),
    criarRotasDePersonagem(servicoDePersonagem),
    criarRotasDeLoja(servicoDeLoja),
    criarRotasDeMissoes(servicoDeMissoes),
    criarRotasDeConquistas(servicoDeConquistas),
  ]);

  return {
    banco,
    relogio,
    barramento,
    agendador,
    app,
    consultaDeUso,
    servicoDeUso,
    servicoDeEstatisticas,
    consultaDeHistorico,
    servicoDeAlarmes,
    servicoDePerfis,
    servicoDePausaConsciente,
    servicoDeMetas,
    servicoDeFoco,
    servicoDeStreak,
    repositorioDePersonagens,
    servicoDePersonagem,
    servicoDeLoja,
    servicoDeMissoes,
    servicoDeConquistas,
  };
}
