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

  // Pergunta a todas as regras e junta as respostas numa decisão só.
  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    // RN07: apps essenciais (Telefone, Mensagens) nunca são bloqueados.
    if (this.appsEssenciais.includes(appId)) {
      return { bloqueado: false };
    }
    const decisoes: DecisaoDeBloqueio[] = [];
    for (const bloqueador of this.bloqueadores) {
      decisoes.push(bloqueador.avaliar(usuarioId, appId, instante));
    }
    // RN09: aviso e minutos restantes da meta são repassados mesmo quando nada bloqueia.
    const aviso = algumAviso(decisoes);
    const minutosRestantes = menorRestante(decisoes);
    const escolhida = maisPrioritaria(decisoes);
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

// true se alguma regra avisou; undefined se nenhuma (o campo é opcional).
function algumAviso(decisoes: DecisaoDeBloqueio[]): boolean | undefined {
  for (const decisao of decisoes) {
    if (decisao.aviso) {
      return true;
    }
  }
  return undefined;
}

// Com mais de uma meta, vale a que tem menos minutos sobrando.
function menorRestante(decisoes: DecisaoDeBloqueio[]): number | undefined {
  let menor: number | undefined;
  for (const decisao of decisoes) {
    const restante = decisao.minutosRestantes;
    if (restante !== undefined && (menor === undefined || restante < menor)) {
      menor = restante;
    }
  }
  return menor;
}

// RN07: entre as regras que bloqueiam, vale o motivo de maior prioridade (foco > agenda > meta).
function maisPrioritaria(decisoes: DecisaoDeBloqueio[]): DecisaoDeBloqueio | null {
  let escolhida: DecisaoDeBloqueio | null = null;
  for (const decisao of decisoes) {
    if (decisao.bloqueado && (escolhida === null || temPrioridade(decisao, escolhida))) {
      escolhida = decisao;
    }
  }
  return escolhida;
}

// A decisão "nova" tem motivo mais importante que a "atual"?
function temPrioridade(nova: DecisaoDeBloqueio, atual: DecisaoDeBloqueio): boolean {
  return valorDaPrioridade(nova) < valorDaPrioridade(atual);
}

function valorDaPrioridade(decisao: DecisaoDeBloqueio): number {
  // Sem motivo fica por último.
  return decisao.motivo === undefined ? 99 : PRIORIDADE[decisao.motivo];
}
