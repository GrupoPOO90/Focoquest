// M1 — RN03: leituras de histórico para estatísticas e para a ConsultaDeHistorico.
// Só lê (nunca grava) as tabelas sessoes_foco (M3) e tentativas_bloqueadas (M2), com SQL simples.
import { Banco } from '../comum/banco.js';

export interface BlocoDeFoco {
  concluidoEm: Date;
  minutos: number;
}

interface LinhaDeBloco {
  pausa_inicio: string;
  minutos_foco: number;
}

export class RepositorioDeHistorico {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // RN03: só conta sessão que concluiu o bloco (minutos_foco > 0); o bloco termina quando
  // começa a pausa. Sessões INTERROMPIDAS têm minutos_foco = 0 e ficam de fora.
  // As datas são texto ISO em UTC, que pode ser comparado como texto.
  blocosNoPeriodo(usuarioId: number, de: Date, ate: Date): BlocoDeFoco[] {
    const linhas = this.banco
      .prepare(
        `SELECT pausa_inicio, minutos_foco FROM sessoes_foco
         WHERE usuario_id = ? AND minutos_foco > 0 AND pausa_inicio >= ? AND pausa_inicio < ?
         ORDER BY pausa_inicio`,
      )
      .all(usuarioId, de.toISOString(), ate.toISOString()) as LinhaDeBloco[];
    return linhas.map((linha) => ({
      concluidoEm: new Date(linha.pausa_inicio),
      minutos: linha.minutos_foco,
    }));
  }

  totalDeMinutosDeFoco(usuarioId: number): number {
    const linha = this.banco
      .prepare('SELECT SUM(minutos_foco) AS total FROM sessoes_foco WHERE usuario_id = ?')
      .get(usuarioId) as { total: number | null };
    return linha.total ?? 0;
  }

  // Pausas conscientes ignoradas no intervalo [de, ate).
  contarPausasIgnoradas(usuarioId: number, de: Date, ate: Date): number {
    const linha = this.banco
      .prepare(
        `SELECT COUNT(*) AS quantidade FROM tentativas_bloqueadas
         WHERE usuario_id = ? AND ignorada_em >= ? AND ignorada_em < ?`,
      )
      .get(usuarioId, de.toISOString(), ate.toISOString()) as { quantidade: number };
    return linha.quantidade;
  }
}
