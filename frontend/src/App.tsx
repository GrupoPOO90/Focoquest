// Estado da aplicação: aba atual, tela sobreposta (app aberto ou pausa consciente), dados da
// tela Principal, relógio de demo, toasts e alarmes. As telas só desenham e chamam callbacks.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ErroDaApi } from './api';
import { BannerDeAlarme, Toasts, type Toast } from './componentes/Avisos';
import { BarraDemo } from './componentes/BarraDemo';
import { Celular, type Aba } from './componentes/Celular';
import { agoraSimulado, useAgora } from './relogio';
import { AppAberto } from './telas/AppAberto';
import type { PropsDeTela } from './contexto';
import { Bloqueios } from './telas/Bloqueios';
import { EmBreve } from './telas/EmBreve';
import { Estatisticas } from './telas/Estatisticas';
import { Foco } from './telas/Foco';
import { PausaConsciente } from './telas/PausaConsciente';
import { Principal } from './telas/Principal';
import type { Alarme, MotivoDeBloqueio, Personagem, SituacaoDoApp, Streak } from './tipos';

const INTERVALO_DE_CONSULTA_MS = 30 * 1000;

type Sobreposta =
  | { tipo: 'app'; app: SituacaoDoApp; sessaoUsoId: number; abertoEm: number; minutosRestantes?: number }
  | { tipo: 'pausa'; app: SituacaoDoApp; motivo: MotivoDeBloqueio; tentativaId: number }
  | null;

