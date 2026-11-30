// Tela App aberto: o app fictício, com cronômetro de uso e o que resta da meta de hoje.
import { useState } from 'react';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { cronometro } from '../relogio';
import type { SituacaoDoApp } from '../tipos';

interface Props {
  app: SituacaoDoApp;
  agora: number; // instante simulado, em ms
  abertoEm: number; // instante simulado da abertura, em ms
  minutosRestantes?: number; // meta restante no momento em que abriu
  aoFechar: () => Promise<void>;
}

export function AppAberto({ app, agora, abertoEm, minutosRestantes, aoFechar }: Props) {
  const [fechando, setFechando] = useState(false);
  const segundosDeUso = (agora - abertoEm) / 1000;
  const restanteAgora =
    minutosRestantes === undefined ? null : Math.max(0, minutosRestantes - segundosDeUso / 60);

  async function fechar() {
    setFechando(true);
    try {
      await aoFechar();
    } finally {
      setFechando(false);
    }
  }

  return (
    <div className="tela tela-app-aberto">
      <div className={`app-aberto-icone categoria-${app.categoria.toLowerCase()}`}><IconeDeApp app={app} /></div>
      <h1>{app.nome}</h1>
      <p className="texto-suave">App fictício do celular simulado</p>

      <div className="cartao app-aberto-tempo">
        <span className="texto-suave">Tempo de uso</span>
        <strong className="cronometro">{cronometro(segundosDeUso)}</strong>
      </div>

      {restanteAgora !== null && (
        <div className={`cartao app-aberto-meta ${restanteAgora <= 0 ? 'esgotada' : ''}`}>
          {restanteAgora > 0
            ? `Restam ${Math.ceil(restanteAgora)} min da sua meta de hoje`
            : 'Você usou todo o tempo de hoje deste app'}
        </div>
      )}

      <button className="botao-principal" disabled={fechando} onClick={fechar}>
        Fechar app
      </button>
    </div>
  );
}
