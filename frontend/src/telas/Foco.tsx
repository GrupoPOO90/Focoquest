// Tela Tempo de foco (RN11): escolha do modo, timer circular, pausa e desistência.
// O timer usa inicio e fimPrevisto da API e a hora simulada, então anda junto com o relógio de demo.
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { cronometro } from '../relogio';
import { useDados, type PropsDeTela } from '../contexto';
import { cores } from '../tema';
import type { ModoDeFoco, SessaoDeFoco } from '../tipos';

const MODOS: { modo: ModoDeFoco; foco: number; pausa: number }[] = [
  { modo: 'POMODORO_25', foco: 25, pausa: 5 },
  { modo: 'POMODORO_50', foco: 50, pausa: 10 },
];

// RN14: 1 XP por minuto de foco + 10 de bônus pelo bloco completo.
function xpDoModo(modo: ModoDeFoco): number {
  const minutos = modo === 'POMODORO_25' ? 25 : 50;
  return minutos + 10;
}

export function Foco({ agora, versao, recarregar, avisar, mostrarErro, apps }: PropsDeTela) {
  const carregada = useDados(() => api.focoAtual(), [versao], mostrarErro);
  const [sessao, setSessao] = useState<SessaoDeFoco | null>(null);
  const [modo, setModo] = useState<ModoDeFoco>('POMODORO_25');
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const transicaoFeita = useRef<string>('');

  useEffect(() => {
    setSessao(carregada ?? null);
  }, [carregada]);

  const ativa = sessao !== null && (sessao.estado === 'FOCO' || sessao.estado === 'PAUSA') ? sessao : null;
  const fim = ativa?.fimPrevisto ? Date.parse(ativa.fimPrevisto) : 0;
  const comeco = ativa
    ? Date.parse(ativa.estado === 'PAUSA' && ativa.inicioDaPausa ? ativa.inicioDaPausa : ativa.inicio)
    : 0;
  const restanteMs = Math.max(0, fim - agora);

  async function executar(acao: () => Promise<SessaoDeFoco | undefined>, mensagem?: string) {
    setOcupado(true);
    try {
      const nova = await acao();
      setSessao(nova ?? null);
      if (mensagem) avisar(mensagem, 'sucesso');
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    } finally {
      setOcupado(false);
    }
  }

  // Ao zerar: em FOCO conclui o bloco (vira PAUSA); em PAUSA encerra a sessão. Uma vez por fase.
  useEffect(() => {
    if (!ativa || restanteMs > 0 || ocupado) return;
    const chave = `${ativa.id}-${ativa.estado}`;
    if (transicaoFeita.current === chave) return;
    transicaoFeita.current = chave;
    if (ativa.estado === 'FOCO') {
      void executar(() => api.concluirBloco(ativa.id), `Bloco concluído! +${xpDoModo(ativa.modo)} XP`);
    } else {
      void executar(() => api.encerrarPausa(ativa.id), 'Pausa encerrada. Bom trabalho!');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativa?.id, ativa?.estado, restanteMs, ocupado]);

  const bloqueadosAgora = apps.filter((app) => app.bloqueado);

  // null = ainda carregando; undefined = sem sessão em andamento (204).
  if (carregada === null) {
    return <div className="tela texto-suave">Carregando…</div>;
  }

  return (
    <div className="tela tela-foco">
      <h1>Tempo de foco</h1>

      {ativa === null ? (
        <>
          <div className="modos">
            {MODOS.map((item) => (
              <button
                key={item.modo}
                className={item.modo === modo ? 'cartao modo ativo' : 'cartao modo'}
                onClick={() => setModo(item.modo)}
              >
                <strong>
                  {item.foco}/{item.pausa}
                </strong>
                <span className="texto-suave">
                  {item.foco} min de foco, {item.pausa} de pausa
                </span>
                <span className="modo-xp">+{xpDoModo(item.modo)} XP</span>
              </button>
            ))}
          </div>
          <TimerCircular fracao={1} rotulo="Pronto" tempo={cronometro(MODOS.find((m) => m.modo === modo)!.foco * 60)} cor={cores.destaque} />
          <button
            className="botao-principal"
            disabled={ocupado}
            onClick={() => executar(() => api.iniciarFoco(modo))}
          >
            Iniciar foco
          </button>
        </>
      ) : (
        <>
          <TimerCircular
            fracao={fim > comeco ? restanteMs / (fim - comeco) : 0}
            rotulo={ativa.estado === 'FOCO' ? 'Foco' : 'Pausa'}
            tempo={cronometro(restanteMs / 1000)}
            cor={ativa.estado === 'FOCO' ? cores.destaque : cores.sucesso}
          />
          {ativa.estado === 'FOCO' ? (
            <>
              <p className="foco-xp">+{xpDoModo(ativa.modo)} XP ao concluir</p>
              {confirmando ? (
                <div className="cartao confirmacao">
                  <p>Desistir agora? O bloco não termina e você não ganha XP.</p>
                  <div className="linha-botoes">
                    <button className="botao-principal" onClick={() => setConfirmando(false)}>
                      Continuar focando
                    </button>
                    <button
                      className="botao-perigo"
                      disabled={ocupado}
                      onClick={() => {
                        setConfirmando(false);
                        void executar(() => api.interromperFoco(ativa.id), 'Sessão interrompida.');
                      }}
                    >
                      Desistir
                    </button>
                  </div>
                </div>
              ) : (
                <button className="botao-perigo" onClick={() => setConfirmando(true)}>
                  Desistir (sem XP)
                </button>
              )}
            </>
          ) : (
            <>
              <p className="foco-xp">Respire, alongue-se, beba água.</p>
              <button
                className="botao-principal"
                disabled={ocupado}
                onClick={() => executar(() => api.encerrarPausa(ativa.id), 'Pausa encerrada. Bom trabalho!')}
              >
                Pular pausa
              </button>
            </>
          )}
        </>
      )}

      <div className="cartao">
        <span className="texto-suave">Bloqueados agora</span>
        {bloqueadosAgora.length === 0 ? (
          <p className="vazio">Nenhum app bloqueado neste momento.</p>
        ) : (
          <div className="mini-apps">
            {bloqueadosAgora.map((app) => (
              <span key={app.id} className={`mini-app categoria-${app.categoria.toLowerCase()}`} title={app.nome} role="img" aria-label={app.nome}>
                <IconeDeApp app={app} />
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TimerCircular({ fracao, rotulo, tempo, cor }: { fracao: number; rotulo: string; tempo: string; cor: string }) {
  const raio = 92;
  const circunferencia = 2 * Math.PI * raio;
  return (
    <div className="timer">
      <svg viewBox="0 0 220 220" width="220" height="220">
        <circle cx="110" cy="110" r={raio} fill="none" stroke={cores.cartao} strokeWidth="12" />
        <circle
          cx="110"
          cy="110"
          r={raio}
          fill="none"
          stroke={cor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia * (1 - fracao)}
          transform="rotate(-90 110 110)"
          style={{ transition: 'stroke-dashoffset 0.9s linear' }}
        />
      </svg>
      <div className="timer-texto">
        <span className="timer-rotulo" style={{ color: cor }}>
          {rotulo}
        </span>
        <strong className="timer-tempo">{tempo}</strong>
      </div>
    </div>
  );
}