export function App() {
  const [demo, setDemo] = useState(false);
  const [deslocamento, setDeslocamento] = useState(0);
  const agora = useAgora(deslocamento);

  const [aba, setAba] = useState<Aba>('principal');
  const [sobreposta, setSobreposta] = useState<Sobreposta>(null);
  // Muda sempre que os dados podem ter mudado (ação do usuário ou relógio adiantado).
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  const [apps, setApps] = useState<SituacaoDoApp[]>([]);
  const [personagem, setPersonagem] = useState<Personagem | null>(null);
  const [streak, setStreak] = useState<Streak | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [alarme, setAlarme] = useState<Alarme | null>(null);
  const proximoToast = useRef(1);

  const mostrarToast = useCallback((texto: string, tipo: Toast['tipo']) => {
    const id = proximoToast.current++;
    setToasts((lista) => [...lista, { id, texto, tipo }]);
    setTimeout(() => setToasts((lista) => lista.filter((t) => t.id !== id)), 5000);
  }, []);

  const mostrarErro = useCallback(
    (erro: unknown) => mostrarToast(erro instanceof Error ? erro.message : 'Algo deu errado.', 'bloqueio'),
    [mostrarToast],
  );

  // Barra de demo só aparece se o backend tiver as rotas de demo (DEMO=true).
  useEffect(() => {
    api
      .relogioDemo()
      .then((relogio) => {
        setDemo(true);
        setDeslocamento(Date.parse(relogio.agora) - Date.now());
      })
      .catch(() => setDemo(false));
  }, []);

  // Dados da tela Principal.
  useEffect(() => {
    Promise.all([api.apps(), api.personagem(), api.streak()])
      .then(([novosApps, novoPersonagem, novaStreak]) => {
        setApps(novosApps);
        setPersonagem(novoPersonagem);
        setStreak(novaStreak);
      })
      .catch(mostrarErro);
  }, [versao, mostrarErro]);

  // Avisos de meta (toasts) e alarmes de horário de pico: a cada 30 s e depois de cada mudança.
  const nomeDoApp = useCallback(
    (appId: string) => apps.find((app) => app.id === appId)?.nome ?? appId,
    [apps],
  );
  const nomeDoAppRef = useRef(nomeDoApp);
  nomeDoAppRef.current = nomeDoApp;

  useEffect(() => {
    function consultar() {
      api
        .avisosDeMeta()
        .then((avisos) => {
          for (const aviso of avisos) {
            const nome = nomeDoAppRef.current(aviso.appId);
            if (aviso.status === 'ESTOURADO') {
              mostrarToast(`${nome}: a meta de ${aviso.minutos} min de hoje acabou`, 'bloqueio');
            } else {
              mostrarToast(`${nome}: 80% da meta — restam ${aviso.minutosRestantes} min`, 'aviso');
            }
          }
        })
        .catch(() => undefined);
      api
        .alarmesPendentes()
        .then((pendentes) => {
          if (pendentes.length > 0) {
            setAlarme(pendentes[0]);
          }
        })
        .catch(() => undefined);
    }
    consultar();
    const id = setInterval(consultar, INTERVALO_DE_CONSULTA_MS);
    return () => clearInterval(id);
  }, [versao, mostrarToast]);

  async function avancarRelogio(minutos: number) {
    try {
      const relogio = await api.avancarRelogio(minutos);
      setDeslocamento(Date.parse(relogio.agora) - Date.now());
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  async function abrirApp(app: SituacaoDoApp) {
    try {
      const aberto = await api.abrirApp(app.id);
      setSobreposta({
        tipo: 'app',
        app,
        sessaoUsoId: aberto.sessaoUsoId,
        abertoEm: agoraSimulado(deslocamento),
        minutosRestantes: aberto.minutosRestantes,
      });
      recarregar();
    } catch (erro) {
      // RN08: app bloqueado → 423 com o motivo e a tentativa; vai para a pausa consciente.
      if (erro instanceof ErroDaApi && erro.status === 423) {
        setSobreposta({
          tipo: 'pausa',
          app,
          motivo: erro.corpo.motivo as MotivoDeBloqueio,
          tentativaId: Number(erro.corpo.tentativaId),
        });
        return;
      }
      mostrarErro(erro);
    }
  }

  async function ignorarPausa(app: SituacaoDoApp, tentativaId: number) {
    try {
      await ignorarComUmaNovaTentativa(tentativaId);
      mostrarToast('−10 HP. O app fica liberado por 5 minutos.', 'bloqueio');
      await abrirApp(app);
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  async function fecharApp(sessaoUsoId: number) {
    try {
      await api.fecharUso(sessaoUsoId);
    } catch (erro) {
      mostrarErro(erro);
    }
    setSobreposta(null);
    recarregar();
  }

  function conteudo() {
    if (sobreposta?.tipo === 'app') {
      return (
        <AppAberto
          app={sobreposta.app}
          agora={agora}
          abertoEm={sobreposta.abertoEm}
          minutosRestantes={sobreposta.minutosRestantes}
          aoFechar={() => fecharApp(sobreposta.sessaoUsoId)}
        />
      );
    }
    if (sobreposta?.tipo === 'pausa') {
      return (
        <PausaConsciente
          key={sobreposta.tentativaId}
          app={sobreposta.app}
          motivo={sobreposta.motivo}
          aoVoltar={() => {
            setSobreposta(null);
            recarregar();
          }}
          aoAbrirMesmoAssim={() => ignorarPausa(sobreposta.app, sobreposta.tentativaId)}
        />
      );
    }
    const propsDeTela: PropsDeTela = {
      agora,
      versao,
      recarregar,
      avisar: mostrarToast,
      mostrarErro,
      apps,
    };
    switch (aba) {
      case 'principal':
        return (
          <Principal
            apps={apps}
            personagem={personagem}
            streak={streak}
            aoAbrirApp={abrirApp}
            aoIniciarFoco={() => setAba('foco')}
          />
        );
      case 'foco':
        return <Foco {...propsDeTela} />;
      case 'bloqueios':
        return <Bloqueios {...propsDeTela} />;
      case 'estatisticas':
        return <Estatisticas {...propsDeTela} />;
      case 'rpg':
        return <EmBreve titulo="RPG" prompt="F3" />;
    }
  }

  return (
    <div className="pagina">
      {demo && <BarraDemo agora={agora} aoAvancar={avancarRelogio} />}
      <Celular
        agora={agora}
        demo={demo}
        aba={aba}
        aoTrocarAba={(novaAba) => {
          setAba(novaAba);
          recarregar();
        }}
        mostrarAbas={sobreposta === null}
      >
        {alarme && (
          <BannerDeAlarme
            nomeDoApp={nomeDoApp(alarme.appId)}
            horario={alarme.horario}
            aoFechar={() => setAlarme(null)}
          />
        )}
        {conteudo()}
        <Toasts toasts={toasts} />
      </Celular>
    </div>
  );
}

// O backend mede os 10 s pelo relógio dele; se ainda faltar uma fração, tenta de novo em 1 s.
async function ignorarComUmaNovaTentativa(tentativaId: number): Promise<void> {
  try {
    await api.ignorarPausa(tentativaId);
  } catch (erro) {
    if (erro instanceof ErroDaApi && erro.codigo === 'PAUSA_INCOMPLETA') {
      await new Promise((resolver) => setTimeout(resolver, 1000));
      await api.ignorarPausa(tentativaId);
      return;
    }
    throw erro;
  }
}
