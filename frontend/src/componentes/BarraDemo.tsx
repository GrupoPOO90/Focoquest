// Barra de demo (fora do celular): hora simulada e botões para adiantar o relógio do backend.
import { useState } from 'react';
import { diaLocal, horaLocal } from '../relogio';

interface Props {
  agora: number;
  aoAvancar: (minutos: number) => Promise<void>;
}

const BOTOES = [
  { rotulo: '+5 min', minutos: 5 },
  { rotulo: '+1 h', minutos: 60 },
  { rotulo: '+1 dia', minutos: 24 * 60 },
];

export function BarraDemo({ agora, aoAvancar }: Props) {
  const [ocupado, setOcupado] = useState(false);

  async function avancar(minutos: number) {
    setOcupado(true);
    try {
      await aoAvancar(minutos);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="barra-demo">
      <span className="barra-demo-titulo">Modo demo</span>
      <span className="barra-demo-hora">
        {diaLocal(agora)} · {horaLocal(agora)}
      </span>
      <div className="barra-demo-botoes">
        {BOTOES.map((botao) => (
          <button key={botao.minutos} disabled={ocupado} onClick={() => avancar(botao.minutos)}>
            {botao.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}
