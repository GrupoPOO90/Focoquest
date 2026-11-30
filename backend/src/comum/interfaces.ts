// Comum — contratos entre módulos: um módulo só conversa com outro por estas interfaces.

export interface Relogio {
  agora(): Date;
}

export type MotivoDeBloqueio = 'FOCO' | 'AGENDA' | 'META' | 'CONTAGEM';

export interface DecisaoDeBloqueio {
  bloqueado: boolean;
  motivo?: MotivoDeBloqueio;
  ate?: Date;
  aviso?: boolean; // meta passou de 80%
  minutosRestantes?: number;
}

export interface Bloqueador {
  // M2 e M3 implementam; M1 usa
  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio;
}

export interface RegistroDeTentativas {
  // M2 implementa; M1 usa
  registrar(usuarioId: number, appId: string, motivo: MotivoDeBloqueio): number;
}

export interface ConsultaDeUso {
  // M1 implementa; M3 usa
  minutosNoDia(usuarioId: number, appId: string, dia: string): number;
}

export interface ConsultaDeHistorico {
  // M1 implementa; M5 usa
  mediaDeFocoPorDia(usuarioId: number, ultimosDias: number): number;
  totalDeMinutosDeFoco(usuarioId: number): number;
  pausasIgnoradas(usuarioId: number, de: Date, ate: Date): number;
}

export interface LeituraDoPersonagem {
  // M4 implementa; M5 usa
  nivel(usuarioId: number): number;
}
