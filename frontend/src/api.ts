// ApiClient: o único lugar que fala com o backend (pelo proxy /api do Vite).
import type {
  Alarme,
  AppAberto,
  AvisoDeMeta,
  Personagem,
  RelogioDemo,
  SituacaoDoApp,
  Streak,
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
  abrirApp: (appId: string) => chamar<AppAberto>('POST', `/apps/${appId}/abrir`),
  fecharUso: (sessaoUsoId: number) => chamar<void>('POST', `/usos/${sessaoUsoId}/fechar`),
  ignorarPausa: (tentativaId: number) =>
    chamar<{ liberadoAte: string }>('POST', `/tentativas/${tentativaId}/ignorar`),

  personagem: () => chamar<Personagem>('GET', '/personagem'),
  streak: () => chamar<Streak>('GET', '/streak'),
  avisosDeMeta: () => chamar<AvisoDeMeta[]>('GET', '/limites/avisos'),
  alarmesPendentes: () => chamar<Alarme[]>('GET', '/alarmes/pendentes'),

  relogioDemo: () => chamar<RelogioDemo>('GET', '/demo/relogio'),
  avancarRelogio: (minutos: number) =>
    chamar<RelogioDemo>('POST', '/demo/relogio/avancar', { minutos }),
};
