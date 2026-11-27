// M4 — RN16, RN17: itens, inventário, equipar e poção.
import { describe, expect, it } from 'vitest';
import { Inventario } from '../../src/m4-personagem/Inventario.js';
import { criarItem, Item, ItemCosmetico, Pocao } from '../../src/m4-personagem/Item.js';
import { Personagem } from '../../src/m4-personagem/Personagem.js';

const CHAPEU = new ItemCosmetico('chapeu', 'Chapéu', 30, 'CABECA');
const COROA = new ItemCosmetico('coroa', 'Coroa', 150, 'CABECA');
const ESPADA = new ItemCosmetico('espada', 'Espada', 40, 'ARMA');
const POCAO = new Pocao('pocao', 'Poção', 35);

function personagemCom(hp: number): Personagem {
  return new Personagem({ ...Personagem.novo(1).dados(), hp });
}

function equipados(inventario: Inventario): string[] {
  return inventario
    .itens()
    .filter((item) => item.equipado)
    .map((item) => item.id);
}

describe('RN17 — Item (polimorfismo)', () => {
  it('cada tipo de item se descreve do seu jeito', () => {
    const itens: Item[] = [CHAPEU, POCAO];
    expect(itens.map((item) => item.descricao())).toEqual([
      'Cosmético para o espaço de cabeça.',
      'Recupera 30 HP.',
    ]);
    expect(CHAPEU.dados()).toMatchObject({ tipo: 'COSMETICO', espaco: 'CABECA' });
    expect(POCAO.dados()).toMatchObject({ tipo: 'POCAO', espaco: null });
  });
});

describe('RN17 — Inventario', () => {
  it('cosmético repetido → ITEM_JA_POSSUIDO; poções acumulam', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(CHAPEU);
    expect(() => inventario.adicionar(CHAPEU)).toThrow(
      expect.objectContaining({ codigo: 'ITEM_JA_POSSUIDO' }),
    );
    inventario.adicionar(POCAO);
    inventario.adicionar(POCAO);
    expect(inventario.itens().find((item) => item.id === 'pocao')?.quantidade).toBe(2);
  });

  it('equipar troca o item do mesmo espaço e não mexe nos outros', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(CHAPEU);
    inventario.adicionar(COROA);
    inventario.adicionar(ESPADA);
    inventario.equipar('chapeu');
    inventario.equipar('espada');
    inventario.equipar('coroa');
    expect(equipados(inventario).sort()).toEqual(['coroa', 'espada']);
  });

  it('equipar o que não tem → SEM_ITEM; equipar poção → ENTRADA_INVALIDA', () => {
    const inventario = new Inventario(1, []);
    expect(() => inventario.equipar('chapeu')).toThrow(
      expect.objectContaining({ codigo: 'SEM_ITEM' }),
    );
    inventario.adicionar(POCAO);
    expect(() => inventario.equipar('pocao')).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });
});

describe('RN16, RN17 — Pocao', () => {
  it('poção com 90 HP vai a 100 e é consumida', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(POCAO);
    const personagem = personagemCom(90);
    inventario.usarPocao('pocao', personagem);
    expect(personagem.dados().hp).toBe(100);
    expect(inventario.itens()).toEqual([]);
  });

  it('poção com 50 HP vai a 80', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(POCAO);
    const personagem = personagemCom(50);
    inventario.usarPocao('pocao', personagem);
    expect(personagem.dados().hp).toBe(80);
  });

  it('poção sem ter → SEM_ITEM', () => {
    expect(() => new Inventario(1, []).usarPocao('pocao', personagemCom(50))).toThrow(
      expect.objectContaining({ codigo: 'SEM_ITEM' }),
    );
  });

  it('com HP cheio → HP_CHEIO e a poção não é gasta', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(POCAO);
    expect(() => inventario.usarPocao('pocao', personagemCom(100))).toThrow(
      expect.objectContaining({ codigo: 'HP_CHEIO' }),
    );
    expect(inventario.itens()[0].quantidade).toBe(1);
  });
});

describe('RN16, RN17 — casos de erro do inventário', () => {
  it('usar como poção um item que não é poção → ENTRADA_INVALIDA', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(CHAPEU);
    expect(() => inventario.usarPocao('chapeu', personagemCom(50))).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });

  it('usar a última poção a tira do inventário; a próxima vez é SEM_ITEM', () => {
    const inventario = new Inventario(1, []);
    inventario.adicionar(POCAO);
    inventario.usarPocao('pocao', personagemCom(50));
    expect(inventario.itens()).toEqual([]);
    expect(() => inventario.usarPocao('pocao', personagemCom(50))).toThrow(
      expect.objectContaining({ codigo: 'SEM_ITEM' }),
    );
  });
});

describe('RN17 — criarItem (a partir de uma linha do banco)', () => {
  it('cria a classe certa para cada tipo', () => {
    expect(criarItem('pocao', 'Poção', 'POCAO', null, 35)).toBeInstanceOf(Pocao);
    expect(criarItem('chapeu', 'Chapéu', 'COSMETICO', 'CABECA', 30)).toBeInstanceOf(ItemCosmetico);
  });

  it('cosmético sem espaço → ENTRADA_INVALIDA', () => {
    expect(() => criarItem('chapeu', 'Chapéu', 'COSMETICO', null, 30)).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });
});
