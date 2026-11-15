// M1 — RN04: grava e lê os alarmes (tabela alarmes).
import { Banco } from '../comum/banco.js';
import { ErroDeDominio } from '../comum/erros.js';
import { Alarme } from './Alarme.js';

interface LinhaDeAlarme {
  id: number;
  usuario_id: number;
  app_id: string;
  horario: string;
  ativo: number;
  ultimo_disparo: string | null;
}

const COLUNAS = 'id, usuario_id, app_id, horario, ativo, ultimo_disparo';

export class RepositorioDeAlarmes {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listarDoUsuario(usuarioId: number): Alarme[] {
    const linhas = this.banco
      .prepare(`SELECT ${COLUNAS} FROM alarmes WHERE usuario_id = ? ORDER BY horario`)
      .all(usuarioId) as LinhaDeAlarme[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  buscarPorId(id: number): Alarme | null {
    const linha = this.banco.prepare(`SELECT ${COLUNAS} FROM alarmes WHERE id = ?`).get(id) as
      LinhaDeAlarme | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // RN04: no máximo um alarme por app; o banco também garante com UNIQUE (usuario_id, app_id).
  inserir(alarme: Alarme): number {
    const dados = alarme.dados();
    try {
      const resultado = this.banco
        .prepare('INSERT INTO alarmes (usuario_id, app_id, horario, ativo) VALUES (?, ?, ?, ?)')
        .run(alarme.usuarioId, dados.appId, dados.horario, dados.ativo ? 1 : 0);
      return Number(resultado.lastInsertRowid);
    } catch (erro) {
      if (erro instanceof Error && erro.message.includes('UNIQUE')) {
        throw new ErroDeDominio('ALARME_EXISTENTE', 'Este app já tem um alarme.');
      }
      throw erro;
    }
  }

  salvar(alarme: Alarme): void {
    const dados = alarme.dados();
    const disparo = dados.ultimoDisparo === null ? null : dados.ultimoDisparo.toISOString();
    this.banco
      .prepare('UPDATE alarmes SET horario = ?, ativo = ?, ultimo_disparo = ? WHERE id = ?')
      .run(dados.horario, dados.ativo ? 1 : 0, disparo, dados.id);
  }

  remover(id: number): void {
    this.banco.prepare('DELETE FROM alarmes WHERE id = ?').run(id);
  }

  private paraObjeto(linha: LinhaDeAlarme): Alarme {
    const disparo = linha.ultimo_disparo === null ? null : new Date(linha.ultimo_disparo);
    return new Alarme(
      linha.id,
      linha.usuario_id,
      linha.app_id,
      linha.horario,
      linha.ativo === 1,
      disparo,
    );
  }
}
