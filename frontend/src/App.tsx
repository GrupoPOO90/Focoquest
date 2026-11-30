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
import { Estatisticas } from './telas/Estatisticas';
import { Foco } from './telas/Foco';
import { FluxoDeBloqueio } from './telas/FluxoDeBloqueio';
import type { EdicaoDeBloqueio } from './telas/Bloqueios';
import { Navegador } from './telas/Navegador';
import { PausaConsciente } from './telas/PausaConsciente';
import { Principal } from './telas/Principal';
import { Rpg } from './telas/Rpg';
import { Simulacao } from './telas/Simulacao';
import type { Alarme, Conquista, Missao, MotivoDeBloqueio, Personagem, SituacaoDoApp, Streak } from './tipos';

const INTERVALO_DE_CONSULTA_MS = 30 * 1000;

type Sobreposta =
  | { tipo: 'navegador' }
  | { tipo: 'editar-bloqueio'; bloqueio: EdicaoDeBloqueio }
  | { tipo: 'limite'; app: SituacaoDoApp; contagem?: boolean }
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
  const [equipados, setEquipados] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [alarme, setAlarme] = useState<Alarme | null>(null);
  const encerrandoPorLimite = useRef<number | null>(null);
  const proximoToast = useRef(1);
  const filaDeAtalhos = useRef<Promise<void>>(Promise.resolve());

  const mostrarToast = useCallback((texto: string, tipo: Toast['tipo']) => {
    const id = proximoToast.current++;
    setToasts((lista) => [...lista, { id, texto, tipo }]);
    setTimeout(() => setToasts((lista) => lista.filter((t) => t.id !== id)), 5000);
  }, []);

  const mostrarErro = useCallback(
    (erro: unknown) => mostrarToast(erro instanceof Error ? erro.message : 'Algo deu errado.', 'bloqueio'),
    [mostrarToast],
  );

  useEffect(() => {
    function aoPressionar(evento: KeyboardEvent) {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey || evento.isComposing) return;
      const alvo = evento.target;
      if (alvo instanceof HTMLElement && (alvo.isContentEditable || alvo.closest('input, textarea, select, [contenteditable="true"]'))) return;
      const tecla = evento.key.toLowerCase();
      if (tecla !== 'm' && tecla !== 'x') return;
      const tipo = tecla === 'm' ? 'moedas' : 'xp';
      filaDeAtalhos.current = filaDeAtalhos.current.then(async () => {
        try {
          await api.atalhoPersonagem(tipo);
          mostrarToast(tipo === 'moedas' ? '+10 moedas' : '+100 XP', 'sucesso');
          recarregar();
        } catch (erro) {
          mostrarErro(erro);
        }
      });
    }
    window.addEventListener('keydown', aoPressionar);
    return () => window.removeEventListener('keydown', aoPressionar);
  }, [mostrarErro, mostrarToast, recarregar]);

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
    Promise.all([api.apps(), api.personagem(), api.streak(), api.inventario()])
      .then(([novosApps, novoPersonagem, novaStreak, loja]) => {
        setApps(novosApps);
        setPersonagem(novoPersonagem);
        setStreak(novaStreak);
        setEquipados(loja.inventario.filter((item) => item.equipado).map((item) => item.id));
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

  // Toasts de missão concluída e de conquista nova: compara com o que já tinha visto.
  // Na primeira consulta só memoriza, para não anunciar o que veio do seed.
  const missoesVistas = useRef<Set<number> | null>(null);
  const conquistasVistas = useRef<Set<string> | null>(null);
  useEffect(() => {
    function conferir() {
      Promise.all([api.missoes(), api.conquistas()])
        .then(([missoes, conquistas]) => {
          anunciarMissoes([...missoes.diarias, ...missoes.semanais]);
          anunciarConquistas(conquistas);
        })
        .catch(() => undefined);
    }
    function anunciarMissoes(missoes: Missao[]) {
      const concluidas = missoes.filter((m) => m.estado === 'CONCLUIDA');
      const vistas = missoesVistas.current;
      if (vistas !== null) {
        for (const missao of concluidas) {
          if (!vistas.has(missao.id)) {
            mostrarToast(`Missão concluída: +${missao.recompensaXp} XP e ${missao.recompensaMoedas} moedas`, 'sucesso');
          }
        }
      }
      missoesVistas.current = new Set([...(vistas ?? []), ...concluidas.map((m) => m.id)]);
    }
    function anunciarConquistas(conquistas: Conquista[]) {
      const obtidas = conquistas.filter((c) => c.obtida);
      const vistas = conquistasVistas.current;
      if (vistas !== null) {
        for (const conquista of obtidas) {
          if (!vistas.has(conquista.codigo)) {
            mostrarToast(`Conquista: ${conquista.nome}!`, 'sucesso');
          }
        }
      }
      conquistasVistas.current = new Set([...(vistas ?? []), ...obtidas.map((c) => c.codigo)]);
    }
    conferir();
    const id = setInterval(conferir, INTERVALO_DE_CONSULTA_MS);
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
      const metas = await api.metas();
      if (metas.some((meta) => meta.appId === app.id && meta.status === 'ESTOURADO')) {
        setSobreposta({ tipo: 'limite', app });
        recarregar();
        return;
      }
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
        if (erro.corpo.motivo === 'CONTAGEM') {
          setSobreposta({ tipo: 'limite', app, contagem: true });
          return;
        }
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
    if (encerrandoPorLimite.current === sessaoUsoId) return;
    encerrandoPorLimite.current = sessaoUsoId;
    try {
      await api.fecharUso(sessaoUsoId);
    } catch (erro) {
      mostrarErro(erro);
      encerrandoPorLimite.current = null;
      return;
    }
    setSobreposta(null);
    recarregar();
    encerrandoPorLimite.current = null;
  }

  useEffect(() => {
    if (sobreposta?.tipo !== 'app') return;
    const { app, sessaoUsoId } = sobreposta;
    let cancelado = false;
    let consultando = false;

    async function verificarLimite() {
      if (consultando || encerrandoPorLimite.current === sessaoUsoId) return;
      consultando = true;
      try {
        const metas = await api.metas();
        if (cancelado || !metas.some((meta) => meta.appId === app.id && meta.status === 'ESTOURADO')) return;
        encerrandoPorLimite.current = sessaoUsoId;
        await api.fecharUso(sessaoUsoId);
        if (!cancelado) {
          setSobreposta((atual) => atual?.tipo === 'app' && atual.sessaoUsoId === sessaoUsoId
            ? { tipo: 'limite', app }
            : atual);
          recarregar();
        }
      } catch (erro) {
        if (!cancelado) mostrarErro(erro);
      } finally {
        encerrandoPorLimite.current = null;
        consultando = false;
      }
    }

    void verificarLimite();
    const id = setInterval(verificarLimite, 1000);
    return () => { cancelado = true; clearInterval(id); };
  }, [sobreposta, mostrarErro, recarregar]);

  function conteudo() {
    const propsDeTela: PropsDeTela = {
      agora,
      versao,
      recarregar,
      avisar: mostrarToast,
      mostrarErro,
      apps,
    };
    if (sobreposta?.tipo === 'editar-bloqueio') {
      return <FluxoDeBloqueio {...propsDeTela} bloqueio={sobreposta.bloqueio} aoSair={() => setSobreposta(null)} />;
    }
    if (sobreposta?.tipo === 'navegador') {
      return <Navegador aoVoltar={() => setSobreposta(null)} />;
    }
    if (sobreposta?.tipo === 'limite') {
      return (
        <div className="tela tela-pausa">
          <span className="pausa-selo">{sobreposta.app.nome} está bloqueado</span>
          <p className="pausa-motivo">{sobreposta.contagem ? 'O limite diário de aberturas deste aplicativo foi atingido.' : 'O limite diário deste aplicativo foi atingido.'}</p>
          <button className="botao-principal" onClick={() => { setSobreposta(null); recarregar(); }}>Voltar</button>
        </div>
      );
    }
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
    switch (aba) {
      case 'principal':
        return (
          <Principal
            {...propsDeTela}
            personagem={personagem}
            streak={streak}
            equipados={equipados}
            aoIniciarFoco={() => setAba('foco')}
            aoEditarBloqueio={(bloqueio) => setSobreposta({ tipo: 'editar-bloqueio', bloqueio })}
          />
        );
      case 'foco':
        return <Foco {...propsDeTela} />;
      case 'estatisticas':
        return <Estatisticas {...propsDeTela} />;
      case 'rpg':
        return <Rpg {...propsDeTela} />;
      case 'simulacao':
        return <Simulacao apps={apps} aoAbrirApp={abrirApp} aoAbrirNavegador={() => setSobreposta({ tipo: 'navegador' })} />;
    }
  }

  return (
    <div className={demo ? 'pagina pagina-com-demo' : 'pagina'}>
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
