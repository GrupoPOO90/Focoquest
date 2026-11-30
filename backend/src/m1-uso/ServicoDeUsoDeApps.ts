// M1 — RN02, RN07: abre e fecha apps, perguntando antes ao Bloqueador se o app pode abrir.
import { ErroDeDominio } from '../comum/erros.js';
import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import type { RegrasWeb } from '../m2-bloqueio/RegrasWeb.js';
import {
  Bloqueador,
  DecisaoDeBloqueio,
  MotivoDeBloqueio,
  RegistroDeTentativas,
  Relogio,
} from '../comum/interfaces.js';
import { Aplicativo, Categoria } from './Aplicativo.js';
import { RepositorioDeApps } from './RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from './RepositorioDeSessoesDeUso.js';

// Uma linha da tela inicial (GET /apps).
export interface SituacaoDoApp {
  id: string;
  nome: string;
  icone: string;
  categoria: Categoria;
  pacoteAndroid: string | null;
  bloqueado: boolean;
  motivo?: MotivoDeBloqueio;
  aviso?: boolean;
  minutosRestantes?: number;
  aberto: boolean;
}

// Resposta de POST /apps/:appId/abrir.
export interface AppAberto {
  sessaoUsoId: number;
  minutosRestantes?: number;
  aviso?: boolean;
}

export class ServicoDeUsoDeApps {
  private readonly apps: RepositorioDeApps;
  private readonly sessoes: RepositorioDeSessoesDeUso;
  private readonly relogio: Relogio;
  private readonly bloqueador: Bloqueador;
  private readonly tentativas: RegistroDeTentativas;
  private readonly bloqueadorDeEssenciais?: Bloqueador;

  constructor(
    apps: RepositorioDeApps,
    sessoes: RepositorioDeSessoesDeUso,
    relogio: Relogio,
    bloqueador: Bloqueador,
    tentativas: RegistroDeTentativas,
    bloqueadorDeEssenciais?: Bloqueador,
  ) {
    this.apps = apps;
    this.sessoes = sessoes;
    this.relogio = relogio;
    this.bloqueador = bloqueador;
    this.tentativas = tentativas;
    this.bloqueadorDeEssenciais = bloqueadorDeEssenciais;
  }

  // Cada app do catálogo com a situação dele agora.
  listar(usuarioId: number): SituacaoDoApp[] {
    const agora = this.relogio.agora();
    const aberta = this.sessoes.buscarAberta(usuarioId);
    const resultado: SituacaoDoApp[] = [];
    for (const app of this.apps.listar()) {
      const decisao = this.decidir(usuarioId, app, agora);
      resultado.push({
        id: app.id,
        nome: app.nome,
        icone: app.icone,
        categoria: app.categoria,
        pacoteAndroid: app.pacoteAndroid,
        bloqueado: decisao.bloqueado,
        motivo: decisao.motivo,
        aviso: decisao.aviso,
        minutosRestantes: decisao.minutosRestantes,
        aberto: aberta !== null && aberta.appId === app.id,
      });
    }
    return resultado;
  }

