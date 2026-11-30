import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { interpretarEndereco, verificarBloqueio } from '../bloqueioWeb';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';

export function Navegador({ aoVoltar }: { aoVoltar: () => void }) {
  const [endereco, setEndereco] = useState('');
  const [resultado, setResultado] = useState<{ texto: string; bloqueado: boolean } | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [jogando, setJogando] = useState(false);

  async function consultar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (consultando) return;
    const url = interpretarEndereco(endereco);
    if (!url) {
      setResultado({ texto: 'Digite um endereço válido, como example.com.', bloqueado: false });
      return;
    }
    setConsultando(true);
    setResultado(null);
    try {
      const perfis = await api.perfis();
      for (const perfil of perfis) {
        if (!perfil.bloqueandoAgora || !perfil.regrasWeb) continue;
        const bloqueio = verificarBloqueio(url, perfil.regrasWeb);
        if (bloqueio) {
          setResultado({ texto: `${bloqueio} · Bloqueio ${perfil.nome}`, bloqueado: true });
          return;
        }
      }
      const contagem = await api.visitarEndereco(url.href);
      if (contagem.bloqueado) {
        setResultado({ texto: `Limite de aberturas atingido: ${contagem.valor}`, bloqueado: true });
        return;
      }
      if (url.hostname.replace(/\.$/, '') === 'doom.com') {
        setJogando(true);
        return;
      }
      setResultado({ texto: 'Endereço permitido.', bloqueado: false });
    } catch {
      setResultado({ texto: 'Não foi possível verificar os bloqueios. Tente novamente.', bloqueado: false });
    } finally {
      setConsultando(false);
    }
  }

  if (jogando) {
    return (
      <div className="tela tela-doom">
        <button className="link" onClick={() => setJogando(false)}>‹ Voltar ao navegador</button>
        <iframe
          className="doom-jogo"
          title="Doom"
          src="https://silentspacemarine.com/"
          allow="fullscreen; gamepad"
          allowFullScreen
        />
        <a className="link" href="https://silentspacemarine.com/" target="_blank" rel="noreferrer">
          Abrir Doom em outra aba
        </a>
      </div>
    );
  }

  return (
    <div className="tela">
      <div><button className="link" onClick={aoVoltar}>‹ Voltar</button></div>
      <h1><IconeFontAwesome nome="globe" /> Navegador simulado</h1>
      <form className="cartao regras-web" onSubmit={consultar}>
        <label className="campo">
          Endereço
          <input
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="google.com"
            value={endereco}
            disabled={consultando}
            onChange={(evento) => {
              setEndereco(evento.target.value);
              setResultado(null);
            }}
            required
          />
        </label>
        <button className="botao-secundario destaque" type="submit" disabled={consultando}>
          {consultando ? 'Verificando…' : 'Verificar endereço'}
        </button>
      </form>
      <div role="status">
        {resultado && (
          <div className={resultado.bloqueado ? 'cartao resultado-web bloqueado' : 'cartao resultado-web'}>
            {resultado.bloqueado && <IconeFontAwesome nome="lock" />} {resultado.texto}
          </div>
        )}
      </div>
    </div>
  );
}
