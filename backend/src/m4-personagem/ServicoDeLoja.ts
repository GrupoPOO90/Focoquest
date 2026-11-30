// M4 — RN16, RN17: catálogo, compra com moedas, equipar cosméticos e usar poções.
import { Banco } from '../comum/banco.js';
import { ErroDeDominio } from '../comum/erros.js';
import { Inventario, ItemDoInventario } from './Inventario.js';
import { DadosDoItem } from './Item.js';
import { Personagem } from './Personagem.js';
import { RepositorioDeInventario } from './RepositorioDeInventario.js';
import { RepositorioDeItens } from './RepositorioDeItens.js';
import { RepositorioDePersonagens } from './RepositorioDePersonagens.js';

export interface ResultadoDaLoja {
  hp: number;
  moedas: number;
  inventario: ItemDoInventario[];
}

export class ServicoDeLoja {
  private readonly banco: Banco;
  private readonly itens: RepositorioDeItens;
  private readonly inventarios: RepositorioDeInventario;
  private readonly personagens: RepositorioDePersonagens;

  constructor(
    banco: Banco,
    itens: RepositorioDeItens,
    inventarios: RepositorioDeInventario,
    personagens: RepositorioDePersonagens,
  ) {
    this.banco = banco;
    this.itens = itens;
    this.inventarios = inventarios;
    this.personagens = personagens;
  }

  catalogo(): DadosDoItem[] {
    return this.itens.listar().map((item) => item.dados());
  }

  inventario(usuarioId: number): ResultadoDaLoja {
    return this.resultado(
      this.personagens.carregar(usuarioId),
      this.inventarios.carregar(usuarioId),
    );
  }

  // RN17: só compra com saldo (SALDO_INSUFICIENTE); cosmético repetido → ITEM_JA_POSSUIDO.
  comprar(usuarioId: number, itemId: string): ResultadoDaLoja {
    const item = this.itens.buscar(itemId);
    if (item === null) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Item não encontrado.');
    }
    const personagem = this.personagens.carregar(usuarioId);
    const inventario = this.inventarios.carregar(usuarioId);
    inventario.adicionar(item);
    personagem.gastarMoedas(item.preco);
    this.salvarJuntos(personagem, inventario);
    return this.resultado(personagem, inventario);
  }

  equipar(usuarioId: number, itemId: string): ResultadoDaLoja {
    return this.banco.transaction(() => {
      const inventario = this.inventarios.carregar(usuarioId);
      inventario.equipar(itemId);
      this.inventarios.salvar(inventario);
      return this.resultado(this.personagens.carregar(usuarioId), inventario);
    })();
  }

  desequipar(usuarioId: number, itemId: string): ResultadoDaLoja {
    return this.banco.transaction(() => {
      const inventario = this.inventarios.carregar(usuarioId);
      inventario.desequipar(itemId);
      this.inventarios.salvar(inventario);
      return this.resultado(this.personagens.carregar(usuarioId), inventario);
    })();
  }

  // RN16: a poção recupera 30 HP; personagem e inventário mudam juntos.
  usarPocao(usuarioId: number, itemId: string): ResultadoDaLoja {
    const personagem = this.personagens.carregar(usuarioId);
    const inventario = this.inventarios.carregar(usuarioId);
    inventario.usarPocao(itemId, personagem);
    this.salvarJuntos(personagem, inventario);
    return this.resultado(personagem, inventario);
  }

  // Transação: ou grava os dois, ou nenhum (não dá para perder moedas sem ganhar o item).
  private salvarJuntos(personagem: Personagem, inventario: Inventario): void {
    const gravar = this.banco.transaction(() => {
      this.personagens.salvar(personagem);
      this.inventarios.salvar(inventario);
    });
    gravar();
  }

  private resultado(personagem: Personagem, inventario: Inventario): ResultadoDaLoja {
    const dados = personagem.dados();
    return { hp: dados.hp, moedas: dados.moedas, inventario: inventario.itens() };
  }
}
