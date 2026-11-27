import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Blocker, { blockerDisponivel } from './modules/focoquest-blocker/src';
import type { AppInstalado, StatusNativo, UsoAndroid } from './modules/focoquest-blocker/src';
import {
  api,
  API_BASE_URL,
  ErroDaApi,
} from './src/api';
import type {
  App,
  Categoria,
  Conquista,
  Foco,
  Inventario,
  Item,
  Meta,
  Missao,
  Perfil,
  Personagem,
  Semana,
  UsoApp,
} from './src/api';

type Aba = 'INICIO' | 'BLOQUEIOS' | 'FOCO' | 'RPG' | 'USO';

const cores = {
  fundo: '#0b1118',
  cartao: '#141e29',
  borda: '#243443',
  texto: '#f1f5f9',
  suave: '#94a3b8',
  azul: '#38bdf8',
  verde: '#34d399',
  vermelho: '#fb7185',
  amarelo: '#fbbf24',
};

function Cartao({ titulo, children }: { titulo?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      {titulo ? <Text style={styles.cardTitle}>{titulo}</Text> : null}
      {children}
    </View>
  );
}

function Acao({
  titulo,
  onPress,
  secundario = false,
  desabilitado = false,
}: {
  titulo: string;
  onPress: () => void;
  secundario?: boolean;
  desabilitado?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.button, secundario && styles.buttonSecondary, desabilitado && styles.buttonDisabled]}
    >
      <Text style={[styles.buttonText, secundario && styles.buttonTextSecondary]}>{titulo}</Text>
    </TouchableOpacity>
  );
}

function Tag({ texto, cor = cores.azul }: { texto: string; cor?: string }) {
  return (
    <View style={[styles.tag, { borderColor: `${cor}66`, backgroundColor: `${cor}18` }]}>
      <Text style={[styles.tagText, { color: cor }]}>{texto}</Text>
    </View>
  );
}

