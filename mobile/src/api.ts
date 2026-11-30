import Constants from 'expo-constants';
import { Platform } from 'react-native';

const hostDoExpo = Constants.expoConfig?.hostUri?.split(':')[0];
const hostDaApi = hostDoExpo && !['localhost', '127.0.0.1', '[::1]'].includes(hostDoExpo)
  ? hostDoExpo
  : Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || `http://${hostDaApi}:3333/api`).replace(/\/$/, '');

export type Categoria = 'DISTRACAO' | 'PRODUTIVIDADE' | 'ESSENCIAL';
export type Motivo = 'FOCO' | 'AGENDA' | 'META' | 'CONTAGEM';

export interface App {
  id: string;
  nome: string;
  icone: string;
  categoria: Categoria;
  pacoteAndroid: string | null;
  bloqueado: boolean;
  motivo?: Motivo;
  aviso?: boolean;
  minutosRestantes?: number;
  aberto: boolean;
}

export type AppRegistrado = Pick<App, 'id' | 'nome' | 'icone' | 'categoria' | 'pacoteAndroid'>;

export interface Perfil {
  id: number;
  nome: string;
  apps: string[];
  regrasWeb: { sites: string[]; palavras: string[] };
  diasDaSemana: number[];
  inicio: string;
  fim: string;
  ativo: boolean;
  bloqueandoAgora: boolean;
  pausadoAte: string | null;
  pausasRestantesHoje: number;
}

export interface Meta {
  appId: string;
  minutos: number;
  minutosUsados: number;
  minutosRestantes: number;
  status: 'OK' | 'AVISO' | 'ESTOURADO';
}

export interface LimiteDeAberturas {
  appId: string;
  quantidade: number;
  abertas: number;
}
export interface LimiteDeAberturasWeb {
  tipo: 'sites' | 'palavras';
  valor: string;
  quantidade: number;
  abertas: number;
}

export interface Alarme {
  id: number;
  appId: string;
  horario: string;
  ativo: boolean;
  ultimoDisparo: string | null;
}

export interface Foco {
  id: number;
  modo: 'POMODORO_25' | 'POMODORO_50';
  nomeDoModo: string;
  estado: 'FOCO' | 'PAUSA' | 'CONCLUIDA' | 'INTERROMPIDA';
  inicio: string;
  inicioDaPausa: string | null;
  encerradaEm: string | null;
  minutosDeFoco: number;
  fimPrevisto: string | null;
}

export interface Personagem {
  nivel: number;
  estagio: string;
  xpTotal: number;
  xpHoje: number;
  limiteDiarioDeXp: number;
  xpParaProximoNivel: number;
  hp: number;
  moedas: number;
  exausto: boolean;
}

export interface Streak {
  atual: number;
  hoje: 'EM_ANDAMENTO' | 'EM_RISCO' | 'NAO_CUMPRIDO' | 'SEM_METAS';
}

export interface Missao {
  id: number;
  periodo: string;
  titulo: string;
  alvo: number;
  progresso: number;
  estado: string;
  recompensaXp: number;
  recompensaMoedas: number;
  fim: string;
}

export interface Conquista {
  codigo: string;
  nome: string;
  descricao: string;
  obtida: boolean;
}

export interface Item {
  id: string;
  nome: string;
  tipo: 'COSMETICO' | 'POCAO';
  espaco: 'CABECA' | 'ARMA' | 'CAPA' | null;
  preco: number;
  descricao: string;
}

export interface Inventario {
  hp: number;
  moedas: number;
  inventario: (Item & { quantidade: number; equipado: boolean })[];
}

export interface Semana {
  inicio: string;
  fim: string;
  dias: { dia: string; minutos: number }[];
  total: number;
  totalAnterior: number;
  variacaoPercentual: number | null;
}

export interface UsoApp {
  appId: string;
  nome: string;
  minutos: number;
}

export class ErroDaApi extends Error {
  constructor(readonly status: number, readonly codigo: string, mensagem: string) {
    super(mensagem);
  }
}

