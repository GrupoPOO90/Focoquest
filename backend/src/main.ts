// Ponto de entrada da API. Este é o ÚNICO arquivo que cria objetos concretos (com new) e os liga:
// banco, relógio, barramento, repositórios, serviços e rotas. Os outros arquivos recebem tudo pelo
// construtor, por isso os módulos não se conhecem e os testes podem trocar peças (ex.: RelogioFalso).
import { Router } from 'express';
import { criarApp } from './app.js';
import { abrirBanco, CAMINHO_PADRAO } from './comum/banco.js';
import { BarramentoDeEventos } from './comum/eventos.js';
import { Relogio } from './comum/interfaces.js';
import { RelogioAcelerado, RelogioSistema } from './comum/relogio.js';
import { criarRotasDemo } from './comum/rotasDemo.js';
import { AgendadorDiario } from './m1-uso/AgendadorDiario.js';
import { ConsultaDeUsoPorSessoes } from './m1-uso/ConsultaDeUsoPorSessoes.js';
import { RepositorioDeApps } from './m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from './m1-uso/RepositorioDeSessoesDeUso.js';
import { criarRotasDeUso } from './m1-uso/rotas.js';
import { ServicoDeUsoDeApps } from './m1-uso/ServicoDeUsoDeApps.js';
import { BloqueadorComposto } from './m2-bloqueio/BloqueadorComposto.js';
import { BloqueioComLiberacao } from './m2-bloqueio/BloqueioComLiberacao.js';
import { BloqueioPorAgenda } from './m2-bloqueio/BloqueioPorAgenda.js';
import { PausaConsciente } from './m2-bloqueio/PoliticaDeDesbloqueio.js';
import { RepositorioDeTentativas } from './m2-bloqueio/RepositorioDeTentativas.js';
import { RepositorioDePerfis } from './m2-bloqueio/RepositorioDePerfis.js';
import { criarRotasDePerfis, criarRotasDeTentativas } from './m2-bloqueio/rotas.js';
import { ServicoDePausaConsciente } from './m2-bloqueio/ServicoDePausaConsciente.js';
import { ServicoDePerfis } from './m2-bloqueio/ServicoDePerfis.js';

// ---------- Configuração (variáveis de ambiente) ----------
const porta = Number(process.env.PORT ?? 3333);
const caminhoDoBanco = process.env.DB_PATH ?? CAMINHO_PADRAO;
const demo = process.env.DEMO === 'true';

// ---------- Peças comuns ----------
const banco = abrirBanco(caminhoDoBanco);
const relogioDemo = new RelogioAcelerado();
const relogio: Relogio = demo ? relogioDemo : new RelogioSistema();
const barramento = new BarramentoDeEventos();
const agendador = new AgendadorDiario(relogio, barramento);
const rotas: Router[] = [];

// ---------- M1 — Lucas: repositórios de apps e de uso ----------
const repositorioDeApps = new RepositorioDeApps(banco);
const repositorioDeSessoesDeUso = new RepositorioDeSessoesDeUso(banco);
// ConsultaDeUso: o M3 (P8) vai recebê-la para calcular a meta diária.
const consultaDeUso = new ConsultaDeUsoPorSessoes(repositorioDeSessoesDeUso, relogio);
void consultaDeUso;

// ---------- M2 — Rafael: perfis de bloqueio e pausa consciente ----------
const repositorioDePerfis = new RepositorioDePerfis(banco);
// RN07: o composto precisa saber quais apps são essenciais; o main.ts lê isso do catálogo do M1.
const appsEssenciais = repositorioDeApps
  .listar()
  .filter((app) => app.ehEssencial())
  .map((app) => app.id);
// Os próximos prompts acrescentam regras com bloqueadorComposto.adicionar(...) (P8 meta, P9 foco).
const bloqueadorComposto = new BloqueadorComposto(
  [new BloqueioPorAgenda(repositorioDePerfis)],
  appsEssenciais,
);
const servicoDePerfis = new ServicoDePerfis(repositorioDePerfis, relogio);
rotas.push(criarRotasDePerfis(servicoDePerfis));
// RN08: pausa consciente. Quem ignorou a pausa fica liberado por 5 min antes de qualquer regra.
const repositorioDeTentativas = new RepositorioDeTentativas(banco);
const servicoDePausaConsciente = new ServicoDePausaConsciente(
  repositorioDeTentativas,
  relogio,
  barramento,
  new PausaConsciente(),
);
const bloqueador = new BloqueioComLiberacao(bloqueadorComposto, repositorioDeTentativas);
rotas.push(criarRotasDeTentativas(servicoDePausaConsciente));

// ---------- M1 — Lucas: uso de apps (depois do M2, porque pergunta ao bloqueador) ----------
const servicoDeUso = new ServicoDeUsoDeApps(
  repositorioDeApps,
  repositorioDeSessoesDeUso,
  relogio,
  bloqueador,
  servicoDePausaConsciente,
);
rotas.push(criarRotasDeUso(servicoDeUso));
// (P11 e P12 criam aqui estatísticas e alarmes)

// ---------- M3 — Vitória: metas diárias, tempo de foco e streak ----------
// (P8, P9 e P10)

// ---------- M4 — RPG: personagem, recompensas e loja ----------
// (P13 e P14)

// ---------- M5 — RPG: missões, dificuldade e conquistas ----------
// (P15 e P16)

// ---------- Demo ----------
if (demo) {
  // Depois de adiantar o relógio, confere na hora se o dia virou.
  rotas.push(criarRotasDemo(relogioDemo, () => agendador.verificar()));
}

// ---------- Servidor ----------
const app = criarApp(rotas);

// Confere a virada do dia a cada 30 segundos.
setInterval(() => agendador.verificar(), 30 * 1000);

app.listen(porta, () => {
  console.log(`FocoQuest API em http://localhost:${porta}/api${demo ? ' (modo demo)' : ''}`);
  console.log(`Banco: ${caminhoDoBanco}`);
});
