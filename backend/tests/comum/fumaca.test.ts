// Teste de fumaça: só confere que o Vitest está rodando.
import { describe, expect, it } from 'vitest';

describe('Fumaça', () => {
  it('soma 1 + 1', () => {
    expect(1 + 1).toBe(2);
  });
});