export async function chamar<T>(metodo: string, rota: string, corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE_URL}${rota}`, {
      method: metodo,
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : 'falha de rede';
    throw new Error(`Não foi possível chamar ${metodo} ${rota} em ${API_BASE_URL}: ${detalhe}`);
  }
  if (resposta.status === 204) return undefined as T;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const mensagem = String(dados.mensagem ?? 'Não foi possível concluir a ação.');
    throw new ErroDaApi(
      resposta.status,
      String(dados.erro ?? 'ERRO'),
      `${mensagem} (${metodo} ${API_BASE_URL}${rota}, HTTP ${resposta.status})`,
    );
  }
  return dados as T;
}

const codificar = encodeURIComponent;

export const api = {
  apps: () => chamar<App[]>('GET', '/apps'),
  registrarAndroid: (app: { nome: string; pacoteAndroid: string; categoria: Categoria }) =>
    chamar<AppRegistrado>('POST', '/apps/android/register', app),
  abrirApp: (id: string) => chamar<{ sessaoUsoId: number }>('POST', `/apps/${codificar(id)}/abrir`),
  fecharUso: (id: number) => chamar<void>('POST', `/usos/${id}/fechar`),
  ignorarPausa: (id: number) => chamar<{ liberadoAte: string }>('POST', `/tentativas/${id}/ignorar`),
  perfis: () => chamar<Perfil[]>('GET', '/perfis-bloqueio'),
  criarPerfil: (perfil: Omit<Perfil, 'id' | 'ativo' | 'bloqueandoAgora' | 'pausadoAte' | 'pausasRestantesHoje'>) =>
    chamar<Perfil>('POST', '/perfis-bloqueio', perfil),
  editarPerfil: (perfil: Perfil) => chamar<Perfil>('PUT', `/perfis-bloqueio/${perfil.id}`, perfil),
  removerPerfil: (id: number) => chamar<void>('DELETE', `/perfis-bloqueio/${id}`),
  ativarPerfil: (id: number, ativo: boolean) => chamar<Perfil>('PATCH', `/perfis-bloqueio/${id}/ativo`, { ativo }),
  pausarPerfil: (id: number, minutos: number) => chamar<{ ate: string }>('POST', `/perfis-bloqueio/${id}/pausar`, { minutos }),
  metas: () => chamar<Meta[]>('GET', '/limites'),
  criarLimites: (apps: string[], minutos: number) => chamar<Meta[]>('POST', '/limites', { apps, minutos }),
  definirMeta: (appId: string, minutos: number) => chamar<Meta>('PUT', `/limites/${codificar(appId)}`, { minutos }),
  removerMeta: (appId: string) => chamar<void>('DELETE', `/limites/${codificar(appId)}`),
  limitesDeAberturas: () => chamar<LimiteDeAberturas[]>('GET', '/limites-aberturas'),
  criarLimitesDeAberturas: (apps: string[], quantidade: number, regrasWeb: { sites: string[]; palavras: string[] }) => chamar<LimiteDeAberturas[]>('POST', '/limites-aberturas', { apps, quantidade, regrasWeb }),
  limitesDeAberturasWeb: () => chamar<LimiteDeAberturasWeb[]>('GET', '/limites-aberturas-web'),
  removerLimiteDeAberturasWeb: (tipo: string, valor: string) => chamar<void>('DELETE', `/limites-aberturas-web/${tipo}/${codificar(valor)}`),
  definirLimiteDeAberturas: (appId: string, quantidade: number) => chamar<LimiteDeAberturas>('PUT', `/limites-aberturas/${codificar(appId)}`, { quantidade }),
  removerLimiteDeAberturas: (appId: string) => chamar<void>('DELETE', `/limites-aberturas/${codificar(appId)}`),
  alarmes: () => chamar<Alarme[]>('GET', '/alarmes'),
  removerAlarme: (id: number) => chamar<void>('DELETE', `/alarmes/${id}`),
  focoAtual: () => chamar<Foco | undefined>('GET', '/foco/atual'),
  iniciarFoco: (modo: Foco['modo']) => chamar<Foco>('POST', '/foco', { modo }),
  concluirBloco: (id: number) => chamar<Foco>('POST', `/foco/${id}/concluir-bloco`),
  interromperFoco: (id: number) => chamar<Foco>('POST', `/foco/${id}/interromper`),
  encerrarPausa: (id: number) => chamar<Foco>('POST', `/foco/${id}/encerrar-pausa`),
  personagem: () => chamar<Personagem>('GET', '/personagem'),
  streak: () => chamar<Streak>('GET', '/streak'),
  missoes: () => chamar<{ diarias: Missao[]; semanais: Missao[] }>('GET', '/missoes'),
  conquistas: () => chamar<Conquista[]>('GET', '/conquistas'),
  itens: () => chamar<Item[]>('GET', '/loja/itens'),
  inventario: () => chamar<Inventario>('GET', '/inventario'),
  comprar: (itemId: string) => chamar<Inventario>('POST', '/loja/comprar', { itemId }),
  equipar: (itemId: string) => chamar<Inventario>('POST', `/inventario/${codificar(itemId)}/equipar`),
  desequipar: (itemId: string) => chamar<Inventario>('POST', `/inventario/${codificar(itemId)}/desequipar`),
  usarItem: (itemId: string) => chamar<Inventario>('POST', `/inventario/${codificar(itemId)}/usar`),
  semana: (atras = 0) => chamar<Semana>('GET', `/estatisticas/semana?semanasAtras=${atras}`),
  usoApps: (periodo: 'hoje' | 'semana' = 'hoje') => chamar<UsoApp[]>('GET', `/estatisticas/apps?periodo=${periodo}`),
};
