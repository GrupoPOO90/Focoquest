// M3 — RN11: grava e lê as sessões de foco (tabela sessoes_foco).
import { Banco } from '../comum/banco.js';
import { criarModo } from './ModoDeFoco.js';
import { EstadoDaSessao, SessaoDeFoco } from './SessaoDeFoco.js';

interface LinhaDeSessao {
  id: number;
  usuario_id: number;
  modo: string;
  estado: EstadoDaSessao;
  inicio: string;
  pausa_inicio: string | null;
  encerrada_em: string | null;
  minutos_foco: number;
}

const COLUNAS = 'id, usuario_id, modo, estado, inicio, pausa_inicio, encerrada_em, minutos_foco';

export class RepositorioDeFoco {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // Grava uma sessão nova e devolve o id gerado.
  inserir(sessao: SessaoDeFoco): number {
    const dados = sessao.dados();
    const resultado = this.banco
      .prepare('INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio) VALUES (?, ?, ?, ?)')
      .run(sessao.usuarioId, dados.modo, dados.estado, dados.inicio.toISOString());
    return Number(resultado.lastInsertRowid);
  }

  salvar(sessao: SessaoDeFoco): void {
    const dados = sessao.dados();
    this.banco
      .prepare(
        `UPDATE sessoes_foco SET estado = ?, pausa_inicio = ?, encerrada_em = ?, minutos_foco = ?
         WHERE id = ?`,
      )
      .run(
        dados.estado,
        paraTexto(dados.inicioDaPausa),
        paraTexto(dados.encerradaEm),
        dados.minutosDeFoco,
        dados.id,
      );
  }

  buscarPorId(id: number): SessaoDeFoco | null {
    const linha = this.banco.prepare(`SELECT ${COLUNAS} FROM sessoes_foco WHERE id = ?`).get(id) as
      LinhaDeSessao | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // RN11: no máximo uma sessão em FOCO ou PAUSA por usuário (o banco também garante).
  buscarAtiva(usuarioId: number): SessaoDeFoco | null {
    const linha = this.banco
      .prepare(
        `SELECT ${COLUNAS} FROM sessoes_foco WHERE usuario_id = ? AND estado IN ('FOCO', 'PAUSA')`,
      )
      .get(usuarioId) as LinhaDeSessao | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  private paraObjeto(linha: LinhaDeSessao): SessaoDeFoco {
    return new SessaoDeFoco(
      linha.id,
      linha.usuario_id,
      criarModo(linha.modo),
      new Date(linha.inicio),
      linha.estado,
      paraData(linha.pausa_inicio),
      paraData(linha.encerrada_em),
      linha.minutos_foco,
    );
  }
}

function paraTexto(data: Date | null): string | null {
  return data === null ? null : data.toISOString();
}

function paraData(texto: string | null): Date | null {
  return texto === null ? null : new Date(texto);
}
