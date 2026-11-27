// M2 — RN08: grava e lê as tentativas de abrir apps bloqueados (tabela tentativas_bloqueadas).
import { Banco } from '../comum/banco.js';
import { MotivoDeBloqueio } from '../comum/interfaces.js';
import { TentativaBloqueada } from './TentativaBloqueada.js';

interface LinhaDeTentativa {
  id: number;
  usuario_id: number;
  app_id: string;
  motivo: MotivoDeBloqueio;
  ocorrida_em: string;
  ignorada_em: string | null;
  liberado_ate: string | null;
}

export class RepositorioDeTentativas {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // Grava uma tentativa nova e devolve o id gerado.
  inserir(usuarioId: number, appId: string, motivo: MotivoDeBloqueio, ocorridaEm: Date): number {
    const resultado = this.banco
      .prepare(
        `INSERT INTO tentativas_bloqueadas (usuario_id, app_id, motivo, ocorrida_em)
         VALUES (?, ?, ?, ?)`,
      )
      .run(usuarioId, appId, motivo, ocorridaEm.toISOString());
    return Number(resultado.lastInsertRowid);
  }

  buscarPorId(id: number): TentativaBloqueada | null {
    const linha = this.banco
      .prepare(
        `SELECT id, usuario_id, app_id, motivo, ocorrida_em, ignorada_em, liberado_ate
         FROM tentativas_bloqueadas WHERE id = ?`,
      )
      .get(id) as LinhaDeTentativa | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // Grava o resultado de TentativaBloqueada.ignorar.
  salvar(tentativa: TentativaBloqueada): void {
    this.banco
      .prepare('UPDATE tentativas_bloqueadas SET ignorada_em = ?, liberado_ate = ? WHERE id = ?')
      .run(
        paraTexto(tentativa.getIgnoradaEm()),
        paraTexto(tentativa.getLiberadoAte()),
        tentativa.id,
      );
  }

  // RN08: existe uma liberação deste app que ainda vale no instante?
  // Datas em texto ISO (UTC) podem ser comparadas como texto.
  temLiberacaoValida(usuarioId: number, appId: string, instante: Date): boolean {
    const linha = this.banco
      .prepare(
        `SELECT 1 FROM tentativas_bloqueadas
         WHERE usuario_id = ? AND app_id = ? AND liberado_ate > ?`,
      )
      .get(usuarioId, appId, instante.toISOString());
    return linha !== undefined;
  }

  private paraObjeto(linha: LinhaDeTentativa): TentativaBloqueada {
    return new TentativaBloqueada(
      linha.id,
      linha.usuario_id,
      linha.app_id,
      linha.motivo,
      new Date(linha.ocorrida_em),
      paraData(linha.ignorada_em),
      paraData(linha.liberado_ate),
    );
  }
}

function paraTexto(data: Date | null): string | null {
  return data === null ? null : data.toISOString();
}

function paraData(texto: string | null): Date | null {
  return texto === null ? null : new Date(texto);
}
