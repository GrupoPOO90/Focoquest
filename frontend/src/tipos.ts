// Tipos das respostas do backend usadas pelo frontend (o frontend declara os próprios tipos).
import type { RegrasWeb } from './bloqueioWeb';

export type MotivoDeBloqueio = 'FOCO' | 'AGENDA' | 'META' | 'CONTAGEM';

// GET /apps
export interface SituacaoDoApp {
  id: string;
  nome: string;
  icone: string;
  categoria: 'DISTRACAO' | 'PRODUTIVIDADE' | 'ESSENCIAL';
  pacoteAndroid: string | null;
  bloqueado: boolean;
  motivo?: MotivoDeBloqueio;
  aviso?: boolean;
  minutosRestantes?: number;
  aberto: boolean;
}

// POST /apps/:appId/abrir (200)
export interface AppAberto {
  sessaoUsoId: number;
  minutosRestantes?: number;
  aviso?: boolean;
}

// GET /personagem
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

// GET /streak
export interface Streak {
  atual: number;
  melhor: number;
  hoje: 'EM_ANDAMENTO' | 'EM_RISCO' | 'NAO_CUMPRIDO' | 'SEM_METAS';
}

// GET /limites/avisos
export interface AvisoDeMeta {
  appId: string;
  minutos: number;
  minutosUsados: number;
  minutosRestantes: number;
  status: 'OK' | 'AVISO' | 'ESTOURADO';
}

// GET /alarmes, /alarmes/pendentes
export interface Alarme {
  id: number;
  appId: string;
  horario: string;
  ativo: boolean;
  ultimoDisparo: string | null;
}

// GET /alarmes/sugestoes
export interface SugestaoDeAlarme {
  appId: string;
  faixa: string;
  dias: number;
  horarioSugerido: string;
}

// GET /estatisticas/semana
export interface EstatisticaDaSemana {
  inicio: string;
  fim: string;
  dias: { dia: string; minutos: number }[];
  total: number;
  totalAnterior: number;
  variacaoPercentual: number | null;
}

// GET /estatisticas/apps
export interface UsoDoApp {
  appId: string;
  nome: string;
  minutos: number;
}

// GET /foco/atual, POST /foco ...
export type ModoDeFoco = 'POMODORO_25' | 'POMODORO_50';
export interface SessaoDeFoco {
  id: number;
  modo: ModoDeFoco;
  nomeDoModo: string;
  estado: 'FOCO' | 'PAUSA' | 'CONCLUIDA' | 'INTERROMPIDA';
  inicio: string;
  inicioDaPausa: string | null;
  encerradaEm: string | null;
  minutosDeFoco: number;
  fimPrevisto: string | null;
}

// GET /perfis-bloqueio
export interface EntradaDePerfil {
  nome: string;
  apps: string[];
  regrasWeb: RegrasWeb;
  diasDaSemana: number[]; // 0 = domingo
  inicio: string;
  fim: string;
}
export interface PerfilDeBloqueio extends EntradaDePerfil {
  id: number;
  ativo: boolean;
  bloqueandoAgora: boolean;
  pausadoAte: string | null;
  pausasRestantesHoje: number;
}

// GET /limites
export type MetaDiaria = AvisoDeMeta;

// GET /missoes
export interface Missao {
  id: number;
  periodo: 'DIARIA' | 'SEMANAL';
  tipo: string;
  titulo: string;
  alvo: number;
  progresso: number;
  estado: 'ATIVA' | 'CONCLUIDA' | 'EXPIRADA';
  recompensaXp: number;
  recompensaMoedas: number;
  inicio: string;
  fim: string;
}

// GET /conquistas
export interface Conquista {
  codigo: string;
  nome: string;
  descricao: string;
  obtida: boolean;
  obtidaEm: string | null;
}

// GET /loja/itens
export interface Item {
  id: string;
  nome: string;
  tipo: 'COSMETICO' | 'POCAO';
  espaco: 'CABECA' | 'ARMA' | 'CAPA' | null;
  preco: number;
  descricao: string;
}

// GET /inventario e respostas da loja
export interface ItemDoInventario extends Item {
  quantidade: number;
  equipado: boolean;
}
export interface ResultadoDaLoja {
  hp: number;
  moedas: number;
  inventario: ItemDoInventario[];
}

// GET /demo/relogio
export interface RelogioDemo {
  agora: string;
  dia: string;
  hora: string;
  fator: number;
}
