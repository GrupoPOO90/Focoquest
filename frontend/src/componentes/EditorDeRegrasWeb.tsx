import { useState, type FormEvent } from 'react';
import { chaveDaPalavra, normalizarDominio, normalizarPalavra, type RegrasWeb } from '../bloqueioWeb';
import { IconeFontAwesome } from './IconeFontAwesome';

export function EditorDeRegrasWeb({ tipo, valores, aoAlterar }: {
  tipo: keyof RegrasWeb;
  valores: string[];
  aoAlterar: (valores: string[]) => void;
}) {
  const [entrada, setEntrada] = useState('');
  const [erro, setErro] = useState('');
  const sites = tipo === 'sites';

  function adicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valor = sites ? normalizarDominio(entrada) : normalizarPalavra(entrada);
    if (!valor || valor.length < 2) {
      setErro(sites ? 'Digite um domínio válido, como youtube.com.' : 'Digite ao menos dois caracteres.');
      return;
    }
    if (valores.some((item) => chaveDaPalavra(item) === chaveDaPalavra(valor))) {
      setErro(sites ? 'Este domínio já está na lista.' : 'Esta palavra-chave já está na lista.');
      return;
    }
    aoAlterar([...valores, valor].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    setEntrada('');
  }

  return (
    <>
      <p className="vazio">
        {sites
          ? 'Bloqueia domínios e subdomínios no navegador simulado.'
          : 'Bloqueia endereços que contêm a palavra ou expressão.'}
      </p>
      <form className="regra-formulario" onSubmit={adicionar}>
        <label className="campo">
          {sites ? 'Domínio' : 'Palavra-chave'}
          <input
            autoComplete="off"
            inputMode={sites ? 'url' : 'text'}
            placeholder={sites ? 'youtube.com' : 'shorts'}
            value={entrada}
            onChange={(evento) => {
              setEntrada(evento.target.value);
              setErro('');
            }}
            required
          />
        </label>
        <button className="botao-secundario destaque" type="submit">Adicionar</button>
      </form>
      {erro && <p className="regra-erro" role="alert">{erro}</p>}
      {valores.length === 0 ? (
        <p className="vazio">{sites ? 'Nenhum site bloqueado.' : 'Nenhuma palavra-chave bloqueada.'}</p>
      ) : (
        <ul className="lista-regras-web">
          {valores.map((item) => (
            <li key={item}>
              <IconeFontAwesome nome={sites ? 'globe' : 'hashtag'} />
              <strong>{item}</strong>
              <button
                className="botao-secundario perigo"
                aria-label={`Remover ${item}`}
                onClick={() => {
                aoAlterar(valores.filter((valor) => valor !== item));
                setErro('');
              }}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
