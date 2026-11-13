// M2 — RN07: junta vários bloqueadores numa decisão só (padrão Composite).
import { Bloqueador, DecisaoDeBloqueio, MotivoDeBloqueio } from '../comum/interfaces.js';

// RN07: quando mais de um bloqueia, o motivo segue a prioridade foco > agenda > meta.
const PRIORIDADE: Record<MotivoDeBloqueio, number> = { FOCO: 1, AGENDA: 2, META: 3 };

// Por que o BloqueadorComposto também é um Bloqueador?
// Quem pergunta (o M1) só conhece a interface Bloqueador e não sabe se do outro lado há uma regra
// ou várias. Assim dá para acrescentar regras novas (meta, foco...) sem mudar o código do M1, e um
// composto poderia até conter outro composto. Esse é o padrão Composite.
export class BloqueadorComposto implements Bloqueador {
  private readonly bloqueadores: Bloqueador[];
  private readonly appsEssenciais: string[];

  constructor(bloqueadores: Bloqueador[], appsEssenciais: string[]) {
    this.bloqueadores = [...bloqueadores];
    this.appsEssenciais = [...appsEssenciais];
  }

  // Os próximos módulos plugam suas regras aqui (ex.: BloqueioPorLimite, BloqueioPorFoco).
  adicionar(bloqueador: Bloqueador): void {
    this.bloqueadores.push(bloqueador);
  }

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    // RN07: apps essenciais (Telefone, Mensagens) nunca são bloqueados.
    if (this.appsEssenciais.includes(appId)) {
      return { bloqueado: false };
    }

    let escolhida: DecisaoDeBloqueio | null = null;
    let aviso: boolean | undefined;
    let minutosRestantes: number | undefined;

    for (const bloqueador of this.bloqueadores) {
      const decisao = bloqueador.avaliar(usuarioId, appId, instante);
      // Aviso e minutos restantes (da meta) são repassados mesmo sem bloqueio.
      if (decisao.aviso) {
        aviso = true;
      }
      if (decisao.minutosRestantes !== undefined) {
        if (minutosRestantes === undefined || decisao.minutosRestantes < minutosRestantes) {
          minutosRestantes = decisao.minutosRestantes;
        }
      }
      if (decisao.bloqueado && (escolhida === null || temPrioridade(decisao, escolhida))) {
        escolhida = decisao;
      }
    }

    if (escolhida === null) {
      return { bloqueado: false, aviso, minutosRestantes };
    }
    return {
      bloqueado: true,
      motivo: escolhida.motivo,
      ate: escolhida.ate,
      aviso,
      minutosRestantes,
    };
  }
}

// A decisão "nova" tem motivo mais importante que a "atual"?
function temPrioridade(nova: DecisaoDeBloqueio, atual: DecisaoDeBloqueio): boolean {
  return valorDaPrioridade(nova) < valorDaPrioridade(atual);
}

function valorDaPrioridade(decisao: DecisaoDeBloqueio): number {
  // Sem motivo fica por último.
  return decisao.motivo === undefined ? 99 : PRIORIDADE[decisao.motivo];
}
