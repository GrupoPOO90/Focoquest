// Comum — padrão Observer: os módulos avisam uns aos outros por eventos, sem se importarem.

export class DiaVirou {
  readonly tipo = 'DiaVirou';
  readonly diaEncerrado: string;
  readonly novoDia: string;

  constructor(diaEncerrado: string, novoDia: string) {
    this.diaEncerrado = diaEncerrado;
    this.novoDia = novoDia;
  }
}

export class PausaIgnorada {
  readonly tipo = 'PausaIgnorada';
  readonly usuarioId: number;
  readonly appId: string;
  readonly tentativaId: number;
  readonly ocorridaEm: Date;

  constructor(usuarioId: number, appId: string, tentativaId: number, ocorridaEm: Date) {
    this.usuarioId = usuarioId;
    this.appId = appId;
    this.tentativaId = tentativaId;
    this.ocorridaEm = ocorridaEm;
  }
}

export class FocoConcluido {
  readonly tipo = 'FocoConcluido';
  readonly usuarioId: number;
  readonly sessaoId: number;
  readonly minutos: number;
  readonly concluidoEm: Date;

  constructor(usuarioId: number, sessaoId: number, minutos: number, concluidoEm: Date) {
    this.usuarioId = usuarioId;
    this.sessaoId = sessaoId;
    this.minutos = minutos;
    this.concluidoEm = concluidoEm;
  }
}

export class DiaCumprido {
  readonly tipo = 'DiaCumprido';
  readonly usuarioId: number;
  readonly dia: string;
  readonly streakAtual: number;

  constructor(usuarioId: number, dia: string, streakAtual: number) {
    this.usuarioId = usuarioId;
    this.dia = dia;
    this.streakAtual = streakAtual;
  }
}

export class MissaoConcluida {
  readonly tipo = 'MissaoConcluida';
  readonly usuarioId: number;
  readonly missaoId: number;
  readonly recompensaXp: number;
  readonly recompensaMoedas: number;

  constructor(usuarioId: number, missaoId: number, recompensaXp: number, recompensaMoedas: number) {
    this.usuarioId = usuarioId;
    this.missaoId = missaoId;
    this.recompensaXp = recompensaXp;
    this.recompensaMoedas = recompensaMoedas;
  }
}

export type Evento = DiaVirou | PausaIgnorada | FocoConcluido | DiaCumprido | MissaoConcluida;

export type TipoDeEvento =
  'DiaVirou' | 'PausaIgnorada' | 'FocoConcluido' | 'DiaCumprido' | 'MissaoConcluida';

// Quem assina recebe o Evento e usa instanceof para ler os campos, ex.:
//   barramento.assinar('FocoConcluido', (evento) => {
//     if (evento instanceof FocoConcluido) { ... }
//   });
export type FuncaoAssinante = (evento: Evento) => void;

interface Assinatura {
  tipo: TipoDeEvento;
  funcao: FuncaoAssinante;
}

export class BarramentoDeEventos {
  private assinaturas: Assinatura[] = [];

  assinar(tipo: TipoDeEvento, funcao: FuncaoAssinante): void {
    this.assinaturas.push({ tipo, funcao });
  }

  // Entrega na hora (síncrono), na ordem em que as assinaturas foram feitas.
  publicar(evento: Evento): void {
    for (const assinatura of this.assinaturas) {
      if (assinatura.tipo !== evento.tipo) {
        continue;
      }
      try {
        assinatura.funcao(evento);
      } catch (erro) {
        // Um assinante com defeito não pode impedir os outros de receberem o evento.
        console.error(`Erro ao entregar o evento ${evento.tipo}:`, erro);
      }
    }
  }
}
