export interface RegrasWeb {
  sites: string[];
  palavras: string[];
}

export function interpretarEndereco(entrada: string): URL | null {
  const texto = entrada.trim();
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(texto) ? texto : `https://${texto}`);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
      return url;
    }
  } catch {
    return null;
  }
  return null;
}

function hostname(url: URL) {
  return url.hostname.replace(/\.$/, '');
}

export function normalizarDominio(entrada: string): string | null {
  const url = interpretarEndereco(entrada);
  if (!url) return null;
  const dominio = hostname(url).replace(/^www\./, '');
  const valido = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(dominio);
  return valido ? dominio : null;
}

export function normalizarPalavra(entrada: string) {
  return entrada.trim().replace(/\s+/g, ' ');
}

export function chaveDaPalavra(palavra: string) {
  return normalizarPalavra(palavra).normalize('NFC').toLocaleLowerCase('pt-BR');
}

export function verificarBloqueio(url: URL, regras: RegrasWeb) {
  const host = hostname(url);
  const site = regras.sites.find((dominio) => host === dominio || host.endsWith(`.${dominio}`));
  if (site) return `Site bloqueado: ${site}`;

  const decodificar = (texto: string) => {
    try {
      return decodeURIComponent(texto);
    } catch {
      return texto;
    }
  };
  const endereco = url.origin + decodificar(url.pathname)
    + decodificar(url.search.replace(/\+/g, ' ')) + decodificar(url.hash);
  const enderecos = [chaveDaPalavra(url.href), chaveDaPalavra(endereco)];
  const palavra = regras.palavras.find((item) =>
    enderecos.some((valor) => valor.includes(chaveDaPalavra(item))),
  );
  return palavra ? `Palavra-chave bloqueada: ${palavra}` : null;
}
