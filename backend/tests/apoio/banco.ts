// Apoio aos testes: banco em memória já com as migrations e o seed do M1.
import { abrirBanco, Banco } from '../../src/comum/banco.js';
import { seedM1 } from '../../src/seed.js';

export function criarBancoDeTeste(): Banco {
  const banco = abrirBanco(':memory:');
  seedM1(banco, new Date('2026-11-15T12:00:00Z'));
  return banco;
}
