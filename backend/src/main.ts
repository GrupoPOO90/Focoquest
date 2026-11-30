// Ponto de entrada da API. Este é o ÚNICO arquivo que cria objetos concretos (com new) e os liga:
// banco, relógio, barramento, repositórios, serviços e rotas. Os outros arquivos recebem tudo pelo
// construtor, por isso os módulos não se conhecem e os testes podem trocar peças (ex.: RelogioFalso).
//
// ORDEM DAS ASSINATURAS DE EVENTOS. O barramento entrega cada evento na hora, na ordem em que as
// assinaturas foram feitas neste arquivo. Por isso a ordem abaixo faz parte das regras:
//   1. Foco (M3)         PausaIgnorada: interrompe o Pomodoro em andamento (RN12).
//   2. Streak (M3)       DiaVirou: fecha o dia e publica DiaCumprido ainda dentro da virada (RN10).
//   3. Recompensa (M4)   FocoConcluido, PausaIgnorada, DiaCumprido, MissaoConcluida: XP, HP, moedas.
//   4. Missões (M5)      DiaVirou, FocoConcluido, DiaCumprido, PausaIgnorada (RN18, RN19).
//                        Vêm depois do Streak: o DiaCumprido do dia que fechou chega antes de as
//                        missões daquele dia vencerem, e ainda conta para elas.
//   5. Conquistas (M5)   todos os eventos (RN20). Vêm por último: quando conferem o nível
//                        (Guerreiro), o XP do mesmo evento já foi somado e salvo pelo M4.
import { Router } from 'express';
import { criarApp } from './app.js';
import { abrirBanco, CAMINHO_PADRAO } from './comum/banco.js';
import { BarramentoDeEventos, DiaVirou, PausaIgnorada } from './comum/eventos.js';
import { Relogio } from './comum/interfaces.js';
import { avisoDeFimDeSemana, lerInicioDaDemo, textoDoInicio } from './comum/inicioDaDemo.js';
import { RelogioAcelerado, RelogioSistema } from './comum/relogio.js';
import { criarRotasDemo } from './comum/rotasDemo.js';
import { AgendadorDiario } from './m1-uso/AgendadorDiario.js';
import { ConsultaDeUsoPorSessoes } from './m1-uso/ConsultaDeUsoPorSessoes.js';
import { HistoricoPorConsultas } from './m1-uso/HistoricoPorConsultas.js';
import { RepositorioDeAlarmes } from './m1-uso/RepositorioDeAlarmes.js';
import { RepositorioDeHistorico } from './m1-uso/RepositorioDeHistorico.js';
import { ServicoDeAlarmes } from './m1-uso/ServicoDeAlarmes.js';
import { ServicoDeEstatisticas } from './m1-uso/ServicoDeEstatisticas.js';
import { RepositorioDeApps } from './m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from './m1-uso/RepositorioDeSessoesDeUso.js';
import { BloqueioPorQuantidade } from './m1-uso/BloqueioPorQuantidade.js';
import { criarRotasDeAlarmes, criarRotasDeEstatisticas, criarRotasDeUso } from './m1-uso/rotas.js';
import { ServicoDeUsoDeApps } from './m1-uso/ServicoDeUsoDeApps.js';
import { BloqueadorComposto } from './m2-bloqueio/BloqueadorComposto.js';
import { BloqueioParaNaoEssenciais } from './m2-bloqueio/BloqueioParaNaoEssenciais.js';
import { BloqueioComLiberacao } from './m2-bloqueio/BloqueioComLiberacao.js';
import { BloqueioPorAgenda } from './m2-bloqueio/BloqueioPorAgenda.js';
import { PausaConsciente } from './m2-bloqueio/PoliticaDeDesbloqueio.js';
import { RepositorioDeTentativas } from './m2-bloqueio/RepositorioDeTentativas.js';
import { RepositorioDePerfis } from './m2-bloqueio/RepositorioDePerfis.js';
import { criarRotasDePerfis, criarRotasDeTentativas } from './m2-bloqueio/rotas.js';
import { ServicoDePausaConsciente } from './m2-bloqueio/ServicoDePausaConsciente.js';
import { ServicoDePerfis } from './m2-bloqueio/ServicoDePerfis.js';
import { BloqueioPorFoco } from './m3-metas/BloqueioPorFoco.js';
import { BloqueioPorLimite } from './m3-metas/BloqueioPorLimite.js';
import { RepositorioDeDiasCumpridos } from './m3-metas/RepositorioDeDiasCumpridos.js';
import { RepositorioDeFoco } from './m3-metas/RepositorioDeFoco.js';
import { RepositorioDeLimites } from './m3-metas/RepositorioDeLimites.js';
import { criarRotasDeFoco, criarRotasDeMetas, criarRotasDeStreak } from './m3-metas/rotas.js';
import { ServicoDeFoco } from './m3-metas/ServicoDeFoco.js';
import { ServicoDeMetas } from './m3-metas/ServicoDeMetas.js';
import { ServicoDeStreak } from './m3-metas/ServicoDeStreak.js';
import {
  BonusDeBloco,
  BonusDeStreak,
  PerdaDeHp,
  RecompensaDeMissao,
  XpPorMinuto,
} from './m4-personagem/RegrasDeRecompensa.js';
import { RepositorioDeInventario } from './m4-personagem/RepositorioDeInventario.js';
import { RepositorioDeItens } from './m4-personagem/RepositorioDeItens.js';
import { ServicoDeLoja } from './m4-personagem/ServicoDeLoja.js';
import { RepositorioDePersonagens } from './m4-personagem/RepositorioDePersonagens.js';
import { criarRotasDeLoja, criarRotasDePersonagem } from './m4-personagem/rotas.js';
import { ServicoDePersonagem } from './m4-personagem/ServicoDePersonagem.js';
import { SistemaDeRecompensa } from './m4-personagem/SistemaDeRecompensa.js';
import { DificuldadeAdaptativa } from './m5-missoes/CalculadoraDeDificuldade.js';
import { RepositorioDeConquistas } from './m5-missoes/RepositorioDeConquistas.js';
import { ServicoDeConquistas } from './m5-missoes/ServicoDeConquistas.js';
import {
  DezHorasDeFoco,
  Guerreiro,
  PrimeiraMissao,
  PrimeiroFoco,
  SemanaSemPausaIgnorada,
  Streak7,
} from './m5-missoes/TiposDeConquista.js';
import { RepositorioDeMissoes } from './m5-missoes/RepositorioDeMissoes.js';
import { criarRotasDeConquistas, criarRotasDeMissoes } from './m5-missoes/rotas.js';
import { ServicoDeMissoes } from './m5-missoes/ServicoDeMissoes.js';
import { rodarSeed } from './seed.js';

