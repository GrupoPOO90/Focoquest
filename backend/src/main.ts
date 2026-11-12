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
import { BloqueadorProvisorio, RegistroDeTentativasProvisorio } from './m1-uso/provisorios.js';
import { RepositorioDeApps } from './m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from './m1-uso/RepositorioDeSessoesDeUso.js';
import { criarRotasDeUso } from './m1-uso/rotas.js';
import { ServicoDeUsoDeApps } from './m1-uso/ServicoDeUsoDeApps.js';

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

// ---------- M1 — Lucas: uso de apps, estatísticas e alarmes ----------
const repositorioDeApps = new RepositorioDeApps(banco);
const repositorioDeSessoesDeUso = new RepositorioDeSessoesDeUso(banco);
// ConsultaDeUso: o M3 (P8) vai recebê-la para calcular a meta diária.
const consultaDeUso = new ConsultaDeUsoPorSessoes(repositorioDeSessoesDeUso, relogio);
void consultaDeUso;
// Provisórios até o M2 existir: o P6 troca o bloqueador e o P7 troca o registro de tentativas.
const bloqueador = new BloqueadorProvisorio();
const registroDeTentativas = new RegistroDeTentativasProvisorio();
const servicoDeUso = new ServicoDeUsoDeApps(
  repositorioDeApps,
  repositorioDeSessoesDeUso,
  relogio,
  bloqueador,
  registroDeTentativas,
);
rotas.push(criarRotasDeUso(servicoDeUso));
// (P11 e P12 criam aqui estatísticas e alarmes)

// ---------- M2 — Rafael: perfis de bloqueio e pausa consciente ----------
// (P6 e P7)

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