function Campo({
  valor,
  onChangeText,
  placeholder,
  keyboardType,
}: {
  valor: string;
  onChangeText: (texto: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'numeric';
}) {
  return (
    <TextInput
      value={valor}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#64748b"
      keyboardType={keyboardType ?? 'default'}
      autoCapitalize="none"
      style={styles.input}
    />
  );
}

export default function AppPrincipal() {
  const [aba, setAba] = useState<Aba>('INICIO');
  const [apps, setApps] = useState<App[]>([]);
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [foco, setFoco] = useState<Foco | undefined>();
  const [personagem, setPersonagem] = useState<Personagem | undefined>();
  const [semana, setSemana] = useState<Semana | undefined>();
  const [usoApps, setUsoApps] = useState<UsoApp[]>([]);
  const [missoes, setMissoes] = useState<{ diarias: Missao[]; semanais: Missao[] }>({ diarias: [], semanais: [] });
  const [conquistas, setConquistas] = useState<Conquista[]>([]);
  const [itens, setItens] = useState<Item[]>([]);
  const [inventario, setInventario] = useState<Inventario | undefined>();
  const [appsInstalados, setAppsInstalados] = useState<AppInstalado[]>([]);
  const [usoAndroid, setUsoAndroid] = useState<UsoAndroid[]>([]);
  const [statusNativo, setStatusNativo] = useState<StatusNativo>({ acessoUso: false, acessibilidade: false });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [agora, setAgora] = useState(Date.now());
  const [categoriaNova, setCategoriaNova] = useState<Categoria>('DISTRACAO');
  const [buscaApp, setBuscaApp] = useState('');
  const [metaRascunho, setMetaRascunho] = useState<Record<string, string>>({});
  const [nomePerfil, setNomePerfil] = useState('Estudo');
  const [inicioPerfil, setInicioPerfil] = useState('08:00');
  const [fimPerfil, setFimPerfil] = useState('12:00');

  const atualizarBase = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [listaApps, listaPerfis, listaMetas, sessaoFoco, ficha, semanaAtual, usoAtual] = await Promise.all([
        api.apps(), api.perfis(), api.metas(), api.focoAtual(), api.personagem(), api.semana(), api.usoApps(),
      ]);
      setApps(listaApps);
      setPerfis(listaPerfis);
      setMetas(listaMetas);
      setFoco(sessaoFoco);
      setPersonagem(ficha);
      setSemana(semanaAtual);
      setUsoApps(usoAtual);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível conectar à API do FocoQuest.');
    } finally {
      setCarregando(false);
    }
  }, []);

  const atualizarAndroid = useCallback(() => {
    if (!blockerDisponivel || !Blocker) return;
    try {
      setStatusNativo(Blocker.getStatus());
      setAppsInstalados(Blocker.getLaunchableApps());
      setUsoAndroid(Blocker.getTodayUsageStats());
    } catch {
      setErro('Não consegui consultar os serviços do Android. Reabra o FocoQuest e tente novamente.');
    }
  }, []);

  useEffect(() => {
    void atualizarBase();
    atualizarAndroid();
    const assinatura = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        atualizarAndroid();
        void atualizarBase();
      }
    });
    return () => assinatura.remove();
  }, [atualizarAndroid, atualizarBase]);

  useEffect(() => {
    if (!blockerDisponivel || !Blocker) return;
    const mapeamentos = apps
      .filter((app) => app.pacoteAndroid !== null)
      .map((app) => ({ pacoteAndroid: app.pacoteAndroid, appId: app.id }));
    try {
      Blocker.configure(API_BASE_URL, JSON.stringify(mapeamentos));
    } catch {
      // A tela de configuração mostra o estado nativo ao retornar das permissões.
    }
  }, [apps]);

  useEffect(() => {
    if (aba !== 'FOCO') return;
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [aba]);

  useEffect(() => {
    if (aba !== 'RPG') return;
    void Promise.all([api.missoes(), api.conquistas(), api.itens(), api.inventario()])
      .then(([m, c, i, inv]) => {
        setMissoes(m);
        setConquistas(c);
        setItens(i);
        setInventario(inv);
      })
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : 'Falha ao carregar o RPG.'));
  }, [aba, mensagem]);

  const executar = async (acao: () => Promise<unknown>, recarregar = true) => {
    setErro('');
    setMensagem('');
    try {
      await acao();
      setMensagem('Alteração salva.');
      if (recarregar) await atualizarBase();
    } catch (e) {
      if (e instanceof ErroDaApi && e.codigo === 'APP_BLOQUEADO') {
        setErro(`Bloqueado: ${e.message}`);
      } else {
        setErro(e instanceof Error ? e.message : 'A ação não foi concluída.');
      }
    }
  };

  const registrarApp = async (app: AppInstalado) => {
    await executar(
      async () => {
        await api.registrarAndroid({ nome: app.nome, pacoteAndroid: app.pacoteAndroid, categoria: categoriaNova });
      },
    );
  };

  const sincronizarPerfis = async (appId: string) => {
    await executar(async () => {
      await Promise.all(
        perfis
          .filter((perfil) => !perfil.apps.includes(appId))
          .map((perfil) => api.editarPerfil({ ...perfil, apps: [...perfil.apps, appId] })),
      );
    });
  };

  const atualizarPerfil = (perfil: Perfil, ativo: boolean) =>
    executar(() => api.ativarPerfil(perfil.id, ativo));

  const iniciarFoco = (modo: Foco['modo']) => executar(async () => {
    setFoco(await api.iniciarFoco(modo));
  });

  const salvarMeta = (appId: string) => {
    const minutos = Number(metaRascunho[appId]);
    if (!Number.isInteger(minutos) || minutos < 1) {
      setErro('Informe um limite diário em minutos maior que zero.');
      return;
    }
    void executar(() => api.definirMeta(appId, minutos));
  };

  const criarPerfil = () => executar(async () => {
    const distrações = apps.filter((app) => app.categoria === 'DISTRACAO').map((app) => app.id);
    await api.criarPerfil({
      nome: nomePerfil.trim() || 'Novo perfil',
      apps: distrações,
      diasDaSemana: [1, 2, 3, 4, 5],
      inicio: inicioPerfil,
      fim: fimPerfil,
    });
  });

  const mapeamentoUso = useMemo(
    () => new Map(usoAndroid.map((uso) => [uso.pacoteAndroid, uso.minutos])),
    [usoAndroid],
  );
  const appsFiltrados = useMemo(() => {
    const termo = buscaApp.trim().toLowerCase();
    return appsInstalados.filter((app) => !termo || app.nome.toLowerCase().includes(termo) || app.pacoteAndroid.toLowerCase().includes(termo));
  }, [appsInstalados, buscaApp]);

  const renderInicio = () => (
    <>
      <Cartao>
        <Text style={styles.eyebrow}>SUA JORNADA DE HOJE</Text>
        <Text style={styles.heroTitle}>Um passo de cada vez.</Text>
        <Text style={styles.muted}>Escolha o próximo bloco e deixe o FocoQuest cuidar das distrações.</Text>
        <View style={styles.rowWrap}>
          <Tag texto={`${personagem?.nivel ?? '—'}º nível`} cor={cores.amarelo} />
          <Tag texto={`HP ${personagem?.hp ?? '—'}/100`} cor={cores.verde} />
          <Tag texto={`${foco?.estado === 'FOCO' ? 'Foco em andamento' : `${apps.filter((app) => app.bloqueado).length} apps bloqueados`}`} />
        </View>
        <Acao titulo={foco?.estado === 'FOCO' ? 'Voltar ao bloco de foco' : 'Iniciar foco de 25 min'} onPress={() => foco?.estado === 'FOCO' ? setAba('FOCO') : void iniciarFoco('POMODORO_25')} />
      </Cartao>
      <View style={styles.metricsRow}>
        <Cartao><Text style={styles.metric}>{semana?.total ?? 0}</Text><Text style={styles.muted}>min de foco na semana</Text></Cartao>
        <Cartao><Text style={styles.metric}>{personagem?.xpHoje ?? 0}</Text><Text style={styles.muted}>XP ganhos hoje</Text></Cartao>
      </View>
      <Cartao titulo="Proteção do Android">
        <Text style={styles.bodyText}>{statusNativo.acessibilidade ? 'Bloqueio nativo ativo. Os apps vinculados consultam as regras do backend.' : 'Ative o serviço de acessibilidade na aba Bloqueios para proteger apps reais.'}</Text>
        <Acao titulo="Configurar apps bloqueados" secundario onPress={() => setAba('BLOQUEIOS')} />
      </Cartao>
      <Cartao titulo="Agora no catálogo">
        {apps.slice(0, 5).map((app) => (
          <View key={app.id} style={styles.listRow}>
            <View style={styles.appIcon}><Text style={styles.appIconText}>{app.icone}</Text></View>
            <View style={styles.flex}><Text style={styles.rowTitle}>{app.nome}</Text><Text style={styles.smallMuted}>{app.categoria.toLowerCase()}</Text></View>
            {app.bloqueado ? <Tag texto="BLOQUEADO" cor={cores.vermelho} /> : <Text style={styles.smallMuted}>livre</Text>}
          </View>
        ))}
      </Cartao>
    </>
  );

  const renderBloqueios = () => (
    <>
      <Cartao titulo="Bloqueio nativo do Android">
        <Text style={styles.bodyText}>
          Para detectar o app em primeiro plano e cobri-lo quando uma regra bloquear, o FocoQuest usa o serviço de Acessibilidade. Ele lê somente o nome do pacote do app aberto; não lê tela, texto digitado ou senhas. O tempo de uso vem da permissão separada de Acesso de uso.
        </Text>
        {!blockerDisponivel ? (
          <View style={styles.notice}><Text style={styles.noticeText}>Este build não contém o módulo Android. Instale o development build com `npm run android`; Expo Go não carrega serviços nativos locais.</Text></View>
        ) : (
          <>
            <View style={styles.permissionRow}><Text style={styles.bodyText}>Acesso de uso</Text><Tag texto={statusNativo.acessoUso ? 'ATIVO' : 'PENDENTE'} cor={statusNativo.acessoUso ? cores.verde : cores.amarelo} /></View>
            {!statusNativo.acessoUso ? <Acao titulo="Conceder acesso de uso" onPress={() => Blocker?.openUsageAccessSettings()} /> : null}
            <View style={styles.permissionRow}><Text style={styles.bodyText}>Serviço de acessibilidade</Text><Tag texto={statusNativo.acessibilidade ? 'ATIVO' : 'PENDENTE'} cor={statusNativo.acessibilidade ? cores.verde : cores.amarelo} /></View>
            {!statusNativo.acessibilidade ? <Acao titulo="Ativar serviço de bloqueio" onPress={() => Blocker?.openAccessibilitySettings()} /> : null}
            <Text style={styles.smallMuted}>O Android abrirá as Configurações. Ative “FocoQuest — bloqueio de apps” e volte para atualizar o estado.</Text>
          </>
        )}
      </Cartao>

      <Cartao titulo="Apps instalados">
        <Text style={styles.bodyText}>Vincule cada app ao catálogo do FocoQuest. Os apps de distração entram na regra de foco; perfis e metas continuam editáveis abaixo.</Text>
        <Campo valor={buscaApp} onChangeText={setBuscaApp} placeholder="Buscar app instalado" />
        <View style={styles.rowWrap}>
          {(['DISTRACAO', 'PRODUTIVIDADE', 'ESSENCIAL'] as Categoria[]).map((categoria) => (
            <TouchableOpacity key={categoria} onPress={() => setCategoriaNova(categoria)} style={[styles.categoryChip, categoriaNova === categoria && styles.categoryChipSelected]}>
              <Text style={[styles.categoryText, categoriaNova === categoria && styles.categoryTextSelected]}>{categoria}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!blockerDisponivel ? <Text style={styles.muted}>A lista de apps aparece no development build Android.</Text> : null}
        {appsFiltrados.slice(0, 60).map((instalado) => {
          const cadastrado = apps.find((app) => app.pacoteAndroid === instalado.pacoteAndroid);
          const minutos = mapeamentoUso.get(instalado.pacoteAndroid) ?? 0;
          return (
            <View key={instalado.pacoteAndroid} style={styles.listRow}>
              <View style={styles.appIcon}><Text style={styles.appIconText}>{instalado.nome.slice(0, 2).toUpperCase()}</Text></View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{instalado.nome}</Text>
                <Text numberOfLines={1} style={styles.smallMuted}>{minutos} min hoje · {instalado.pacoteAndroid}</Text>
                {cadastrado ? <Tag texto={cadastrado.categoria} cor={cadastrado.bloqueado ? cores.vermelho : cores.verde} /> : null}
              </View>
              {cadastrado ? (
                cadastrado.categoria === 'DISTRACAO' && perfis.some((perfil) => !perfil.apps.includes(cadastrado.id))
                  ? <TouchableOpacity onPress={() => void sincronizarPerfis(cadastrado.id)} style={styles.smallAction}><Text style={styles.smallActionText}>Adicionar aos perfis</Text></TouchableOpacity>
                  : <Tag texto="VINCULADO" cor={cores.verde} />
              ) : (
                <TouchableOpacity onPress={() => void registrarApp(instalado)} style={styles.smallAction}><Text style={styles.smallActionText}>Vincular</Text></TouchableOpacity>
              )}
            </View>
          );
        })}
        {blockerDisponivel && appsFiltrados.length === 0 ? <Text style={styles.muted}>Nenhum app encontrado.</Text> : null}
      </Cartao>

      <Cartao titulo="Perfis de horário">
        {perfis.map((perfil) => (
          <View key={perfil.id} style={styles.profileCard}>
            <View style={styles.rowBetween}>
              <View><Text style={styles.rowTitle}>{perfil.nome}</Text><Text style={styles.smallMuted}>{perfil.inicio}–{perfil.fim} · {perfil.apps.length} apps</Text></View>
              <Tag texto={perfil.ativo ? 'ATIVO' : 'PAUSADO'} cor={perfil.ativo ? cores.verde : cores.suave} />
            </View>
            <View style={styles.rowWrap}>
              <Acao titulo={perfil.ativo ? 'Desativar perfil' : 'Ativar perfil'} secundario onPress={() => void atualizarPerfil(perfil, !perfil.ativo)} />
              {[5, 15, 30].map((minutos) => <Acao key={minutos} titulo={`Pausar ${minutos}m`} secundario desabilitado={!perfil.ativo || perfil.pausasRestantesHoje <= 0} onPress={() => void executar(() => api.pausarPerfil(perfil.id, minutos))} />)}
            </View>
            {perfil.pausasRestantesHoje >= 0 ? <Text style={styles.smallMuted}>Pausas restantes hoje: {perfil.pausasRestantesHoje}</Text> : null}
          </View>
        ))}
        <Text style={styles.sectionLabel}>Criar perfil para apps de distração</Text>
        <Campo valor={nomePerfil} onChangeText={setNomePerfil} placeholder="Nome do perfil" />
        <View style={styles.formRow}>
          <View style={styles.flex}><Campo valor={inicioPerfil} onChangeText={setInicioPerfil} placeholder="Início HH:MM" /></View>
          <View style={styles.flex}><Campo valor={fimPerfil} onChangeText={setFimPerfil} placeholder="Fim HH:MM" /></View>
        </View>
        <Text style={styles.smallMuted}>Aplica de segunda a sexta aos apps classificados como distração.</Text>
        <Acao titulo="Criar perfil" onPress={() => void criarPerfil()} />
      </Cartao>

      <Cartao titulo="Metas diárias">
        {apps.filter((app) => app.pacoteAndroid !== null && app.categoria !== 'ESSENCIAL').map((app) => {
          const meta = metas.find((item) => item.appId === app.id);
          return (
            <View key={app.id} style={styles.listRow}>
              <View style={styles.flex}><Text style={styles.rowTitle}>{app.nome}</Text><Text style={styles.smallMuted}>{meta ? `${meta.minutosUsados}/${meta.minutos} min` : 'Sem limite diário'}</Text></View>
              <View style={styles.limitEdit}>
                <TextInput keyboardType="numeric" value={metaRascunho[app.id] ?? (meta ? String(meta.minutos) : '')} onChangeText={(value) => setMetaRascunho({ ...metaRascunho, [app.id]: value })} placeholder="min" placeholderTextColor="#64748b" style={styles.limitInput} />
                <TouchableOpacity onPress={() => salvarMeta(app.id)} style={styles.smallAction}><Text style={styles.smallActionText}>Salvar</Text></TouchableOpacity>
                {meta ? <TouchableOpacity onPress={() => void executar(() => api.removerMeta(app.id))}><Text style={styles.removeText}>Remover</Text></TouchableOpacity> : null}
              </View>
            </View>
          );
        })}
      </Cartao>
    </>
  );

  const renderFoco = () => {
    const restanteMs = foco?.fimPrevisto ? Math.max(0, new Date(foco.fimPrevisto).getTime() - agora) : 0;
    const restante = `${String(Math.floor(restanteMs / 60_000)).padStart(2, '0')}:${String(Math.floor((restanteMs % 60_000) / 1000)).padStart(2, '0')}`;
    return (
      <>
        <Cartao titulo="Tempo de foco">
          {foco && (foco.estado === 'FOCO' || foco.estado === 'PAUSA') ? (
            <>
              <Text style={styles.eyebrow}>{foco.nomeDoModo} · {foco.estado === 'FOCO' ? 'FOCO' : 'PAUSA'}</Text>
              <Text style={styles.timer}>{restante}</Text>
              <Text style={styles.muted}>{foco.estado === 'FOCO' ? 'Os apps de distração vinculados ficam bloqueados durante este bloco.' : 'O bloco de foco terminou. Aproveite a pausa.'}</Text>
              {foco.estado === 'FOCO' ? (
                <View style={styles.rowWrap}>
                  <Acao titulo="Concluir bloco" onPress={() => void executar(() => api.concluirBloco(foco.id))} desabilitado={restanteMs > 0} />
                  <Acao titulo="Interromper" secundario onPress={() => void executar(() => api.interromperFoco(foco.id))} />
                </View>
              ) : (
                <Acao titulo="Encerrar pausa" onPress={() => void executar(() => api.encerrarPausa(foco.id))} desabilitado={restanteMs > 0} />
              )}
            </>
          ) : (
            <>
              <Text style={styles.bodyText}>Escolha um bloco. O bloqueio real dos apps de distração depende de ativar o serviço na aba Bloqueios.</Text>
              <Acao titulo="Pomodoro de 25 minutos" onPress={() => void iniciarFoco('POMODORO_25')} />
              <Acao titulo="Bloco de 50 minutos" secundario onPress={() => void iniciarFoco('POMODORO_50')} />
            </>
          )}
        </Cartao>
        <Cartao titulo="Como o bloco funciona">
          <Text style={styles.bodyText}>Ao tentar abrir um app bloqueado, aparece uma pausa de 10 segundos. Se você decidir continuar, a API registra a pausa ignorada, interrompe o foco e libera esse app por 5 minutos.</Text>
        </Cartao>
      </>
    );
  };

  const renderUso = () => (
    <>
      <Cartao titulo="Foco nesta semana">
        <Text style={styles.metric}>{semana?.total ?? 0} min</Text>
        <Text style={styles.muted}>Semana anterior: {semana?.totalAnterior ?? 0} min{semana?.variacaoPercentual !== null && semana?.variacaoPercentual !== undefined ? ` · ${semana.variacaoPercentual}%` : ''}</Text>
        {semana?.dias.map((dia) => {
          const maximo = Math.max(1, ...semana.dias.map((item) => item.minutos));
          return <View key={dia.dia} style={styles.barRow}><Text style={styles.smallMuted}>{dia.dia.slice(5)}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(2, (dia.minutos / maximo) * 100)}%` }]} /></View><Text style={styles.smallMuted}>{dia.minutos}m</Text></View>;
        })}
      </Cartao>
      <Cartao titulo="Uso acompanhado pela API">
        {usoApps.map((uso) => {
          const app = apps.find((item) => item.id === uso.appId);
          return <View key={uso.appId} style={styles.listRow}><Text style={styles.rowTitle}>{app?.nome ?? uso.nome}</Text><Text style={styles.muted}>{uso.minutos} min</Text></View>;
        })}
        {usoApps.length === 0 ? <Text style={styles.muted}>Sem sessões registradas hoje.</Text> : null}
      </Cartao>
      <Cartao titulo="Tempo de tela do Android">
        <Text style={styles.bodyText}>Lido pelo UsageStatsManager após conceder Acesso de uso. O serviço de acessibilidade registra as sessões usadas pelas regras do FocoQuest.</Text>
        {usoAndroid.slice(0, 12).map((uso) => {
          const instalado = appsInstalados.find((app) => app.pacoteAndroid === uso.pacoteAndroid);
          return <View key={uso.pacoteAndroid} style={styles.listRow}><Text style={styles.rowTitle}>{instalado?.nome ?? uso.pacoteAndroid}</Text><Text style={styles.muted}>{uso.minutos} min</Text></View>;
        })}
        {!statusNativo.acessoUso ? <Text style={styles.smallMuted}>Conceda a permissão na aba Bloqueios.</Text> : null}
      </Cartao>
    </>
  );

  const renderRpg = () => (
    <>
      <Cartao titulo="Personagem">
        <Text style={styles.heroTitle}>{personagem?.estagio ?? 'Aventureiro'} · nível {personagem?.nivel ?? 1}</Text>
        <View style={styles.rowWrap}><Tag texto={`${personagem?.xpTotal ?? 0} XP`} cor={cores.amarelo} /><Tag texto={`${inventario?.moedas ?? personagem?.moedas ?? 0} moedas`} cor={cores.amarelo} /><Tag texto={`${inventario?.hp ?? personagem?.hp ?? 0} HP`} cor={cores.verde} /></View>
        <Text style={styles.smallMuted}>XP de hoje: {personagem?.xpHoje ?? 0}/{personagem?.limiteDiarioDeXp ?? 300}</Text>
      </Cartao>
      <Cartao titulo="Missões">
        {[...missoes.diarias, ...missoes.semanais].map((missao) => {
          const progresso = Math.min(100, Math.round((missao.progresso / Math.max(1, missao.alvo)) * 100));
          return <View key={missao.id} style={styles.mission}>
            <View style={styles.rowBetween}><Text style={styles.rowTitle}>{missao.titulo}</Text><Text style={styles.smallMuted}>{missao.progresso}/{missao.alvo}</Text></View>
            <View style={styles.barTrack}><View style={[styles.barFill, { width: `${progresso}%` }]} /></View>
            <Text style={styles.smallMuted}>{missao.recompensaXp} XP · {missao.recompensaMoedas} moedas</Text>
          </View>;
        })}
        {missoes.diarias.length + missoes.semanais.length === 0 ? <Text style={styles.muted}>Carregando missões…</Text> : null}
      </Cartao>
      <Cartao titulo="Loja">
        {itens.map((item) => <View key={item.id} style={styles.listRow}><View style={styles.flex}><Text style={styles.rowTitle}>{item.nome}</Text><Text style={styles.smallMuted}>{item.preco} moedas · {item.descricao}</Text></View><TouchableOpacity onPress={() => void executar(() => api.comprar(item.id))} style={styles.smallAction}><Text style={styles.smallActionText}>Comprar</Text></TouchableOpacity></View>)}
      </Cartao>
      <Cartao titulo="Conquistas">
        {conquistas.map((conquista) => <View key={conquista.codigo} style={styles.listRow}><View style={styles.flex}><Text style={styles.rowTitle}>{conquista.obtida ? '🏅 ' : '🔒 '}{conquista.nome}</Text><Text style={styles.smallMuted}>{conquista.descricao}</Text></View></View>)}
      </Cartao>
    </>
  );

  const tela = aba === 'INICIO' ? renderInicio() : aba === 'BLOQUEIOS' ? renderBloqueios() : aba === 'FOCO' ? renderFoco() : aba === 'RPG' ? renderRpg() : renderUso();
  const tituloAba: Record<Aba, string> = { INICIO: 'Início', BLOQUEIOS: 'Bloqueios', FOCO: 'Foco', RPG: 'RPG', USO: 'Uso' };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={cores.fundo} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <View><Text style={styles.brand}>FOCOQUEST</Text><Text style={styles.headerTitle}>{tituloAba[aba]}</Text></View>
          <TouchableOpacity onPress={() => { void atualizarBase(); atualizarAndroid(); }} accessibilityLabel="Atualizar dados"><Text style={styles.refresh}>↻</Text></TouchableOpacity>
        </View>
        {erro ? <TouchableOpacity onPress={() => setErro('')} style={styles.errorBanner}><Text style={styles.errorText}>{erro}</Text></TouchableOpacity> : null}
        {mensagem ? <TouchableOpacity onPress={() => setMensagem('')} style={styles.successBanner}><Text style={styles.successText}>{mensagem}</Text></TouchableOpacity> : null}
        {carregando && apps.length === 0 ? <View style={styles.loading}><ActivityIndicator color={cores.azul} /><Text style={styles.muted}>Conectando à API…</Text></View> : (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tela}
            <Text style={styles.apiAddress}>API: {API_BASE_URL}</Text>
          </ScrollView>
        )}
        <View style={styles.tabs}>
          {(['INICIO', 'BLOQUEIOS', 'FOCO', 'RPG', 'USO'] as Aba[]).map((item) => (
            <TouchableOpacity key={item} onPress={() => setAba(item)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: aba === item }}>
              <Text style={[styles.tabText, aba === item && styles.tabTextActive]}>{tituloAba[item]}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontSize: 10, fontWeight: '800', letterSpacing: 2.5, color: cores.azul },
  headerTitle: { marginTop: 4, color: cores.texto, fontSize: 23, fontWeight: '800' },
  refresh: { color: cores.azul, fontSize: 30, paddingHorizontal: 8 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: { backgroundColor: cores.cartao, borderColor: cores.borda, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 12 },
  cardTitle: { color: cores.texto, fontWeight: '800', fontSize: 17, marginBottom: 12 },
  eyebrow: { color: cores.azul, fontWeight: '800', letterSpacing: 1.4, fontSize: 11 },
  heroTitle: { color: cores.texto, fontSize: 24, fontWeight: '800', marginTop: 8, marginBottom: 8 },
  bodyText: { color: '#d7e0ea', fontSize: 14, lineHeight: 21, marginBottom: 10 },
  muted: { color: cores.suave, fontSize: 14, lineHeight: 20 },
  smallMuted: { color: cores.suave, fontSize: 11, lineHeight: 16, marginTop: 3 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10, marginBottom: 8 },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metric: { color: cores.texto, fontWeight: '900', fontSize: 28, marginBottom: 4 },
  tag: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99, marginTop: 5 },
  tagText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.4 },
  button: { backgroundColor: '#0284c7', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginTop: 7, minHeight: 42 },
  buttonSecondary: { backgroundColor: '#1d2c3a', borderWidth: 1, borderColor: '#34495c' },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: 'white', fontSize: 13, fontWeight: '800' },
  buttonTextSecondary: { color: '#cbd5e1' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopColor: '#22313f', borderTopWidth: StyleSheet.hairlineWidth },
  appIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: '#203449', alignItems: 'center', justifyContent: 'center' },
  appIconText: { color: cores.azul, fontSize: 11, fontWeight: '900' },
  rowTitle: { color: cores.texto, fontSize: 13, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  permissionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 4 },
  notice: { backgroundColor: '#3a2c13', borderRadius: 12, borderColor: '#80631f', borderWidth: 1, padding: 12, marginTop: 8 },
  noticeText: { color: '#fcd77e', fontSize: 13, lineHeight: 19 },
  input: { backgroundColor: '#0c141d', borderColor: '#314357', borderWidth: 1, borderRadius: 10, color: cores.texto, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8, minHeight: 42, fontSize: 14 },
  categoryChip: { borderRadius: 30, borderColor: '#334155', borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  categoryChipSelected: { backgroundColor: '#0b4866', borderColor: cores.azul },
  categoryText: { color: cores.suave, fontSize: 9, fontWeight: '800' },
  categoryTextSelected: { color: '#bae6fd' },
  smallAction: { backgroundColor: '#0b4866', borderColor: '#1478a7', borderWidth: 1, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 8, marginLeft: 4 },
  smallActionText: { color: '#bae6fd', fontWeight: '800', fontSize: 10 },
  profileCard: { paddingVertical: 10, borderTopColor: '#22313f', borderTopWidth: StyleSheet.hairlineWidth },
  sectionLabel: { color: '#cbd5e1', fontSize: 13, fontWeight: '800', marginTop: 12 },
  formRow: { flexDirection: 'row', gap: 9 },
  limitEdit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  limitInput: { width: 53, color: cores.texto, textAlign: 'center', backgroundColor: '#0c141d', borderColor: '#314357', borderWidth: 1, borderRadius: 8, paddingVertical: 7 },
  removeText: { color: cores.vermelho, fontSize: 10, marginLeft: 4 },
  timer: { color: cores.texto, fontVariant: ['tabular-nums'], fontSize: 58, fontWeight: '900', textAlign: 'center', marginVertical: 18 },
  barRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 10 },
  barTrack: { flex: 1, height: 9, backgroundColor: '#253647', borderRadius: 99, overflow: 'hidden', marginVertical: 5 },
  barFill: { backgroundColor: cores.azul, height: '100%', borderRadius: 99 },
  mission: { paddingVertical: 11, borderTopColor: '#22313f', borderTopWidth: StyleSheet.hairlineWidth },
  tabs: { flexDirection: 'row', backgroundColor: '#0f1822', borderTopWidth: 1, borderTopColor: cores.borda, paddingBottom: Platform.OS === 'android' ? 4 : 8 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 10, color: '#728397', fontWeight: '700' },
  tabTextActive: { color: cores.azul },
  errorBanner: { backgroundColor: '#4b1f2b', paddingHorizontal: 16, paddingVertical: 10 },
  errorText: { color: '#fecdd3', fontSize: 12 },
  successBanner: { backgroundColor: '#123b31', paddingHorizontal: 16, paddingVertical: 8 },
  successText: { color: '#a7f3d0', fontSize: 12 },
  loading: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center' },
  apiAddress: { textAlign: 'center', color: '#506174', fontSize: 9, paddingVertical: 10 },
});
