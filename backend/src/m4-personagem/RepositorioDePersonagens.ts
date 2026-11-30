// M4 — RN14, RN16: grava e lê o personagem (tabela personagens, simplificação 4).
import { Banco } from '../comum/banco.js';
import { Personagem } from './Personagem.js';

interface LinhaDePersonagem {
  usuario_id: number;
  xp_total: number;
  xp_hoje: number;
  dia_do_xp: string | null;
  hp: number;
  moedas: number;
  exausto: number;
}

export class RepositorioDePersonagens {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // Devolve o personagem do usuário; na primeira vez cria um com 100 HP.
  carregar(usuarioId: number): Personagem {
    const linha = this.banco
      .prepare(
        `SELECT usuario_id, xp_total, xp_hoje, dia_do_xp, hp, moedas, exausto
         FROM personagens WHERE usuario_id = ?`,
      )
      .get(usuarioId) as LinhaDePersonagem | undefined;
    if (linha === undefined) {
      const novo = Personagem.novo(usuarioId);
      this.banco.prepare('INSERT INTO personagens (usuario_id) VALUES (?)').run(usuarioId);
      return novo;
    }
    return new Personagem({
      usuarioId: linha.usuario_id,
      xpTotal: linha.xp_total,
      xpHoje: linha.xp_hoje,
      diaDoXp: linha.dia_do_xp,
      hp: linha.hp,
      moedas: linha.moedas,
      exausto: linha.exausto === 1,
    });
  }

  salvar(personagem: Personagem): void {
    const dados = personagem.dados();
    this.banco
      .prepare(
        `UPDATE personagens SET xp_total = ?, xp_hoje = ?, dia_do_xp = ?, hp = ?, moedas = ?,
         exausto = ? WHERE usuario_id = ?`,
      )
      .run(
        dados.xpTotal,
        dados.xpHoje,
        dados.diaDoXp,
        dados.hp,
        dados.moedas,
        dados.exausto ? 1 : 0,
        dados.usuarioId,
      );
  }

  adicionarAtalho(usuarioId: number, tipo: 'moedas' | 'xp'): void {
    this.banco.transaction(() => {
      this.carregar(usuarioId);
      if (tipo === 'moedas') {
        this.banco.prepare('UPDATE personagens SET moedas = moedas + 10 WHERE usuario_id = ?').run(usuarioId);
      } else {
        this.banco.prepare('UPDATE personagens SET xp_total = xp_total + 100 WHERE usuario_id = ?').run(usuarioId);
      }
    })();
  }
}
