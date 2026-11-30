import { ErroDeDominio } from '../comum/erros.js';

export interface RegrasWeb {
  sites: string[];
  palavras: string[];
}

const DOMINIO = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

export function lerRegrasWeb(entrada: unknown): RegrasWeb {
  if (typeof entrada !== 'object' || entrada === null) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe as listas de sites e palavras-chave.');
  }
  const { sites, palavras } = entrada as Record<string, unknown>;
  if (!Array.isArray(sites) || !sites.every((site) => typeof site === 'string' && DOMINIO.test(site))) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe uma lista de domínios válidos.');
  }
  if (!Array.isArray(palavras) || !palavras.every((palavra) => typeof palavra === 'string' && palavra.trim().length >= 2)) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe palavras-chave com pelo menos dois caracteres.');
  }
  const normalizadas = new Map<string, string>();
  for (const palavra of palavras as string[]) {
    const valor = palavra.trim().replace(/\s+/g, ' ').normalize('NFC');
    const chave = valor.toLocaleLowerCase('pt-BR');
    if (!normalizadas.has(chave)) normalizadas.set(chave, valor);
  }
  return { sites: [...new Set<string>(sites)], palavras: [...normalizadas.values()] };
}
