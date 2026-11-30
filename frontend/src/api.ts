// ApiClient: o único lugar que fala com o backend (pelo proxy /api do Vite).
import type {
  Alarme,
  AppAberto,
  AvisoDeMeta,
  Conquista,
  Item,
  Missao,
  ResultadoDaLoja,
  EntradaDePerfil,
  EstatisticaDaSemana,
  MetaDiaria,
  ModoDeFoco,
  PerfilDeBloqueio,
  Personagem,
  RelogioDemo,
  SessaoDeFoco,
  SituacaoDoApp,
  Streak,
  SugestaoDeAlarme,
  UsoDoApp,
} from './tipos';

// Erro no formato do backend: { erro: 'CODIGO', mensagem, ...dados }.
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
    readonly corpo: Record<string, unknown>,
  ) {
    super(mensagem);
  }
}

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const resposta = await fetch('/api' + caminho, {
    method: metodo,
    headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (resposta.status === 204) {
    return undefined as T;
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new ErroDaApi(
      resposta.status,
      String(dados.erro ?? 'ERRO'),
      String(dados.mensagem ?? 'Algo deu errado.'),
      dados,
    );
  }
  return dados as T;
}

export const api = {
  apps: () => chamar<SituacaoDoApp[]>('GET', '/apps'),
  limitesDeAberturas: () => chamar<{ appId: string; quantidade: number; abertas: number }[]>('GET', '/limites-aberturas'),
  criarLimitesDeAberturas: (apps: string[], quantidade: number, regrasWeb: { sites: string[]; palavras: string[] }) =>
    chamar<void>('POST', '/limites-aberturas', { apps, quantidade, regrasWeb }),
  limitesDeAberturasWeb: () => chamar<{ tipo: 'sites' | 'palavras'; valor: string; quantidade: number; abertas: number }[]>('GET', '/limites-aberturas-web'),
  removerLimiteDeAberturasWeb: (tipo: string, valor: string) =>
    chamar<void>('DELETE', `/limites-aberturas-web/${tipo}/${encodeURIComponent(valor)}`),
  visitarEndereco: (endereco: string) =>
    chamar<{ bloqueado: boolean; valor?: string }>('POST', '/limites-aberturas-web/visitar', { endereco }),
  definirLimiteDeAberturas: (appId: string, quantidade: number) =>
    chamar<void>('PUT', `/limites-aberturas/${encodeURIComponent(appId)}`, { quantidade }),
  removerLimiteDeAberturas: (appId: string) =>
    chamar<void>('DELETE', `/limites-aberturas/${encodeURIComponent(appId)}`),
  abrirApp: (appId: string) => chamar<AppAberto>('POST', `/apps/${appId}/abrir`),
  fecharUso: (sessaoUsoId: number) => chamar<void>('POST', `/usos/${sessaoUsoId}/fechar`),
  ignorarPausa: (tentativaId: number) =>
    chamar<{ liberadoAte: string }>('POST', `/tentativas/${tentativaId}/ignorar`),

  personagem: () => chamar<Personagem>('GET', '/personagem'),
  atalhoPersonagem: (tipo: 'moedas' | 'xp') =>
    chamar<Personagem>('POST', '/personagem/atalho', { tipo }),
  streak: () => chamar<Streak>('GET', '/streak'),
  avisosDeMeta: () => chamar<AvisoDeMeta[]>('GET', '/limites/avisos'),
  alarmesPendentes: () => chamar<Alarme[]>('GET', '/alarmes/pendentes'),

  // M3 — foco
  focoAtual: () => chamar<SessaoDeFoco | undefined>('GET', '/foco/atual'),
  iniciarFoco: (modo: ModoDeFoco) => chamar<SessaoDeFoco>('POST', '/foco', { modo }),
  concluirBloco: (id: number) => chamar<SessaoDeFoco>('POST', `/foco/${id}/concluir-bloco`),
  interromperFoco: (id: number) => chamar<SessaoDeFoco>('POST', `/foco/${id}/interromper`),
  encerrarPausa: (id: number) => chamar<SessaoDeFoco>('POST', `/foco/${id}/encerrar-pausa`),

  // M3 — metas diárias
  metas: () => chamar<MetaDiaria[]>('GET', '/limites'),
  criarLimites: (apps: string[], minutos: number) =>
    chamar<MetaDiaria[]>('POST', '/limites', { apps, minutos }),
  definirMeta: (appId: string, minutos: number) =>
    chamar<MetaDiaria>('PUT', `/limites/${appId}`, { minutos }),
  removerMeta: (appId: string) => chamar<void>('DELETE', `/limites/${appId}`),

  // M2 — perfis de bloqueio
  perfis: () => chamar<PerfilDeBloqueio[]>('GET', '/perfis-bloqueio'),
  criarPerfil: (perfil: EntradaDePerfil) =>
    chamar<PerfilDeBloqueio>('POST', '/perfis-bloqueio', perfil),
  editarPerfil: (id: number, perfil: EntradaDePerfil) =>
    chamar<PerfilDeBloqueio>('PUT', `/perfis-bloqueio/${id}`, perfil),
  definirPerfilAtivo: (id: number, ativo: boolean) =>
    chamar<PerfilDeBloqueio>('PATCH', `/perfis-bloqueio/${id}/ativo`, { ativo }),
  removerPerfil: (id: number) => chamar<void>('DELETE', `/perfis-bloqueio/${id}`),
  pausarPerfil: (id: number, minutos: number) =>
    chamar<{ ate: string }>('POST', `/perfis-bloqueio/${id}/pausar`, { minutos }),

  // M1 — estatísticas e alarmes
  semana: (semanasAtras: number) =>
    chamar<EstatisticaDaSemana>('GET', `/estatisticas/semana?semanasAtras=${semanasAtras}`),
  usoPorApp: (periodo: 'hoje' | 'semana') =>
    chamar<UsoDoApp[]>('GET', `/estatisticas/apps?periodo=${periodo}`),
  sugestoesDeAlarme: () => chamar<SugestaoDeAlarme[]>('GET', '/alarmes/sugestoes'),
  alarmes: () => chamar<Alarme[]>('GET', '/alarmes'),
  criarAlarme: (appId: string, horario: string) =>
    chamar<Alarme>('POST', '/alarmes', { appId, horario }),
  editarAlarme: (id: number, mudanca: { horario?: string; ativo?: boolean }) =>
    chamar<Alarme>('PATCH', `/alarmes/${id}`, mudanca),
  removerAlarme: (id: number) => chamar<void>('DELETE', `/alarmes/${id}`),

  // M4 — loja e inventário
  itensDaLoja: () => chamar<Item[]>('GET', '/loja/itens'),
  inventario: () => chamar<ResultadoDaLoja>('GET', '/inventario'),
  comprar: (itemId: string) => chamar<ResultadoDaLoja>('POST', '/loja/comprar', { itemId }),
  equipar: (itemId: string) => chamar<ResultadoDaLoja>('POST', `/inventario/${itemId}/equipar`),
  desequipar: (itemId: string) => chamar<ResultadoDaLoja>('POST', `/inventario/${itemId}/desequipar`),
  usarPocao: (itemId: string) => chamar<ResultadoDaLoja>('POST', `/inventario/${itemId}/usar`),

  // M5 — missões e conquistas
  missoes: () => chamar<{ diarias: Missao[]; semanais: Missao[] }>('GET', '/missoes'),
  conquistas: () => chamar<Conquista[]>('GET', '/conquistas'),

  relogioDemo: () => chamar<RelogioDemo>('GET', '/demo/relogio'),
  avancarRelogio: (minutos: number) =>
    chamar<RelogioDemo>('POST', '/demo/relogio/avancar', { minutos }),
};