  registrarAndroid(
    nome: string,
    pacoteAndroid: string,
    categoria: Categoria,
  ): Aplicativo {
    const nomeNormalizado = nome.trim();
    const pacoteNormalizado = pacoteAndroid.trim();
    if (nomeNormalizado.length < 1 || nomeNormalizado.length > 80) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'O nome do app deve ter entre 1 e 80 caracteres.');
    }
    if (!/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(pacoteNormalizado)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'O pacote Android informado é inválido.');
    }
    if (!['DISTRACAO', 'PRODUTIVIDADE', 'ESSENCIAL'].includes(categoria)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Categoria de app inválida.');
    }
    return this.apps.registrarAndroid(nomeNormalizado, pacoteNormalizado, categoria);
  }

  limitesDeAberturas(usuarioId: number): { appId: string; quantidade: number; abertas: number }[] {
    const hoje = diaLocal(this.relogio.agora());
    return this.sessoes.limitesDeAberturas(usuarioId, inicioDoDia(hoje), inicioDoDia(somarDias(hoje, 1)));
  }

  definirLimiteDeAberturas(usuarioId: number, appId: string, quantidade: number) {
    this.buscarApp(appId);
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe uma quantidade positiva de aberturas.');
    }
    this.sessoes.definirLimiteDeAberturas(usuarioId, appId, quantidade);
    return this.limitesDeAberturas(usuarioId).find((limite) => limite.appId === appId);
  }

  definirLimitesDeAberturas(usuarioId: number, apps: string[], quantidade: number, regras: RegrasWeb = { sites: [], palavras: [] }) {
    if (!Number.isInteger(quantidade) || quantidade < 1 || apps.length + regras.sites.length + regras.palavras.length === 0 || new Set(apps).size !== apps.length) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe alvos e uma quantidade positiva de aberturas.');
    }
    for (const app of apps) this.buscarApp(app);
    const existentes = this.limitesDeAberturas(usuarioId);
    if (apps.some((app) => existentes.some((limite) => limite.appId === app))) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Um dos apps já possui limite de aberturas.');
    }
    const web = this.limitesWeb(usuarioId);
    if (web.some((limite) => regras[limite.tipo].some((valor) => valor.toLocaleLowerCase('pt-BR') === limite.valor.toLocaleLowerCase('pt-BR')))) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Um dos sites ou palavras-chave já possui limite de aberturas.');
    }
    this.sessoes.criarLimites(usuarioId, apps, regras, quantidade);
    return this.limitesDeAberturas(usuarioId).filter((limite) => apps.includes(limite.appId));
  }

  limitesWeb(usuarioId: number) {
    return this.sessoes.limitesWeb(usuarioId, diaLocal(this.relogio.agora()));
  }

  visitarEndereco(usuarioId: number, endereco: string) {
    let url: URL;
    try {
      url = new URL(endereco.includes('://') ? endereco : `https://${endereco}`);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
    } catch {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe um endereço válido.');
    }
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    let texto = url.href;
    try { texto = decodeURIComponent(url.href.replace(/\+/g, ' ')); } catch { /* Usa o endereço original. */ }
    const limites = this.limitesWeb(usuarioId).filter((item) => item.tipo === 'sites'
      ? host === item.valor || host.endsWith(`.${item.valor}`)
      : texto.normalize('NFC').toLocaleLowerCase('pt-BR').includes(item.valor.normalize('NFC').toLocaleLowerCase('pt-BR')));
    const bloqueado = limites.find((item) => item.abertas >= item.quantidade);
    if (bloqueado) return { bloqueado: true, tipo: bloqueado.tipo, valor: bloqueado.valor };
    this.sessoes.registrarAberturasWeb(usuarioId, diaLocal(this.relogio.agora()), limites);
    return { bloqueado: false };
  }

  removerLimiteWeb(usuarioId: number, tipo: string, valor: string) {
    if (!this.sessoes.removerLimiteWeb(usuarioId, tipo, valor)) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Limite de aberturas não encontrado.');
    }
  }

  removerLimiteDeAberturas(usuarioId: number, appId: string): void {
    if (!this.sessoes.removerLimiteDeAberturas(usuarioId, appId)) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Limite de aberturas não encontrado.');
    }
  }

  // RN07 + RN02: se o app estiver bloqueado, registra a tentativa (RN08) e lança APP_BLOQUEADO;
  // senão fecha a sessão aberta e abre uma nova.
  abrir(usuarioId: number, appId: string): AppAberto {
    const app = this.buscarApp(appId);
    const agora = this.relogio.agora();
    const aberta = this.sessoes.buscarAberta(usuarioId);
    const decisao = this.decidir(usuarioId, app, agora);

    if (decisao.bloqueado) {
      if (decisao.motivo === 'CONTAGEM') {
        throw new ErroDeDominio('APP_BLOQUEADO', `O limite de aberturas de ${app.nome} foi atingido.`, {
          motivo: 'CONTAGEM',
        });
      }
      throw this.registrarTentativa(usuarioId, app, decisao);
    }

    // Abrir de novo o app que já está aberto continua a mesma sessão.
    if (aberta !== null && aberta.appId === app.id) {
      return this.respostaDeAbertura(aberta.id, decisao);
    }
    // RN02: só uma sessão aberta por usuário; abrir outro app fecha a anterior.
    if (aberta !== null) {
      aberta.fechar(agora);
      this.sessoes.salvarFim(aberta);
    }
    const nova = this.sessoes.abrir(usuarioId, app.id, agora);
    return this.respostaDeAbertura(nova.id, decisao);
  }

  fechar(usuarioId: number, sessaoId: number): void {
    const sessao = this.sessoes.buscarPorId(sessaoId);
    if (sessao === null || sessao.usuarioId !== usuarioId) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Sessão de uso não encontrada.');
    }
    sessao.fechar(this.relogio.agora());
    this.sessoes.salvarFim(sessao);
  }

  // Apps essenciais só passam pela regra de limite diário configurado pelo usuário.
  private decidir(usuarioId: number, app: Aplicativo, agora: Date): DecisaoDeBloqueio {
    const bloqueador = app.ehEssencial() ? this.bloqueadorDeEssenciais : this.bloqueador;
    return bloqueador?.avaliar(usuarioId, app.id, agora) ?? { bloqueado: false };
  }

  private buscarApp(appId: string): Aplicativo {
    const app = this.apps.buscar(appId);
    if (app === null) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'App não encontrado.');
    }
    return app;
  }

  // RN08: registra a tentativa (para a pausa consciente) e devolve o erro APP_BLOQUEADO,
  // que leva o motivo e o id da tentativa para a tela.
  private registrarTentativa(
    usuarioId: number,
    app: Aplicativo,
    decisao: DecisaoDeBloqueio,
  ): ErroDeDominio {
    const motivo = this.motivoObrigatorio(decisao);
    const tentativaId = this.tentativas.registrar(usuarioId, app.id, motivo);
    return new ErroDeDominio('APP_BLOQUEADO', `${app.nome} está bloqueado agora.`, {
      motivo,
      tentativaId,
    });
  }

  // Um bloqueio sem motivo é defeito do Bloqueador, não do usuário.
  private motivoObrigatorio(decisao: DecisaoDeBloqueio): MotivoDeBloqueio {
    if (decisao.motivo === undefined) {
      throw new Error('O Bloqueador disse "bloqueado" sem informar o motivo.');
    }
    return decisao.motivo;
  }

  private respostaDeAbertura(sessaoUsoId: number, decisao: DecisaoDeBloqueio): AppAberto {
    return { sessaoUsoId, minutosRestantes: decisao.minutosRestantes, aviso: decisao.aviso };
  }
}
