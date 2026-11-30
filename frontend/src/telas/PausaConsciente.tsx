// Tela de pausa consciente (RN08): motivo do bloqueio e 10 s de respiração antes de liberar.
import { useEffect, useState } from 'react';
import type { MotivoDeBloqueio, SituacaoDoApp } from '../tipos';

const DURACAO_S = 10;

const MOTIVOS: Record<MotivoDeBloqueio, string> = {
  AGENDA: 'Este é um horário que você reservou para outras coisas. Um perfil de bloqueio está ativo agora.',
  FOCO: 'Você está no meio de uma sessão de foco. Abrir este app agora vai interromper o seu Pomodoro.',
  META: 'Você já usou todo o tempo que combinou consigo mesmo para este app hoje.',
  CONTAGEM: 'Você já atingiu o limite de aberturas deste app hoje.',
};

// Inspire 4 s, segure 2 s, expire 4 s. Devolve a fase e o tamanho do círculo (0,55 a 1).
function respiracao(segundos: number): { fase: string; escala: number } {
  if (segundos < 4) {
    return { fase: 'Inspire', escala: 0.55 + 0.45 * (segundos / 4) };
  }
  if (segundos < 6) {
    return { fase: 'Segure', escala: 1 };
  }
  if (segundos < DURACAO_S) {
    return { fase: 'Expire', escala: 1 - 0.45 * ((segundos - 6) / 4) };
  }
  return { fase: 'Pronto', escala: 0.55 };
}

interface Props {
  app: SituacaoDoApp;
  motivo: MotivoDeBloqueio;
  aoVoltar: () => void;
  aoAbrirMesmoAssim: () => Promise<void>;
}

export function PausaConsciente({ app, motivo, aoVoltar, aoAbrirMesmoAssim }: Props) {
  const [inicio] = useState(() => performance.now());
  const [segundos, setSegundos] = useState(0);
  const [abrindo, setAbrindo] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      const passados = (performance.now() - inicio) / 1000;
      setSegundos(Math.min(passados, DURACAO_S));
      if (passados >= DURACAO_S) {
        clearInterval(id);
      }
    }, 100);
    return () => clearInterval(id);
  }, [inicio]);

  const terminou = segundos >= DURACAO_S;
  const { fase, escala } = respiracao(segundos);

  async function abrir() {
    setAbrindo(true);
    try {
      await aoAbrirMesmoAssim();
    } finally {
      setAbrindo(false);
    }
  }

  return (
    <div className="tela tela-pausa">
      <span className="pausa-selo">{app.nome} está bloqueado</span>
      <p className="pausa-motivo">{MOTIVOS[motivo]}</p>

      <div className="respiracao">
        <div className="respiracao-circulo" style={{ transform: `scale(${escala})` }} />
        <div className="respiracao-texto">
          <strong>{fase}</strong>
          <span>{terminou ? 'Respirou fundo?' : `${Math.ceil(DURACAO_S - segundos)} s`}</span>
        </div>
      </div>

      <div className="pausa-botoes">
        <button className="botao-principal" onClick={aoVoltar}>
          Voltar
        </button>
        <button className="botao-perigo" disabled={!terminou || abrindo} onClick={abrir}>
          Abrir mesmo assim (−10 HP)
        </button>
      </div>
    </div>
  );
}