// ---------- Configuração (variáveis de ambiente) ----------
const porta = Number(process.env.PORT ?? 3333);
const caminhoDoBanco = process.env.DB_PATH ?? CAMINHO_PADRAO;
const demo = process.env.DEMO === 'true';

// ---------- Peças comuns ----------
const banco = abrirBanco(caminhoDoBanco);
// Na demo, o relógio começa em DEMO_INICIO (padrão 08:50 de hoje), o mesmo instante usado pelo seed.
const inicioDaDemo = lerInicioDaDemo(process.env.DEMO_INICIO, new RelogioSistema().agora());
const relogioDemo = new RelogioAcelerado(inicioDaDemo);
const relogio: Relogio = demo ? relogioDemo : new RelogioSistema();
const avisoDaDemo = demo ? avisoDeFimDeSemana(inicioDaDemo) : null;

// A primeira execução de `npm run dev` também precisa dos dados que o usuário fixo usa.
// Só inicializa um banco sem usuários; bancos existentes nunca são apagados nem resemeados.
const bancoSemUsuarios = banco.prepare('SELECT 1 FROM usuarios LIMIT 1').get() === undefined;
if (bancoSemUsuarios) {
  rodarSeed(banco, relogio.agora());
  console.log('Banco vazio inicializado com os dados do FocoQuest.');
}

const barramento = new BarramentoDeEventos();
const agendador = new AgendadorDiario(relogio, barramento);
const rotas: Router[] = [];

// ---------- M1 — Lucas: repositórios de apps e de uso ----------
const repositorioDeApps = new RepositorioDeApps(banco);
const repositorioDeSessoesDeUso = new RepositorioDeSessoesDeUso(banco);
// ConsultaDeUso: o M3 recebe pela interface para calcular a meta diária.
const consultaDeUso = new ConsultaDeUsoPorSessoes(repositorioDeSessoesDeUso, relogio);

// ---------- M2 — Rafael: perfis de bloqueio e pausa consciente ----------
const repositorioDePerfis = new RepositorioDePerfis(banco);
// Agenda e foco não restringem os apps essenciais do catálogo.
const appsEssenciais = repositorioDeApps
  .listar()
  .filter((app) => app.ehEssencial())
  .map((app) => app.id);
const servicoDePerfis = new ServicoDePerfis(repositorioDePerfis, relogio);
rotas.push(criarRotasDePerfis(servicoDePerfis));
// RN08: pausa consciente. A liberação não contorna o limite de aberturas.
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
// A contagem não é contornada pela liberação; agenda e limite de tempo são.
const bloqueadorComposto = new BloqueadorComposto([
  bloqueioPorQuantidade,
  new BloqueioComLiberacao(
    new BloqueioParaNaoEssenciais(new BloqueioPorAgenda(repositorioDePerfis), appsEssenciais),
    repositorioDeTentativas,
  ),
  new BloqueioComLiberacao(bloqueioPorLimite, repositorioDeTentativas),
], []);
rotas.push(criarRotasDeTentativas(servicoDePausaConsciente));

