// M5 — RN18: grava e lê as missões (tabela missoes).
import { Banco } from '../comum/banco.js';
import { EstadoDaMissao, Missao, PeriodoDaMissao, TipoDeMissao } from './Missao.js';
import { criarMissao } from './TiposDeMissao.js';

interface LinhaDeMissao {
  id: number;
  usuario_id: number;
  periodo: PeriodoDaMissao;
  tipo: TipoDeMissao;
  alvo: number;
  progresso: number;
  recompensa_xp: number;
  recompensa_moedas: number;
  inicio: string;
  fim: string;
  estado: EstadoDaMissao;
}

const COLUNAS =
  'id, usuario_id, periodo, tipo, alvo, progresso, recompensa_xp, recompensa_moedas, inicio, fim, estado';

export interface ResumoDaSemana {
  total: number;
  concluidas: number;
}

// As datas são texto ISO em UTC, que pode ser comparado como texto.
export class RepositorioDeMissoes {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  inserir(missao: Missao): number {
    const d = missao.dados();
    const resultado = this.banco
      .prepare(
        `INSERT INTO missoes (usuario_id, periodo, tipo, alvo, progresso, recompensa_xp,
         recompensa_moedas, inicio, fim, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        d.usuarioId,
        d.periodo,
        d.tipo,
        d.alvo,
        d.progresso,
        d.recompensa.xp,
        d.recompensa.moedas,
        d.inicio.toISOString(),
        d.fim.toISOString(),
        d.estado,
      );
    return Number(resultado.lastInsertRowid);
  }

  salvar(missao: Missao): void {
    const d = missao.dados();
    this.banco
      .prepare('UPDATE missoes SET progresso = ?, estado = ? WHERE id = ?')
      .run(d.progresso, d.estado, d.id);
  }

  // Missões ATIVAS do usuário cujo prazo contém o instante.
  ativasNoInstante(usuarioId: number, instante: Date): Missao[] {
    const texto = instante.toISOString();
    return this.listar(
      `usuario_id = ? AND estado = 'ATIVA' AND inicio <= ? AND fim > ?`,
      usuarioId,
      texto,
      texto,
    );
  }

  // Missões ATIVAS (de todos os usuários) cujo prazo já acabou no instante.
  vencidas(instante: Date): Missao[] {
    return this.listar(`estado = 'ATIVA' AND fim <= ?`, instante.toISOString());
  }

  // Missões do período em andamento (qualquer estado), para a tela.
  doPeriodoAtual(usuarioId: number, agora: Date): Missao[] {
    const texto = agora.toISOString();
    return this.listar('usuario_id = ? AND inicio <= ? AND fim > ?', usuarioId, texto, texto);
  }

  existeNoPeriodo(usuarioId: number, periodo: PeriodoDaMissao, inicio: Date): boolean {
    const linha = this.banco
      .prepare(
        'SELECT COUNT(*) AS n FROM missoes WHERE usuario_id = ? AND periodo = ? AND inicio = ?',
      )
      .get(usuarioId, periodo, inicio.toISOString()) as { n: number };
    return linha.n > 0;
  }

  usuariosComMissoes(): number[] {
    const linhas = this.banco.prepare('SELECT DISTINCT usuario_id FROM missoes').all() as {
      usuario_id: number;
    }[];
    return linhas.map((linha) => linha.usuario_id);
  }

  // RN19: quantas missões começaram em [de, ate) e quantas delas foram concluídas.
  resumoDoPeriodo(usuarioId: number, de: Date, ate: Date): ResumoDaSemana {
    const linha = this.banco
      .prepare(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN estado = 'CONCLUIDA' THEN 1 ELSE 0 END) AS concluidas
         FROM missoes WHERE usuario_id = ? AND inicio >= ? AND inicio < ?`,
      )
      .get(usuarioId, de.toISOString(), ate.toISOString()) as {
      total: number;
      concluidas: number | null;
    };
    return { total: linha.total, concluidas: linha.concluidas ?? 0 };
  }

  private listar(condicao: string, ...parametros: (string | number)[]): Missao[] {
    const linhas = this.banco
      .prepare(`SELECT ${COLUNAS} FROM missoes WHERE ${condicao} ORDER BY periodo, id`)
      .all(...parametros) as LinhaDeMissao[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  private paraObjeto(linha: LinhaDeMissao): Missao {
    return criarMissao({
      id: linha.id,
      usuarioId: linha.usuario_id,
      periodo: linha.periodo,
      tipo: linha.tipo,
      alvo: linha.alvo,
      progresso: linha.progresso,
      recompensa: { xp: linha.recompensa_xp, moedas: linha.recompensa_moedas },
      inicio: new Date(linha.inicio),
      fim: new Date(linha.fim),
      estado: linha.estado,
    });
  }
}
