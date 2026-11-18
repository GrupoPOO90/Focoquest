// Tipos das respostas do backend usadas pelo frontend (o frontend declara os próprios tipos).

export type MotivoDeBloqueio = 'FOCO' | 'AGENDA' | 'META';

// GET /apps
export interface SituacaoDoApp {
  id: string;
  nome: string;
  icone: string;
  categoria: 'DISTRACAO' | 'PRODUTIVIDADE' | 'ESSENCIAL';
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

// GET /alarmes/pendentes
export interface Alarme {
  id: number;
  appId: string;
  horario: string;
  ativo: boolean;
}

// GET /demo/relogio
export interface RelogioDemo {
  agora: string;
  dia: string;
  hora: string;
  fator: number;
}