// ---------- M1 — Lucas: uso de apps (depois do M2, porque pergunta ao bloqueador) ----------
const servicoDeUso = new ServicoDeUsoDeApps(
  repositorioDeApps,
  repositorioDeSessoesDeUso,
  relogio,
  bloqueadorComposto,
  servicoDePausaConsciente,
  bloqueadorComposto,
);
rotas.push(criarRotasDeUso(servicoDeUso));

// RN03: estatísticas. A ConsultaDeHistorico também é usada pelas missões e conquistas do M5.
const repositorioDeHistorico = new RepositorioDeHistorico(banco);
const servicoDeEstatisticas = new ServicoDeEstatisticas(
  repositorioDeHistorico,
  repositorioDeSessoesDeUso,
  repositorioDeApps,
  relogio,
);
rotas.push(criarRotasDeEstatisticas(servicoDeEstatisticas));
const consultaDeHistorico = new HistoricoPorConsultas(repositorioDeHistorico, relogio);
// RN04: alarmes nos horários de pico (o frontend consulta /alarmes/pendentes).
const servicoDeAlarmes = new ServicoDeAlarmes(
  new RepositorioDeAlarmes(banco),
  repositorioDeSessoesDeUso,
  repositorioDeApps,
  relogio,
);
rotas.push(criarRotasDeAlarmes(servicoDeAlarmes));

// ---------- M3 — Vitória: metas diárias, tempo de foco e streak ----------
// RN09: o limite diário já foi incluído no composto acima.
const servicoDeMetas = new ServicoDeMetas(repositorioDeLimites, consultaDeUso, relogio);
rotas.push(criarRotasDeMetas(servicoDeMetas));
// RN11: durante o FOCO, os apps de distração ficam bloqueados.
const repositorioDeFoco = new RepositorioDeFoco(banco);
bloqueadorComposto.adicionar(
  new BloqueioComLiberacao(
    new BloqueioParaNaoEssenciais(new BloqueioPorFoco(
      repositorioDeFoco,
      (appId) => repositorioDeApps.buscar(appId)?.categoria === 'DISTRACAO',
    ), appsEssenciais),
    repositorioDeTentativas,
  ),
);
const servicoDeFoco = new ServicoDeFoco(repositorioDeFoco, relogio, barramento);
// RN12: pausa consciente ignorada durante o FOCO interrompe a sessão.
barramento.assinar('PausaIgnorada', (evento) => {
  if (evento instanceof PausaIgnorada) {
    servicoDeFoco.aoIgnorarPausa(evento);
  }
});
rotas.push(criarRotasDeFoco(servicoDeFoco));
// RN10: a cada virada do dia, fecha o dia que terminou e publica DiaCumprido.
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
rotas.push(criarRotasDeStreak(servicoDeStreak));

// ---------- M4 — RPG: personagem, recompensas e loja ----------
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
rotas.push(criarRotasDePersonagem(servicoDePersonagem));
// RN17: compra e poção gravam personagem e inventário numa transação só.
const servicoDeLoja = new ServicoDeLoja(
  banco,
  new RepositorioDeItens(banco),
  new RepositorioDeInventario(banco),
  repositorioDePersonagens,
);
rotas.push(criarRotasDeLoja(servicoDeLoja));

// ---------- M5 — RPG: missões, dificuldade e conquistas ----------
// RN18, RN19: assinado DEPOIS do streak (M3). Na virada, o DiaCumprido do dia que fechou
// chega antes de as missões vencerem, e ainda conta para elas.
const repositorioDeMissoes = new RepositorioDeMissoes(banco);
const servicoDeMissoes = new ServicoDeMissoes(
  repositorioDeMissoes,
  consultaDeHistorico,
  new DificuldadeAdaptativa(),
  relogio,
  barramento,
  Math.random,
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
rotas.push(criarRotasDeMissoes(servicoDeMissoes));
rotas.push(criarRotasDeConquistas(servicoDeConquistas));

// ---------- Demo ----------
if (demo) {
  // Depois de adiantar o relógio, confere na hora se o dia virou.
  rotas.push(criarRotasDemo(relogioDemo, () => agendador.verificar()));
}

// ---------- Servidor ----------
const app = criarApp(rotas);

// Confere a virada do dia a cada 30 segundos.
setInterval(() => agendador.verificar(), 30 * 1000);

app.listen(porta, '0.0.0.0', () => {
  console.log(`FocoQuest API em http://localhost:${porta}/api${demo ? ' (modo demo)' : ''}`);
  console.log(`Banco: ${caminhoDoBanco}`);
  if (demo) {
    console.log(`Relógio de demo começando em ${textoDoInicio(inicioDaDemo)} (DEMO_INICIO)`);
  }
  if (avisoDaDemo !== null) {
    console.warn(avisoDaDemo);
  }
});
