// M2 — RN05, RN06: grava e lê perfis (perfis_bloqueio), seus apps e suas pausas.
import { Banco } from '../comum/banco.js';
import { ErroDeDominio } from '../comum/erros.js';
import { JanelaHorario } from './JanelaHorario.js';
import { Pausa, PerfilDeBloqueio } from './PerfilDeBloqueio.js';

interface LinhaDePerfil {
  id: number;
  usuario_id: number;
  nome: string;
  inicio: string;
  fim: string;
  dias_semana: string; // '1,2,3,4,5'
  ativo: number; // 0 ou 1
  regras_web: string;
}

interface LinhaDePausa {
  inicio: string;
  fim: string;
}

const COLUNAS = 'id, usuario_id, nome, inicio, fim, dias_semana, ativo, regras_web';

export class RepositorioDePerfis {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listarDoUsuario(usuarioId: number): PerfilDeBloqueio[] {
    const linhas = this.banco
      .prepare(`SELECT ${COLUNAS} FROM perfis_bloqueio WHERE usuario_id = ? ORDER BY id`)
      .all(usuarioId) as LinhaDePerfil[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  buscarPorId(id: number): PerfilDeBloqueio | null {
    const linha = this.banco
      .prepare(`SELECT ${COLUNAS} FROM perfis_bloqueio WHERE id = ?`)
      .get(id) as LinhaDePerfil | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // Grava um perfil novo e devolve o id gerado.
  inserir(perfil: PerfilDeBloqueio): number {
    const dados = perfil.dados();
    const gravar = this.banco.transaction(() => {
      const resultado = this.banco
        .prepare(
          `INSERT INTO perfis_bloqueio (usuario_id, nome, inicio, fim, dias_semana, ativo, regras_web)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          perfil.usuarioId,
          dados.nome,
          dados.inicio,
          dados.fim,
          dados.diasDaSemana.join(','),
          dados.ativo ? 1 : 0,
          JSON.stringify(dados.regrasWeb),
        );
      const id = Number(resultado.lastInsertRowid);
      this.gravarApps(id, dados.apps);
      return id;
    });
    try {
      return gravar();
    } catch (erro) {
      throw traduzirErroDeApp(erro);
    }
  }

  // Grava nome, horário, dias, ativo e a lista de apps de um perfil que já existe.
  salvar(perfil: PerfilDeBloqueio): void {
    const dados = perfil.dados();
    const gravar = this.banco.transaction(() => {
      this.banco
        .prepare(
          `UPDATE perfis_bloqueio SET nome = ?, inicio = ?, fim = ?, dias_semana = ?, ativo = ?, regras_web = ?
           WHERE id = ?`,
        )
        .run(
          dados.nome,
          dados.inicio,
          dados.fim,
          dados.diasDaSemana.join(','),
          dados.ativo ? 1 : 0,
          JSON.stringify(dados.regrasWeb),
          dados.id,
        );
      this.banco.prepare('DELETE FROM perfil_bloqueio_apps WHERE perfil_id = ?').run(dados.id);
      this.gravarApps(dados.id, dados.apps);
    });
    try {
      gravar();
    } catch (erro) {
      throw traduzirErroDeApp(erro);
    }
  }

  remover(id: number): void {
    // ON DELETE CASCADE apaga também os apps e as pausas do perfil.
    this.banco.prepare('DELETE FROM perfis_bloqueio WHERE id = ?').run(id);
  }

  adicionarPausa(perfilId: number, pausa: Pausa): void {
    this.banco
      .prepare('INSERT INTO pausas_bloqueio (perfil_id, inicio, fim) VALUES (?, ?, ?)')
      .run(perfilId, pausa.inicio.toISOString(), pausa.fim.toISOString());
  }

  private gravarApps(perfilId: number, apps: string[]): void {
    const inserir = this.banco.prepare(
      'INSERT INTO perfil_bloqueio_apps (perfil_id, app_id) VALUES (?, ?)',
    );
    for (const appId of apps) {
      inserir.run(perfilId, appId);
    }
  }

  private paraObjeto(linha: LinhaDePerfil): PerfilDeBloqueio {
    const apps = this.banco
      .prepare('SELECT app_id FROM perfil_bloqueio_apps WHERE perfil_id = ? ORDER BY rowid')
      .pluck()
      .all(linha.id) as string[];
    const pausas = this.banco
      .prepare('SELECT inicio, fim FROM pausas_bloqueio WHERE perfil_id = ? ORDER BY inicio')
      .all(linha.id) as LinhaDePausa[];
    return new PerfilDeBloqueio(
      linha.id,
      linha.usuario_id,
      linha.nome,
      apps,
      linha.dias_semana.split(',').map(Number),
      new JanelaHorario(linha.inicio, linha.fim),
      linha.ativo === 1,
      pausas.map((p) => ({ inicio: new Date(p.inicio), fim: new Date(p.fim) })),
      JSON.parse(linha.regras_web),
    );
  }
}

// Um app fora do catálogo faz o banco recusar a chave estrangeira; isso vira um erro de entrada.
function traduzirErroDeApp(erro: unknown): unknown {
  if (erro instanceof Error && erro.message.includes('FOREIGN KEY')) {
    return new ErroDeDominio('ENTRADA_INVALIDA', 'Algum dos apps escolhidos não existe.');
  }
  return erro;
}
