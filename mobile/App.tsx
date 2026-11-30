import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  ActivityIndicator,
  AppState,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Blocker, { blockerDisponivel } from './modules/focoquest-blocker/src';
import type { AppInstalado, StatusNativo, UsoAndroid } from './modules/focoquest-blocker/src';
import { PersonagemPixel } from './src/PersonagemPixel';
import { FontAwesomeIcon } from './src/FontAwesomeIcon';
import {
  api,
  API_BASE_URL,
  ErroDaApi,
} from './src/api';
import type {
  App,
  Alarme,
  Categoria,
  Conquista,
  Foco,
  Inventario,
  LimiteDeAberturas,
  LimiteDeAberturasWeb,
  Item,
  Meta,
  Missao,
  Perfil,
  Personagem,
  Semana,
  Streak,
  UsoApp,
} from './src/api';

type Aba = 'BLOQUEIO' | 'ESTRITO' | 'INSIGHTS' | 'PERFIL';
type RotaFluxo = 'NOVO_BLOQUEIO' | 'TEMPO_ATIVO' | 'REVISAO' | 'ESCOLHER_APPS' | 'LIMITE' | 'CONTAGEM' | 'ANDROID' | 'JORNADA' | 'REGRAS_GLOBAIS';
type AbaSeletor = 'APPS' | 'WEBS' | 'PALAVRAS';
type OpcaoApp = {
  chave: string;
  nome: string;
  pacoteAndroid: string | null;
  appId: string | null;
  categoria: string;
  iconeUri: string | null;
};

const diasSemana = [
  { valor: 0, rotulo: 'D' },
  { valor: 1, rotulo: 'S' },
  { valor: 2, rotulo: 'T' },
  { valor: 3, rotulo: 'Q' },
  { valor: 4, rotulo: 'Q' },
  { valor: 5, rotulo: 'S' },
  { valor: 6, rotulo: 'S' },
];

const cores = {
  fundo: '#1E1E2A',
  cartao: '#2C2C3E',
  borda: '#4A4A5E',
  texto: '#E8E6F0',
  suave: '#A9A6B8',
  azul: '#BB86FC',
  verde: '#03DAC6',
  vermelho: '#CF6679',
  amarelo: '#FFB74D',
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
      placeholderTextColor={cores.suave}
      keyboardType={keyboardType ?? 'default'}
      autoCapitalize="none"
      accessibilityLabel={placeholder}
      style={styles.input}
    />
  );
}

function TelaFocoQuest() {
  const [aba, setAba] = useState<Aba>('BLOQUEIO');
  const [rotaFluxo, setRotaFluxo] = useState<RotaFluxo | null>(null);
  const [rotaAnteriorSeletor, setRotaAnteriorSeletor] = useState<'REVISAO' | 'LIMITE' | 'CONTAGEM' | 'REGRAS_GLOBAIS'>('REVISAO');
  const [rotaAnteriorLimite, setRotaAnteriorLimite] = useState<'NOVO_BLOQUEIO' | null>(null);
  const [abaSeletor, setAbaSeletor] = useState<AbaSeletor>('APPS');
  const [apps, setApps] = useState<App[]>([]);
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [limitesDeAberturas, setLimitesDeAberturas] = useState<LimiteDeAberturas[]>([]);
  const [limitesDeAberturasWeb, setLimitesDeAberturasWeb] = useState<LimiteDeAberturasWeb[]>([]);
  const [quantidadeAberturas, setQuantidadeAberturas] = useState('5');
  const [streak, setStreak] = useState<Streak | null>(null);
  const [alarmes, setAlarmes] = useState<Alarme[]>([]);
  const [foco, setFoco] = useState<Foco | undefined>();
  const [personagem, setPersonagem] = useState<Personagem | undefined>();
  const [semana, setSemana] = useState<Semana | undefined>();
  const [periodoEstatisticas, setPeriodoEstatisticas] = useState<'hoje' | 'semana' | 'tendencia'>('hoje');
  const [tendencia, setTendencia] = useState<Semana[]>([]);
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
  const [perfilEmEdicao, setPerfilEmEdicao] = useState<Perfil | null>(null);
  const [intervalos, setIntervalos] = useState([{ inicio: '08:00', fim: '12:00' }]);
  const [diasSelecionados, setDiasSelecionados] = useState([1, 2, 3, 4, 5]);
  const [diaInteiro, setDiaInteiro] = useState(false);
  const [appsSelecionados, setAppsSelecionados] = useState<string[]>([]);
  const [limiteMinutos, setLimiteMinutos] = useState('60');
  const [metaEmEdicao, setMetaEmEdicao] = useState<string | null>(null);
  const [buscaSeletor, setBuscaSeletor] = useState('');
  const [dominiosBloqueados, setDominiosBloqueados] = useState<string[]>(() => {
    try { return blockerDisponivel && Blocker ? Blocker.getBlockedSites() : []; } catch { return []; }
  });
  const [dominioRascunho, setDominioRascunho] = useState('');
  const [sitesDaAgenda, setSitesDaAgenda] = useState<string[]>([]);
  const [palavrasDaAgenda, setPalavrasDaAgenda] = useState<string[]>([]);
  const [palavrasChaveBloqueadas, setPalavrasChaveBloqueadas] = useState<string[]>(() => {
    try { return blockerDisponivel && Blocker ? Blocker.getBlockedKeywords?.() ?? [] : []; } catch { return []; }
  });
  const [palavraChaveRascunho, setPalavraChaveRascunho] = useState('');

  useEffect(() => {
    if (aba !== 'INSIGHTS') return;
    let ativo = true;
    Promise.all([
      api.usoApps(periodoEstatisticas === 'hoje' ? 'hoje' : 'semana'),
      ...(periodoEstatisticas === 'tendencia' ? [Promise.all([3, 2, 1, 0].map((indice) => api.semana(indice)))] : []),
    ]).then(([uso, historico]) => {
      if (!ativo) return;
      setUsoApps(uso);
      if (historico) setTendencia(historico);
    }).catch((e: unknown) => {
      if (ativo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar as estatísticas.');
    });
    return () => { ativo = false; };
  }, [aba, periodoEstatisticas]);

  const atualizarBase = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [listaApps, listaPerfis, listaMetas, listaAlarmes, sessaoFoco, ficha, semanaAtual, usoAtual, inventarioAtual, aberturas, streakAtual, aberturasWeb] = await Promise.all([
        api.apps(), api.perfis(), api.metas(), api.alarmes(), api.focoAtual(), api.personagem(), api.semana(), api.usoApps(periodoEstatisticas === 'hoje' ? 'hoje' : 'semana'), api.inventario(), api.limitesDeAberturas(), api.streak(), api.limitesDeAberturasWeb(),
      ]);
      setApps(listaApps);
      setPerfis(listaPerfis);
      setMetas(listaMetas);
      setLimitesDeAberturas(aberturas);
      setLimitesDeAberturasWeb(aberturasWeb);
      setStreak(streakAtual);
      setAlarmes(listaAlarmes);
      setFoco(sessaoFoco);
      setPersonagem(ficha);
      setSemana(semanaAtual);
      setUsoApps(usoAtual);
      setInventario(inventarioAtual);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível conectar à API do FocoQuest.');
    } finally {
      setCarregando(false);
    }
  }, [periodoEstatisticas]);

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

  const configurarBloqueadorNativo = useCallback(() => {
    if (!blockerDisponivel || !Blocker) return;
    const mapeamentos = apps
      .filter((app) => app.pacoteAndroid !== null)
      .map((app) => ({ pacoteAndroid: app.pacoteAndroid, appId: app.id }));
    Blocker.configure(API_BASE_URL, JSON.stringify(mapeamentos), JSON.stringify(dominiosBloqueados));
    Blocker.configureBlockedKeywords?.(JSON.stringify(palavrasChaveBloqueadas));
  }, [apps, dominiosBloqueados, palavrasChaveBloqueadas]);

  useEffect(() => {
    try {
      configurarBloqueadorNativo();
    } catch {
      // A tela de configuração mostra o estado nativo ao retornar das permissões.
    }
  }, [configurarBloqueadorNativo]);

  useEffect(() => {
    if (aba !== 'ESTRITO') return;
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [aba]);

  useEffect(() => {
    if (aba !== 'PERFIL') return;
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

  const editarMeta = (meta: Meta) => {
    setMetaEmEdicao(meta.appId);
    setLimiteMinutos(String(meta.minutos));
    setRotaAnteriorLimite(null);
    setRotaFluxo('LIMITE');
  };

  const mapeamentoUso = useMemo(
    () => new Map(usoAndroid.map((uso) => [uso.pacoteAndroid, uso.minutos])),
    [usoAndroid],
  );
  const idsEquipados = useMemo(
    () => (inventario?.inventario ?? []).filter((item) => item.equipado && item.tipo === 'COSMETICO').map((item) => item.id),
    [inventario],
  );
  const appsFiltrados = useMemo(() => {
    const termo = buscaApp.trim().toLowerCase();
    return appsInstalados.filter((app) => !termo || app.nome.toLowerCase().includes(termo) || app.pacoteAndroid.toLowerCase().includes(termo));
  }, [appsInstalados, buscaApp]);

  const opcoesApps = useMemo<OpcaoApp[]>(() => {
    if (!blockerDisponivel) return [];
    return appsInstalados.map((instalado) => {
      const cadastrado = apps.find((app) => app.pacoteAndroid === instalado.pacoteAndroid);
      return {
        chave: instalado.pacoteAndroid,
        nome: instalado.nome,
        pacoteAndroid: instalado.pacoteAndroid,
        appId: cadastrado?.id ?? null,
        categoria: cadastrado?.categoria ?? 'DISTRACAO',
        iconeUri: instalado.iconeUri || null,
      };
    });
  }, [apps, appsInstalados]);

  const opcoesAppsFiltradas = useMemo(() => {
    const termo = buscaSeletor.trim().toLocaleLowerCase('pt-BR');
    return opcoesApps.filter((opcao) => !termo || opcao.nome.toLocaleLowerCase('pt-BR').includes(termo));
  }, [buscaSeletor, opcoesApps]);

  const alternarAppSelecionado = (chave: string) => {
    setAppsSelecionados((atuais) => atuais.includes(chave)
      ? atuais.filter((item) => item !== chave)
      : [...atuais, chave]);
  };

  const alternarDia = (dia: number) => {
    setDiasSelecionados((atuais) => atuais.includes(dia)
      ? atuais.filter((item) => item !== dia)
      : [...atuais, dia].sort((a, b) => a - b));
  };

  const prepararNovoAgendamento = (rota: 'NOVO_BLOQUEIO' | 'TEMPO_ATIVO') => {
    setPerfilEmEdicao(null);
    setNomePerfil('Estudo');
    setIntervalos([{ inicio: '08:00', fim: '12:00' }]);
    setDiasSelecionados([1, 2, 3, 4, 5]);
    setDiaInteiro(false);
    setAppsSelecionados([]);
    setSitesDaAgenda([]);
    setPalavrasDaAgenda([]);
    setRotaFluxo(rota);
  };

  const editarBloqueio = (perfil: Perfil) => {
    setPerfilEmEdicao(perfil);
    setNomePerfil(perfil.nome);
    setIntervalos([{ inicio: perfil.inicio, fim: perfil.fim === '24:00' ? '23:59' : perfil.fim }]);
    setDiaInteiro(perfil.inicio === '00:00' && perfil.fim === '24:00');
    setDiasSelecionados(perfil.diasDaSemana);
    setAppsSelecionados(perfil.apps.map((id) => {
      const opcao = opcoesApps.find((item) => item.appId === id);
      return opcao?.chave ?? id;
    }));
    setSitesDaAgenda(perfil.regrasWeb?.sites ?? []);
    setPalavrasDaAgenda(perfil.regrasWeb?.palavras ?? []);
    setRotaFluxo('REVISAO');
  };

  const voltarFluxo = () => {
    if (rotaFluxo === 'ESCOLHER_APPS') {
      setRotaFluxo(rotaAnteriorSeletor);
      return;
    }
    if (rotaFluxo === 'REVISAO') setRotaFluxo('TEMPO_ATIVO');
    else if (rotaFluxo === 'TEMPO_ATIVO') setRotaFluxo('NOVO_BLOQUEIO');
    else if (rotaFluxo === 'CONTAGEM') setRotaFluxo('NOVO_BLOQUEIO');
    else if (rotaFluxo === 'LIMITE') {
      setMetaEmEdicao(null);
      setRotaFluxo(rotaAnteriorLimite);
    }
    else if (rotaFluxo === 'ANDROID' || rotaFluxo === 'JORNADA') setRotaFluxo(null);
    else if (rotaFluxo === 'NOVO_BLOQUEIO') setRotaFluxo(null);
    else setRotaFluxo(null);
  };

  const abrirSeletorApps = (retorno: 'REVISAO' | 'LIMITE' | 'CONTAGEM' | 'REGRAS_GLOBAIS', abaInicial: AbaSeletor = 'APPS') => {
    if (retorno === 'REGRAS_GLOBAIS') {
      setSitesDaAgenda(dominiosBloqueados);
      setPalavrasDaAgenda(palavrasChaveBloqueadas);
    }
    setRotaAnteriorSeletor(retorno);
    setAbaSeletor(abaInicial);
    setBuscaSeletor('');
    setRotaFluxo('ESCOLHER_APPS');
  };

  const adicionarDominio = () => {
    const dominio = dominioRascunho.trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .split(/[/?#]/)[0]
      .replace(/^www\./, '')
      .replace(/:\d+$/, '');
    const valido = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(dominio);
    if (!valido) {
      setErro('Digite um domínio válido, como example.com.');
      return;
    }
    setErro('');
    setSitesDaAgenda((atuais) => atuais.includes(dominio) ? atuais : [...atuais, dominio].sort());
    setDominioRascunho('');
  };

  const adicionarPalavraChave = () => {
    const palavra = palavraChaveRascunho.trim().replace(/\s+/g, ' ');
    if (palavra.length < 2) {
      setErro('Digite uma palavra-chave com pelo menos 2 caracteres.');
      return;
    }
    setErro('');
    setPalavrasDaAgenda((atuais) => atuais.some((item) => item.toLocaleLowerCase('pt-BR') === palavra.toLocaleLowerCase('pt-BR'))
      ? atuais
      : [...atuais, palavra].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    setPalavraChaveRascunho('');
  };

  const resolverIdsSelecionados = async () => {
    const selecionados = opcoesApps.filter((opcao) => appsSelecionados.includes(opcao.chave));
    const ids: string[] = [];
    for (const opcao of selecionados) {
      if (opcao.appId) {
        ids.push(opcao.appId);
      } else if (opcao.pacoteAndroid) {
        const cadastrado = await api.registrarAndroid({
          nome: opcao.nome,
          pacoteAndroid: opcao.pacoteAndroid,
          categoria: 'DISTRACAO',
        });
        ids.push(cadastrado.id);
      }
    }
    for (const chave of appsSelecionados) {
      if (perfilEmEdicao?.apps.includes(chave) && !opcoesApps.some((opcao) => opcao.chave === chave)) {
        ids.push(chave);
      }
    }
    return [...new Set(ids)];
  };

  const salvarAgendamento = async () => {
    setErro('');
    setMensagem('');
    const temRegraSelecionada = appsSelecionados.length > 0 || sitesDaAgenda.length > 0 || palavrasDaAgenda.length > 0;
    if (!temRegraSelecionada) {
      setErro('Escolha ao menos um app, site ou palavra-chave para bloquear.');
      return;
    }
    if (diasSelecionados.length === 0) {
      setErro('Selecione pelo menos um dia da semana.');
      return;
    }
    const faixas = diaInteiro ? [{ inicio: '00:00', fim: '24:00' }] : intervalos;
    if (faixas.some((faixa) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(faixa.inicio) || !(faixa.fim === '24:00' || /^([01]\d|2[0-3]):[0-5]\d$/.test(faixa.fim)) || faixa.inicio === faixa.fim)) {
      setErro('Confira os horários. Use HH:MM e escolha horários diferentes.');
      return;
    }
    try {
      const ids = await resolverIdsSelecionados();
      if (appsSelecionados.length > 0 && ids.length === 0) throw new Error('Não foi possível vincular os apps selecionados ao catálogo.');
      if (perfilEmEdicao) {
        if (faixas.length !== 1) throw new Error('Use uma faixa de horário ao editar este bloqueio.');
        await api.editarPerfil({
          ...perfilEmEdicao,
          nome: nomePerfil.trim() || 'Bloqueio',
          apps: ids,
          regrasWeb: { sites: sitesDaAgenda, palavras: palavrasDaAgenda },
          diasDaSemana: diasSelecionados,
          inicio: faixas[0].inicio,
          fim: faixas[0].fim,
        });
        setMensagem('Bloqueio atualizado.');
        setRotaFluxo(null);
        await atualizarBase();
        return;
      }
      for (let indice = 0; indice < faixas.length; indice += 1) {
        const faixa = faixas[indice];
        const perfilCriado = await api.criarPerfil({
          nome: faixas.length === 1 ? (nomePerfil.trim() || 'Novo bloqueio') : `${nomePerfil.trim() || 'Novo bloqueio'} ${indice + 1}`,
          apps: ids,
          regrasWeb: { sites: sitesDaAgenda, palavras: palavrasDaAgenda },
          diasDaSemana: diasSelecionados,
          inicio: faixa.inicio,
          fim: faixa.fim,
        });
        setPerfis((atuais) => atuais.some((perfil) => perfil.id === perfilCriado.id) ? atuais : [...atuais, perfilCriado]);
      }
      setMensagem('Agendamento criado.');
      setRotaFluxo(null);
      await atualizarBase();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível criar o agendamento.');
    }
  };

  const salvarLimitesSelecionados = async () => {
    const minutos = Number(limiteMinutos);
    if (!Number.isInteger(minutos) || minutos < 1 || (!metaEmEdicao && appsSelecionados.length === 0)) {
      setErro('Selecione ao menos um app e informe um limite em minutos maior que zero.');
      return;
    }
    if (!metaEmEdicao && (sitesDaAgenda.length > 0 || palavrasDaAgenda.length > 0)) {
      setErro('Limites por site e palavra-chave ainda não estão disponíveis. Remova esses itens para salvar.');
      return;
    }
    setErro('');
    try {
      const ids = metaEmEdicao ? [metaEmEdicao] : await resolverIdsSelecionados();
      if (ids.length === 0) throw new Error('Não foi possível vincular os apps selecionados ao catálogo.');
      const limitesAtualizados = metaEmEdicao
        ? [await api.definirMeta(metaEmEdicao, minutos)]
        : await api.criarLimites(ids, minutos);
      setMetas((atuais) => {
        const porApp = new Map(atuais.map((meta) => [meta.appId, meta]));
        limitesAtualizados.forEach((meta) => porApp.set(meta.appId, meta));
        return [...porApp.values()];
      });
      setMensagem(metaEmEdicao ? 'Limite diário atualizado.' : 'Limite diário salvo.');
      setMetaEmEdicao(null);
      setRotaFluxo(null);
      await atualizarBase();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar o limite.');
    }
  };

  const salvarContagem = async () => {
    const quantidade = Number(quantidadeAberturas);
    if (!Number.isInteger(quantidade) || quantidade < 1 || appsSelecionados.length + sitesDaAgenda.length + palavrasDaAgenda.length === 0) {
      setErro('Escolha ao menos um alvo e uma quantidade positiva de aberturas.');
      return;
    }
    try {
      const ids = await resolverIdsSelecionados();
      if (appsSelecionados.length > 0 && ids.length === 0) throw new Error('Não foi possível vincular os aplicativos.');
      await api.criarLimitesDeAberturas(ids, quantidade, { sites: sitesDaAgenda, palavras: palavrasDaAgenda });
      setRotaFluxo(null);
      await atualizarBase();
      setMensagem('Limite de aberturas salvo.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar o limite.');
    }
  };

  const renderInicio = () => (
    <>
      <Text style={styles.heroTitle}>Principal</Text>
      <Cartao>
        <View style={styles.rowWrap}>
          <FontAwesomeIcon name="fire" size={24} />
          <View>
            <Text style={styles.rowTitle}>{streak?.atual ?? '–'} {streak?.atual === 1 ? 'dia' : 'dias'}</Text>
            <Text style={styles.smallMuted}>{streak?.hoje === 'EM_ANDAMENTO' ? 'Hoje: tudo dentro das metas' : streak?.hoje === 'EM_RISCO' ? 'Hoje: cuidado, uma meta passou de 80%' : streak?.hoje === 'NAO_CUMPRIDO' ? 'Hoje: uma meta estourou' : 'Defina metas para contar a streak'}</Text>
          </View>
        </View>
      </Cartao>
      <Cartao>
        <View style={styles.heroCard}>
          <View style={styles.avatarPrincipal}><PersonagemPixel estagio={personagem?.estagio ?? 'Aprendiz'} equipados={idsEquipados} tamanho={64} /></View>
          <View style={styles.heroDetails}>
            <Text style={styles.rowTitle}>Nível {personagem?.nivel ?? 1} · {personagem?.estagio ?? 'Aprendiz'}</Text>
            <Text style={styles.smallMuted}>{inventario?.moedas ?? personagem?.moedas ?? 0} moedas</Text>
            <Text style={styles.smallMuted}>XP {Math.max(0, (personagem?.xpTotal ?? 0) - (100 * (personagem?.nivel ?? 1) * ((personagem?.nivel ?? 1) - 1)) / 2)}/{100 * (personagem?.nivel ?? 1)}</Text>
            <View style={styles.heroProgressTrack}><View style={[styles.heroProgressFill, { width: `${Math.min(100, Math.max(0, ((personagem?.xpTotal ?? 0) - (100 * (personagem?.nivel ?? 1) * ((personagem?.nivel ?? 1) - 1)) / 2) / (100 * (personagem?.nivel ?? 1))) * 100)}%` }]} /></View>
            <Text style={styles.smallMuted}>HP {inventario?.hp ?? personagem?.hp ?? 0}/100</Text>
          </View>
        </View>
      </Cartao>
      <View style={styles.rowBetween}>
        <Text style={styles.rowTitle}><FontAwesomeIcon name="shield" size={18} />  Bloqueios</Text>
        <TouchableOpacity onPress={() => prepararNovoAgendamento('NOVO_BLOQUEIO')} style={styles.addSchedule} accessibilityRole="button">
          <Text style={styles.addScheduleText}>+ Adicionar</Text>
        </TouchableOpacity>
      </View>
        {perfis.length === 0 && metas.length === 0 && limitesDeAberturas.length === 0 && limitesDeAberturasWeb.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesomeIcon name="clock" size={28} style={styles.emptyIcon} />
            <Text style={styles.rowTitle}>Nenhum bloqueio agendado</Text>
            <Text style={styles.muted}>Crie uma agenda para escolher horários e apps que quer bloquear.</Text>
          </View>
        ) : perfis.map((perfil) => (
          <Cartao key={perfil.id}>
          <View style={styles.scheduleCard}>
            <View style={styles.scheduleIcon}><FontAwesomeIcon name="clock" size={19} /></View>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{perfil.nome}</Text>
              <Text style={styles.smallMuted}>{perfil.inicio}–{perfil.fim} · {perfil.apps.length} apps · {perfil.diasDaSemana.length} dias</Text>
              <Text style={[styles.scheduleState, { color: perfil.ativo ? cores.verde : cores.suave }]}>{perfil.ativo ? (perfil.bloqueandoAgora ? 'Bloqueando agora' : 'Ativa') : 'Pausada'}</Text>
            </View>
            <TouchableOpacity
              onPress={() => void atualizarPerfil(perfil, !perfil.ativo)}
              style={styles.scheduleToggle}
              accessibilityRole="switch"
              accessibilityState={{ checked: perfil.ativo }}
              accessibilityLabel={perfil.ativo ? `Pausar ${perfil.nome}` : `Ativar ${perfil.nome}`}
            >
              <FontAwesomeIcon name={perfil.ativo ? 'pause' : 'play'} size={13} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => editarBloqueio(perfil)} style={styles.smallAction} accessibilityRole="button" accessibilityLabel={`Editar ${perfil.nome}`}>
              <Text style={styles.smallActionText}>Editar</Text>
            </TouchableOpacity>
          </View>
          </Cartao>
        ))}
      {limitesDeAberturas.map((limite) => (
        <Cartao key={`aberturas-${limite.appId}`}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}><Text style={styles.smallMuted}>Contagem de inicializações</Text><Text style={styles.rowTitle}>{apps.find((app) => app.id === limite.appId)?.nome ?? limite.appId}</Text><Text style={styles.smallMuted}>{limite.abertas}/{limite.quantidade} aberturas hoje</Text></View>
            <TouchableOpacity style={styles.smallAction} onPress={() => void executar(() => api.removerLimiteDeAberturas(limite.appId))}><Text style={styles.smallActionText}>Remover</Text></TouchableOpacity>
          </View>
        </Cartao>
      ))}
      {limitesDeAberturasWeb.map((limite) => (
        <Cartao key={`aberturas-${limite.tipo}-${limite.valor}`}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}><Text style={styles.smallMuted}>Contagem de acessos</Text><Text style={styles.rowTitle}>{limite.valor}</Text><Text style={styles.smallMuted}>{limite.abertas}/{limite.quantidade} acessos hoje</Text></View>
            <TouchableOpacity style={styles.smallAction} onPress={() => void executar(() => api.removerLimiteDeAberturasWeb(limite.tipo, limite.valor))}><Text style={styles.smallActionText}>Remover</Text></TouchableOpacity>
          </View>
        </Cartao>
      ))}
      {(dominiosBloqueados.length > 0 || palavrasChaveBloqueadas.length > 0) && <Cartao titulo="Regras anteriores">
        <Text style={styles.bodyText}>Sites e palavras-chave bloqueados fora das agendas.</Text>
        {dominiosBloqueados.map((dominio) => (
          <View key={`site-${dominio}`} style={styles.globalRuleRow}>
            <FontAwesomeIcon name="globe" />
            <Text style={styles.rowTitle}>{dominio}</Text>
          </View>
        ))}
        {palavrasChaveBloqueadas.map((palavra) => (
          <View key={`palavra-${palavra}`} style={styles.globalRuleRow}>
            <FontAwesomeIcon name="hashtag" />
            <Text style={styles.rowTitle}>{palavra}</Text>
          </View>
        ))}
        {dominiosBloqueados.length === 0 && palavrasChaveBloqueadas.length === 0
          ? <Text style={styles.muted}>Nenhuma regra global salva.</Text>
          : null}
        <Acao titulo="Gerenciar regras" secundario onPress={() => setRotaFluxo('REGRAS_GLOBAIS')} />
      </Cartao>}
      {metas.length > 0 && <Cartao>
        {metas.map((meta) => {
          const app = apps.find((item) => item.id === meta.appId);
          const progresso = Math.min(100, Math.round((meta.minutosUsados / Math.max(1, meta.minutos)) * 100));
          return (
            <View key={meta.appId} style={styles.limitSummary}>
              <View style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Text style={styles.rowTitle}>{app?.nome ?? 'App'}</Text>
                  <Text style={styles.smallMuted}>{meta.minutosUsados}/{meta.minutos} min</Text>
                </View>
                <TouchableOpacity
                  style={styles.smallAction}
                  onPress={() => editarMeta(meta)}
                  accessibilityRole="button"
                  accessibilityLabel={`Alterar limite de ${app?.nome ?? 'app'}`}
                >
                  <Text style={styles.smallActionText}>Alterar</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.barTrack}><View style={[styles.barFill, { width: `${progresso}%` }]} /></View>
            </View>
          );
        })}
      </Cartao>}
      <Acao titulo="Iniciar foco" onPress={() => setAba('ESTRITO')} />
    </>
  );

  const renderBloqueios = () => (
    <>
      <Cartao titulo="Permissões do Android">
        <Text style={styles.bodyText}>O FocoQuest usa Acessibilidade para reconhecer o app aberto e aplicar regras. Nos navegadores compatíveis, consulta apenas o domínio visível na barra de endereço; não lê o conteúdo das páginas. Acesso de uso permite mostrar o tempo de tela.</Text>
        {!blockerDisponivel ? (
          <View style={styles.notice}><Text style={styles.noticeText}>Este build não contém o módulo Android. Instale o development build com `npm run android`; Expo Go não carrega serviços nativos locais.</Text></View>
        ) : (
          <>
            <View style={styles.permissionRow}><Text style={styles.bodyText}>Acesso de uso</Text><Tag texto={statusNativo.acessoUso ? 'Ativo' : 'Pendente'} cor={statusNativo.acessoUso ? cores.verde : cores.amarelo} /></View>
            {!statusNativo.acessoUso ? <Acao titulo="Conceder acesso de uso" onPress={() => Blocker?.openUsageAccessSettings()} /> : null}
            <View style={styles.permissionRow}><Text style={styles.bodyText}>Serviço de acessibilidade</Text><Tag texto={statusNativo.acessibilidade ? 'Ativo' : 'Pendente'} cor={statusNativo.acessibilidade ? cores.verde : cores.amarelo} /></View>
            {!statusNativo.acessibilidade ? <Acao titulo="Ativar serviço de bloqueio" onPress={() => Blocker?.openAccessibilitySettings()} /> : null}
          </>
        )}
      </Cartao>
      <Cartao titulo="Apps instalados">
        <Text style={styles.bodyText}>Vincule apps ao catálogo para que agendas e limites possam bloqueá-los.</Text>
        <Campo valor={buscaApp} onChangeText={setBuscaApp} placeholder="Buscar app instalado" />
        <View style={styles.rowWrap}>
          {(['DISTRACAO', 'PRODUTIVIDADE', 'ESSENCIAL'] as Categoria[]).map((categoria) => (
            <TouchableOpacity key={categoria} onPress={() => setCategoriaNova(categoria)} style={[styles.categoryChip, categoriaNova === categoria && styles.categoryChipSelected]}>
              <Text style={[styles.categoryText, categoriaNova === categoria && styles.categoryTextSelected]}>{categoria === 'DISTRACAO' ? 'Distração' : categoria === 'PRODUTIVIDADE' ? 'Produtividade' : 'Essencial'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!blockerDisponivel ? <Text style={styles.muted}>A lista de apps aparece no development build Android.</Text> : null}
        {appsFiltrados.slice(0, 60).map((instalado) => {
          const cadastrado = apps.find((app) => app.pacoteAndroid === instalado.pacoteAndroid);
          const minutos = mapeamentoUso.get(instalado.pacoteAndroid) ?? 0;
          return (
            <View key={instalado.pacoteAndroid} style={styles.listRow}>
              <View style={styles.appIcon}>
                {instalado.iconeUri ? <Image source={{ uri: instalado.iconeUri }} style={styles.appIconImage} resizeMode="contain" /> : <Text style={styles.appIconText}>{instalado.nome.slice(0, 2).toUpperCase()}</Text>}
              </View>
              <View style={styles.flex}><Text style={styles.rowTitle}>{instalado.nome}</Text><Text numberOfLines={1} style={styles.smallMuted}>{minutos} min hoje · {instalado.pacoteAndroid}</Text></View>
              {cadastrado ? <Tag texto="Vinculado" cor={cores.verde} /> : <TouchableOpacity onPress={() => void registrarApp(instalado)} style={styles.smallAction}><Text style={styles.smallActionText}>Vincular</Text></TouchableOpacity>}
            </View>
          );
        })}
        {blockerDisponivel && appsFiltrados.length === 0 ? <Text style={styles.muted}>Nenhum app encontrado.</Text> : null}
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
              <Text style={styles.eyebrow}>{foco.nomeDoModo} · {foco.estado === 'FOCO' ? 'Foco' : 'Pausa'}</Text>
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
      <View style={styles.pickerTabs}>
        {([['hoje', 'Dia'], ['semana', 'Semana'], ['tendencia', 'Tendência']] as const).map(([valor, titulo]) => (
          <TouchableOpacity key={valor} style={[styles.pickerTab, periodoEstatisticas === valor && styles.pickerTabActive]} onPress={() => setPeriodoEstatisticas(valor)} accessibilityRole="button" accessibilityState={{ selected: periodoEstatisticas === valor }}>
            <Text style={[styles.pickerTabText, periodoEstatisticas === valor && styles.pickerTabTextActive]}>{titulo}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Cartao titulo={periodoEstatisticas === 'hoje' ? 'Foco hoje' : periodoEstatisticas === 'semana' ? 'Foco nos últimos 7 dias' : 'Foco nas últimas 4 semanas'}>
        <Text style={styles.metric}>{periodoEstatisticas === 'hoje' ? semana?.dias.at(-1)?.minutos ?? 0 : periodoEstatisticas === 'semana' ? semana?.total ?? 0 : tendencia.reduce((total, item) => total + item.total, 0)} min</Text>
        {periodoEstatisticas === 'semana' && <Text style={styles.muted}>Semana anterior: {semana?.totalAnterior ?? 0} min{semana?.variacaoPercentual !== null && semana?.variacaoPercentual !== undefined ? ` · ${semana.variacaoPercentual}%` : ''}</Text>}
        {periodoEstatisticas === 'semana' && semana?.dias.map((dia) => {
          const maximo = Math.max(1, ...semana.dias.map((item) => item.minutos));
          return <View key={dia.dia} style={styles.barRow}><Text style={styles.smallMuted}>{dia.dia.slice(5)}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(2, (dia.minutos / maximo) * 100)}%` }]} /></View><Text style={styles.smallMuted}>{dia.minutos}m</Text></View>;
        })}
        {periodoEstatisticas === 'tendencia' && tendencia.map((item) => {
          const maximo = Math.max(1, ...tendencia.map((valor) => valor.total));
          return <View key={item.inicio} style={styles.barRow}><Text style={styles.smallMuted}>{item.inicio.slice(5)}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${(item.total / maximo) * 100}%` }]} /></View><Text style={styles.smallMuted}>{item.total}m</Text></View>;
        })}
      </Cartao>
      <Cartao titulo={periodoEstatisticas === 'hoje' ? 'Aplicativos mais usados hoje' : 'Aplicativos mais usados nos últimos 7 dias'}>
        <Text style={styles.metric}>{usoApps.reduce((total, uso) => total + uso.minutos, 0)} min</Text>
        {usoApps.map((uso) => {
          const app = apps.find((item) => item.id === uso.appId);
          return <View key={uso.appId} style={styles.listRow}><Text style={styles.rowTitle}>{app?.nome ?? uso.nome}</Text><Text style={styles.muted}>{uso.minutos} min</Text></View>;
        })}
        {usoApps.length === 0 ? <Text style={styles.muted}>Sem sessões registradas hoje.</Text> : null}
      </Cartao>
      <Cartao titulo="Alarmes">
        {alarmes.length === 0 ? <Text style={styles.muted}>Nenhum alarme configurado.</Text> : alarmes.map((alarme) => {
          const nomeApp = apps.find((app) => app.id === alarme.appId)?.nome ?? alarme.appId;
          return (
            <View key={alarme.id} style={styles.listRow}>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{nomeApp}</Text>
                <Text style={styles.smallMuted}>{alarme.horario} · {alarme.ativo ? 'Ativo' : 'Pausado'}</Text>
              </View>
              <TouchableOpacity
                style={[styles.smallAction, styles.removeAlarmAction]}
                onPress={() => void executar(async () => {
                  await api.removerAlarme(alarme.id);
                  setAlarmes((atuais) => atuais.filter((item) => item.id !== alarme.id));
                })}
                accessibilityRole="button"
                accessibilityLabel={`Remover alarme de ${nomeApp}`}
              >
                <Text style={styles.removeAlarmText}>Remover</Text>
              </TouchableOpacity>
            </View>
          );
        })}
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
      <Text style={styles.heroTitle}>Seu herói</Text>
      <Cartao titulo="Personagem">
        <View style={styles.heroCard}>
          <View style={styles.heroPortrait}><PersonagemPixel estagio={personagem?.estagio ?? 'Aprendiz'} equipados={idsEquipados} tamanho={150} /></View>
          <View style={styles.heroDetails}>
            <Text style={styles.heroTitle}>{personagem?.estagio ?? 'Aventureiro'}</Text>
            <Text style={styles.rowTitle}>Nível {personagem?.nivel ?? 1}{personagem?.exausto ? ' · Exausto' : ''}</Text>
            <View style={styles.rowWrap}><Tag texto={`${personagem?.xpTotal ?? 0} XP`} cor={cores.amarelo} /><Tag texto={`${inventario?.moedas ?? personagem?.moedas ?? 0} moedas`} cor={cores.amarelo} /></View>
            <Text style={styles.smallMuted}>XP hoje: {personagem?.xpHoje ?? 0}/{personagem?.limiteDiarioDeXp ?? 300}</Text>
            <Text style={styles.smallMuted}>HP {inventario?.hp ?? personagem?.hp ?? 0}/100</Text>
          </View>
        </View>
      </Cartao>
      <Cartao titulo="Roupinhas equipadas e inventário">
        {(inventario?.inventario ?? []).filter((item) => item.tipo === 'COSMETICO').length === 0 ? <Text style={styles.muted}>Ainda não há cosméticos no inventário.</Text> : (inventario?.inventario ?? []).filter((item) => item.tipo === 'COSMETICO').map((item) => (
          <View key={item.id} style={styles.wardrobeRow}>
            <View style={styles.wardrobeIcon}><FontAwesomeIcon name={item.espaco === 'CABECA' ? 'user' : item.espaco === 'CAPA' ? 'shield' : 'bolt'} /></View>
            <View style={styles.flex}><Text style={styles.rowTitle}>{item.nome}</Text><Text style={styles.smallMuted}>{item.espaco === 'CABECA' ? 'Cabeça' : item.espaco === 'CAPA' ? 'Capa' : 'Arma'}</Text></View>
            {item.equipado ? <TouchableOpacity onPress={() => void executar(() => api.desequipar(item.id))} style={styles.smallAction}><Text style={styles.smallActionText}>Desequipar</Text></TouchableOpacity> : <TouchableOpacity onPress={() => void executar(() => api.equipar(item.id))} style={styles.smallAction}><Text style={styles.smallActionText}>Equipar</Text></TouchableOpacity>}
          </View>
        ))}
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
        {conquistas.map((conquista) => <View key={conquista.codigo} style={styles.listRow}><FontAwesomeIcon name={conquista.obtida ? 'trophy' : 'lock'} color={conquista.obtida ? cores.amarelo : cores.suave} /><View style={styles.flex}><Text style={styles.rowTitle}>{conquista.nome}</Text><Text style={styles.smallMuted}>{conquista.descricao}</Text></View></View>)}
      </Cartao>
      <Acao titulo="Apps e permissões Android" secundario onPress={() => setRotaFluxo('ANDROID')} />
    </>
  );

  const renderTiposDeBloqueio = () => (
    <>
      <View style={styles.introBlock}>
        <Text style={styles.heroTitle}>Criar novo bloqueio</Text>
        <Text style={styles.muted}>Escolha como quer reduzir as distrações.</Text>
      </View>
      <TouchableOpacity style={styles.choiceCard} onPress={() => setRotaFluxo('TEMPO_ATIVO')}>
        <View style={styles.choiceIcon}><FontAwesomeIcon name="clock" /></View>
        <View style={styles.flex}><Text style={styles.rowTitle}>Horário</Text><Text style={styles.smallMuted}>Bloqueie apps em horários definidos.</Text></View>
        <FontAwesomeIcon name="chevronRight" color={cores.suave} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.choiceCard} onPress={() => { setAppsSelecionados([]); setRotaAnteriorLimite('NOVO_BLOQUEIO'); setRotaFluxo('LIMITE'); }}>
        <View style={styles.choiceIcon}><FontAwesomeIcon name="hourglass" /></View>
        <View style={styles.flex}><Text style={styles.rowTitle}>Limite de uso</Text><Text style={styles.smallMuted}>Defina um limite diário por app.</Text></View>
        <FontAwesomeIcon name="chevronRight" color={cores.suave} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.choiceCard} onPress={() => { setAppsSelecionados([]); setSitesDaAgenda([]); setPalavrasDaAgenda([]); setQuantidadeAberturas('5'); setRotaFluxo('CONTAGEM'); }}>
        <View style={styles.choiceIcon}><FontAwesomeIcon name="refresh" /></View>
        <View style={styles.flex}><Text style={styles.rowTitle}>Contagem de inicializações</Text><Text style={styles.smallMuted}>Defina quantas vezes um aplicativo pode ser aberto por dia.</Text></View>
        <FontAwesomeIcon name="chevronRight" color={cores.suave} />
      </TouchableOpacity>
      {[
        ['mapMarker', 'Localização'],
        ['wifi', 'Wi-Fi'],
      ].map(([icone, titulo]) => (
        <View key={titulo} style={[styles.choiceCard, styles.choiceCardDisabled]}>
          <View style={styles.choiceIcon}><FontAwesomeIcon name={icone as 'refresh' | 'mapMarker' | 'wifi'} /></View>
          <View style={styles.flex}><Text style={styles.rowTitle}>{titulo}</Text><Text style={styles.smallMuted}>Ainda não disponível nesta fase.</Text></View>
          <Tag texto="Em breve" cor={cores.suave} />
        </View>
      ))}
      <Cartao titulo="Combinação personalizada">
        <Text style={styles.bodyText}>Monte uma agenda de horário e escolha os apps que entram nela.</Text>
        <Acao titulo="Criar combinação" onPress={() => prepararNovoAgendamento('TEMPO_ATIVO')} />
      </Cartao>
    </>
  );

  const renderRegrasGlobais = () => (
    <>
      <View style={styles.introBlock}>
        <Text style={styles.heroTitle}>Bloqueios globais</Text>
        <Text style={styles.muted}>Essas regras valem a qualquer hora quando o serviço Android está ativo.</Text>
      </View>
      <Cartao titulo="Sites">
        <Text style={styles.bodyText}>{dominiosBloqueados.length ? dominiosBloqueados.join(' · ') : 'Nenhum site salvo.'}</Text>
        <Acao titulo="Gerenciar sites" secundario onPress={() => abrirSeletorApps('REGRAS_GLOBAIS', 'WEBS')} />
      </Cartao>
      <Cartao titulo="Palavras-chave">
        <Text style={styles.bodyText}>{palavrasChaveBloqueadas.length ? palavrasChaveBloqueadas.join(' · ') : 'Nenhuma palavra-chave salva.'}</Text>
        <Acao titulo="Gerenciar palavras-chave" secundario onPress={() => abrirSeletorApps('REGRAS_GLOBAIS', 'PALAVRAS')} />
      </Cartao>
      <Text style={styles.smallMuted}>A verificação usa somente o endereço visível no navegador.</Text>
    </>
  );

  const renderTempoAtivo = () => (
    <>
      <View style={styles.introBlock}>
        <Text style={styles.heroTitle}>Tempo ativo</Text>
        <Text style={styles.muted}>Escolha quando essa agenda deve bloquear seus apps.</Text>
      </View>
      <View style={styles.segmentedControl}>
        <View style={[styles.segment, styles.segmentActive]}><Text style={styles.segmentTextActive}>Repetir semanalmente</Text></View>
        <TouchableOpacity onPress={() => setErro('Agendas por intervalo de datas ainda não são suportadas pelo serviço de bloqueio.') } style={[styles.segment, styles.segmentUnavailable]}>
          <Text style={styles.segmentText}>Intervalo de datas</Text>
        </TouchableOpacity>
      </View>
      <Cartao titulo="Nome da agenda">
        <Campo valor={nomePerfil} onChangeText={setNomePerfil} placeholder="Ex.: Estudo" />
      </Cartao>
      <Cartao titulo="Horários">
        <TouchableOpacity style={styles.checkRow} onPress={() => setDiaInteiro(!diaInteiro)} accessibilityRole="checkbox" accessibilityState={{ checked: diaInteiro }}>
          <View style={[styles.checkbox, diaInteiro && styles.checkboxChecked]}>{diaInteiro ? <FontAwesomeIcon name="check" size={12} color="#1A1124" /> : null}</View>
          <View style={styles.flex}><Text style={styles.rowTitle}>Dia inteiro</Text><Text style={styles.smallMuted}>Das 00:00 às 23:59</Text></View>
        </TouchableOpacity>
        {!diaInteiro ? intervalos.map((faixa, indice) => (
          <View key={`faixa-${indice}`} style={styles.intervalRow}>
            <View style={styles.timeInputWrap}>
            <Text style={styles.timeCaption}>Início</Text>
              <TextInput
                value={faixa.inicio}
                onChangeText={(valor) => setIntervalos((atuais) => atuais.map((item, i) => i === indice ? { ...item, inicio: valor } : item))}
                keyboardType="default"
                maxLength={5}
                placeholder="08:00"
                placeholderTextColor={cores.suave}
                style={styles.timeInput}
              />
            </View>
            <FontAwesomeIcon name="arrowRight" color={cores.suave} style={styles.intervalSeparator} />
            <View style={styles.timeInputWrap}>
            <Text style={styles.timeCaption}>Fim</Text>
              <TextInput
                value={faixa.fim}
                onChangeText={(valor) => setIntervalos((atuais) => atuais.map((item, i) => i === indice ? { ...item, fim: valor } : item))}
                keyboardType="default"
                maxLength={5}
                placeholder="12:00"
                placeholderTextColor={cores.suave}
                style={styles.timeInput}
              />
            </View>
            {intervalos.length > 1 ? <TouchableOpacity onPress={() => setIntervalos((atuais) => atuais.filter((_, i) => i !== indice))} style={styles.removeInterval} accessibilityRole="button" accessibilityLabel="Remover horário"><FontAwesomeIcon name="times" color={cores.vermelho} /></TouchableOpacity> : null}
          </View>
        )) : <Text style={styles.smallMuted}>A agenda fica ativa durante o dia inteiro selecionado.</Text>}
        {!diaInteiro ? <TouchableOpacity onPress={() => setIntervalos((atuais) => [...atuais, { inicio: '13:00', fim: '17:00' }])} style={styles.addInterval}>
          <Text style={styles.addIntervalText}>Adicionar horário</Text>
        </TouchableOpacity> : null}
      </Cartao>
      <Cartao titulo="Repetir em">
        <View style={styles.weekDays}>
          {diasSemana.map((dia, indice) => (
            <TouchableOpacity key={`${dia.valor}-${indice}`} onPress={() => alternarDia(dia.valor)} style={[styles.weekDay, diasSelecionados.includes(dia.valor) && styles.weekDaySelected]} accessibilityRole="checkbox" accessibilityState={{ checked: diasSelecionados.includes(dia.valor) }}>
              <Text style={[styles.weekDayText, diasSelecionados.includes(dia.valor) && styles.weekDayTextSelected]}>{dia.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.smallMuted}>D S T Q Q S S</Text>
      </Cartao>
      <Acao titulo="Continuar" onPress={() => setRotaFluxo('REVISAO')} />
    </>
  );

  const renderRevisao = () => {
    const selecionados = opcoesApps.filter((opcao) => appsSelecionados.includes(opcao.chave));
    const dias = diasSemana.filter((dia) => diasSelecionados.includes(dia.valor)).map((dia) => dia.rotulo).join(' · ');

    return (
      <>
        <View style={styles.introBlock}>
          <Text style={styles.heroTitle}>{perfilEmEdicao ? 'Editar bloqueio' : 'Novo bloqueio'}</Text>
          <Text style={styles.muted}>Revise as condições e escolha o que será bloqueado.</Text>
        </View>
        <Cartao titulo="Condições">
          <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bloqueio</Text><Text style={styles.rowTitle}>{nomePerfil.trim() || 'Novo bloqueio'}</Text></View>
          <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Horários</Text><Text style={styles.rowTitle}>{diaInteiro ? 'Dia inteiro' : intervalos.map((faixa) => `${faixa.inicio}–${faixa.fim}`).join(', ')}</Text></View>
          <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Dias</Text><Text style={styles.rowTitle}>{dias || 'Nenhum dia selecionado'}</Text></View>
        </Cartao>
        <Cartao titulo="Alvos de bloqueio">
          <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('REVISAO')}>
            <View style={styles.selectionIcon}><FontAwesomeIcon name="thLarge" /></View>
            <View style={styles.flex}><Text style={styles.rowTitle}>Apps</Text><Text style={styles.smallMuted}>{selecionados.length ? `${selecionados.length} selecionado(s)` : 'Escolha os apps para bloquear'}</Text></View>
            <FontAwesomeIcon name="chevronRight" color={cores.suave} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('REVISAO', 'WEBS')}>
            <View style={styles.selectionIcon}><FontAwesomeIcon name="globe" /></View>
            <View style={styles.flex}><Text style={styles.rowTitle}>Sites</Text><Text style={styles.smallMuted}>{sitesDaAgenda.length ? `${sitesDaAgenda.length} domínio(s) bloqueado(s)` : 'Adicionar domínios para bloquear'}</Text></View>
            <FontAwesomeIcon name="chevronRight" color={cores.suave} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('REVISAO', 'PALAVRAS')}>
            <View style={styles.selectionIcon}><FontAwesomeIcon name="hashtag" /></View>
            <View style={styles.flex}><Text style={styles.rowTitle}>Palavras-chave</Text><Text style={styles.smallMuted}>{palavrasDaAgenda.length ? `${palavrasDaAgenda.length} palavra(s)` : 'Adicionar palavras-chave'}</Text></View>
            <FontAwesomeIcon name="chevronRight" color={cores.suave} />
          </TouchableOpacity>
        </Cartao>
        <Acao titulo={perfilEmEdicao ? 'Salvar bloqueio' : 'Criar bloqueio'} onPress={() => void salvarAgendamento()} />
        {perfilEmEdicao && <Acao titulo="Remover bloqueio" secundario onPress={() => void executar(async () => {
          await api.removerPerfil(perfilEmEdicao.id);
          setRotaFluxo(null);
        })} />}
      </>
    );
  };

  const salvarSelecaoDoSeletor = () => {
    setErro('');
    if (rotaAnteriorSeletor === 'REGRAS_GLOBAIS') {
      try {
        if (!blockerDisponivel || !Blocker) throw new Error('O serviço de bloqueio Android não está disponível.');
        const mapeamentos = apps.filter((app) => app.pacoteAndroid !== null)
          .map((app) => ({ pacoteAndroid: app.pacoteAndroid, appId: app.id }));
        if (!Blocker.configureBlockedKeywords) throw new Error('Atualize o development build Android.');
        Blocker.configure(API_BASE_URL, JSON.stringify(mapeamentos), JSON.stringify(sitesDaAgenda));
        Blocker.configureBlockedKeywords(JSON.stringify(palavrasDaAgenda));
        setDominiosBloqueados(sitesDaAgenda);
        setPalavrasChaveBloqueadas(palavrasDaAgenda);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Não foi possível salvar as regras.');
        return;
      }
    }
    setRotaFluxo(rotaAnteriorSeletor);
  };

  const renderSeletorApps = () => (
    <>
      <View style={styles.introBlock}>
        <Text style={styles.heroTitle}>Lista de bloqueios</Text>
        <Text style={styles.muted}>{abaSeletor === 'APPS' ? 'Selecione os apps que entram nesta agenda.' : 'Adicione itens a este bloqueio.'}</Text>
      </View>
      <View style={styles.pickerTabs}>
        {([
          ['APPS', 'Apps'], ['WEBS', 'Webs'], ['PALAVRAS', 'Palavras-chave'],
        ] as [AbaSeletor, string][]).map(([item, titulo]) => (
          <TouchableOpacity key={item} onPress={() => setAbaSeletor(item)} style={[styles.pickerTab, abaSeletor === item && styles.pickerTabActive]}>
            <Text style={[styles.pickerTabText, abaSeletor === item && styles.pickerTabTextActive]}>{titulo}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {abaSeletor === 'APPS' ? (
        <>
          <Campo valor={buscaSeletor} onChangeText={setBuscaSeletor} placeholder="Buscar apps" />
          {!blockerDisponivel ? <View style={styles.notice}><Text style={styles.noticeText}>A lista de apps instalados aparece no development build Android.</Text></View> : null}
          {blockerDisponivel && opcoesApps.length === 0 ? <View style={styles.notice}><Text style={styles.noticeText}>Nenhum app instalado pelo usuário foi encontrado no dispositivo.</Text></View> : null}
          {['DISTRACAO', 'PRODUTIVIDADE', 'ESSENCIAL'].map((categoria) => {
            const grupo = opcoesAppsFiltradas.filter((opcao) => opcao.categoria === categoria);
            if (grupo.length === 0) return null;
            return (
              <Cartao key={categoria} titulo={categoria === 'DISTRACAO' ? 'Distrações' : categoria === 'PRODUTIVIDADE' ? 'Produtividade' : 'Essenciais'}>
                {grupo.map((opcao) => {
                  const selecionado = appsSelecionados.includes(opcao.chave);
                  return (
                    <TouchableOpacity key={opcao.chave} style={styles.appPickerRow} onPress={() => alternarAppSelecionado(opcao.chave)} accessibilityRole="checkbox" accessibilityState={{ checked: selecionado }}>
                      <View style={styles.appIcon}>
                        {opcao.iconeUri ? <Image source={{ uri: opcao.iconeUri }} style={styles.appIconImage} resizeMode="contain" /> : <Text style={styles.appIconText}>{opcao.nome.slice(0, 2).toUpperCase()}</Text>}
                      </View>
                      <Text style={[styles.rowTitle, styles.flex]}>{opcao.nome}</Text>
                      <View style={[styles.checkbox, selecionado && styles.checkboxChecked]}>{selecionado ? <FontAwesomeIcon name="check" size={12} color="#1A1124" /> : null}</View>
                    </TouchableOpacity>
                  );
                })}
              </Cartao>
            );
          })}
          {opcoesAppsFiltradas.length === 0 ? <Cartao><Text style={styles.muted}>Nenhum app encontrado.</Text></Cartao> : null}
        </>
      ) : abaSeletor === 'WEBS' ? (
        <>
          <Cartao titulo="Domínios bloqueados">
            <Text style={styles.bodyText}>Digite um domínio, como google.com. O domínio e seus subdomínios serão bloqueados nos navegadores compatíveis.</Text>
            <View style={styles.domainEntry}>
              <View style={styles.flex}><Campo valor={dominioRascunho} onChangeText={setDominioRascunho} placeholder="google.com" /></View>
              <TouchableOpacity onPress={adicionarDominio} style={styles.domainAdd}><Text style={styles.domainAddText}>Adicionar</Text></TouchableOpacity>
            </View>
            {sitesDaAgenda.length === 0 ? <Text style={styles.muted}>Nenhum domínio na lista.</Text> : sitesDaAgenda.map((dominio) => (
              <View key={dominio} style={styles.domainRow}>
                <View style={styles.selectionIcon}><FontAwesomeIcon name="globe" /></View>
                <Text style={[styles.rowTitle, styles.flex]}>{dominio}</Text>
              <TouchableOpacity onPress={() => setSitesDaAgenda((atuais) => atuais.filter((item) => item !== dominio))} style={styles.removeButton} accessibilityRole="button" accessibilityLabel={`Remover ${dominio}`}><Text style={styles.removeText}>Remover</Text></TouchableOpacity>
              </View>
            ))}
          </Cartao>
          <View style={styles.notice}><Text style={styles.noticeText}>As regras seguem os horários deste bloqueio. O serviço consulta apenas o endereço visível na barra do navegador; funciona em Chrome, Samsung Internet, Firefox, Brave, Edge e Opera quando o endereço é exposto pelo Android.</Text></View>
          {!blockerDisponivel ? <View style={styles.notice}><Text style={styles.noticeText}>Instale o development build Android para persistir e aplicar as regras nativas.</Text></View> : null}
        </>
      ) : (
        <Cartao titulo="Bloqueio por palavras-chave">
          <Text style={styles.bodyText}>Bloqueia quando a palavra aparece no endereço visível do navegador. O FocoQuest não lê o conteúdo da página.</Text>
          <View style={styles.domainEntry}>
            <View style={styles.flex}><Campo valor={palavraChaveRascunho} onChangeText={setPalavraChaveRascunho} placeholder="ex.: shorts" /></View>
            <TouchableOpacity onPress={adicionarPalavraChave} style={styles.domainAdd}><Text style={styles.domainAddText}>Adicionar</Text></TouchableOpacity>
          </View>
          {palavrasDaAgenda.length === 0 ? <Text style={styles.muted}>Nenhuma palavra-chave na lista.</Text> : palavrasDaAgenda.map((palavra) => (
            <View key={palavra} style={styles.domainRow}>
              <View style={styles.selectionIcon}><FontAwesomeIcon name="hashtag" /></View>
              <Text style={[styles.rowTitle, styles.flex]}>{palavra}</Text>
              <TouchableOpacity onPress={() => setPalavrasDaAgenda((atuais) => atuais.filter((item) => item !== palavra))} style={styles.removeButton} accessibilityRole="button" accessibilityLabel={`Remover palavra-chave ${palavra}`}><Text style={styles.removeText}>Remover</Text></TouchableOpacity>
            </View>
          ))}
          <View style={styles.notice}><Text style={styles.noticeText}>A correspondência é feita somente no endereço que o navegador expõe à acessibilidade do Android.</Text></View>
          {!blockerDisponivel ? <View style={styles.notice}><Text style={styles.noticeText}>Instale o development build Android para persistir e aplicar as regras.</Text></View> : null}
          {blockerDisponivel && !Blocker?.configureBlockedKeywords ? <View style={styles.notice}><Text style={styles.noticeText}>Atualize o development build Android para salvar e aplicar palavras-chave.</Text></View> : null}
        </Cartao>
      )}
      <View style={styles.stickyAction}>
        <Text style={styles.smallMuted}>{abaSeletor === 'APPS' ? `${appsSelecionados.length} selecionado(s)` : abaSeletor === 'WEBS' ? `${sitesDaAgenda.length} domínio(s)` : `${palavrasDaAgenda.length} palavra(s)`}</Text>
        <Acao titulo={abaSeletor === 'APPS' ? 'Salvar seleção' : 'Salvar regras'} onPress={salvarSelecaoDoSeletor} />
      </View>
    </>
  );

  const renderLimite = () => {
    const selecionados = opcoesApps.filter((opcao) => appsSelecionados.includes(opcao.chave));
    const appEmEdicao = metaEmEdicao ? apps.find((app) => app.id === metaEmEdicao) : undefined;
    return (
      <>
        <View style={styles.introBlock}>
          <Text style={styles.heroTitle}>{metaEmEdicao ? 'Editar limite' : 'Limite de uso'}</Text>
          <Text style={styles.muted}>{metaEmEdicao ? 'Altere o tempo máximo diário deste app.' : 'Defina o tempo máximo por dia para os apps escolhidos.'}</Text>
        </View>
        <Cartao titulo={metaEmEdicao ? 'App' : 'Apps'}>
          {metaEmEdicao ? (
            <View style={styles.selectionRow}>
              <View style={styles.selectionIcon}><FontAwesomeIcon name="thLarge" /></View>
              <View style={styles.flex}><Text style={styles.rowTitle}>{appEmEdicao?.nome ?? metaEmEdicao}</Text><Text style={styles.smallMuted}>Limite atual: {metas.find((meta) => meta.appId === metaEmEdicao)?.minutos ?? limiteMinutos} min por dia</Text></View>
            </View>
          ) : (
            <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('LIMITE')}>
              <View style={styles.selectionIcon}><FontAwesomeIcon name="thLarge" /></View>
              <View style={styles.flex}><Text style={styles.rowTitle}>{selecionados.length ? selecionados.map((app) => app.nome).join(', ') : 'Escolher apps'}</Text><Text style={styles.smallMuted}>{selecionados.length ? `${selecionados.length} selecionado(s)` : 'Toque para selecionar'}</Text></View>
              <FontAwesomeIcon name="chevronRight" color={cores.suave} />
            </TouchableOpacity>
          )}
        </Cartao>
        <Cartao titulo="Tempo permitido por dia">
          <View style={styles.durationRow}>
            <TextInput value={limiteMinutos} onChangeText={setLimiteMinutos} keyboardType="numeric" style={styles.durationInput} />
            <Text style={styles.rowTitle}>minutos</Text>
          </View>
          <Text style={styles.smallMuted}>O bloqueio será aplicado quando o limite diário for atingido.</Text>
        </Cartao>
        <Acao titulo={metaEmEdicao ? 'Salvar alteração' : 'Salvar limite'} onPress={() => void salvarLimitesSelecionados()} />
      </>
    );
  };

  const renderContagem = () => (
    <>
      <View style={styles.introBlock}>
        <Text style={styles.heroTitle}>Contagem de inicializações</Text>
        <Text style={styles.muted}>Escolha os aplicativos e quantas vezes podem ser abertos por dia.</Text>
      </View>
      <TouchableOpacity style={styles.choiceCard} onPress={() => abrirSeletorApps('CONTAGEM')}>
        <View style={styles.selectionIcon}><FontAwesomeIcon name="thLarge" /></View>
        <View style={styles.flex}><Text style={styles.rowTitle}>Aplicativo</Text><Text style={styles.smallMuted}>{opcoesApps.filter((app) => appsSelecionados.includes(app.chave)).map((app) => app.nome).join(', ') || 'Escolher aplicativo'}</Text></View>
        <FontAwesomeIcon name="chevronRight" color={cores.suave} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('CONTAGEM', 'WEBS')}><View style={styles.selectionIcon}><FontAwesomeIcon name="globe" /></View><View style={styles.flex}><Text style={styles.rowTitle}>Sites</Text><Text style={styles.smallMuted}>{sitesDaAgenda.length} selecionado(s)</Text></View><FontAwesomeIcon name="chevronRight" color={cores.suave} /></TouchableOpacity>
      <TouchableOpacity style={styles.selectionRow} onPress={() => abrirSeletorApps('CONTAGEM', 'PALAVRAS')}><View style={styles.selectionIcon}><FontAwesomeIcon name="hashtag" /></View><View style={styles.flex}><Text style={styles.rowTitle}>Palavras-chave</Text><Text style={styles.smallMuted}>{palavrasDaAgenda.length} selecionada(s)</Text></View><FontAwesomeIcon name="chevronRight" color={cores.suave} /></TouchableOpacity>
      <Cartao titulo="Aberturas por dia">
        <TextInput value={quantidadeAberturas} onChangeText={setQuantidadeAberturas} keyboardType="number-pad" accessibilityLabel="Aberturas por dia" style={styles.durationInput} />
      </Cartao>
      <Acao titulo="Criar bloqueio" onPress={() => void salvarContagem()} />
    </>
  );

  const renderFluxo = () => {
    if (rotaFluxo === 'NOVO_BLOQUEIO') return renderTiposDeBloqueio();
    if (rotaFluxo === 'TEMPO_ATIVO') return renderTempoAtivo();
    if (rotaFluxo === 'REVISAO') return renderRevisao();
    if (rotaFluxo === 'ESCOLHER_APPS') return renderSeletorApps();
    if (rotaFluxo === 'LIMITE') return renderLimite();
    if (rotaFluxo === 'CONTAGEM') return renderContagem();
    if (rotaFluxo === 'ANDROID') return renderBloqueios();
    if (rotaFluxo === 'REGRAS_GLOBAIS') return renderRegrasGlobais();
    return renderRpg();
  };

  const tituloAba: Record<Aba, string> = {
    BLOQUEIO: 'Principal',
    ESTRITO: 'Foco',
    INSIGHTS: 'Estatísticas',
    PERFIL: 'RPG',
  };
  const tela = rotaFluxo
    ? renderFluxo()
    : aba === 'BLOQUEIO'
      ? renderInicio()
      : aba === 'ESTRITO'
        ? renderFoco()
        : aba === 'INSIGHTS'
          ? renderUso()
          : renderRpg();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {rotaFluxo && <View style={styles.header}>
          <TouchableOpacity onPress={voltarFluxo} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Voltar"><FontAwesomeIcon name="angleLeft" size={22} color={cores.texto} /></TouchableOpacity>
        </View>}
        {erro ? <TouchableOpacity onPress={() => setErro('')} style={styles.errorBanner}><Text style={styles.errorText}>{erro}</Text></TouchableOpacity> : null}
        {mensagem ? <TouchableOpacity onPress={() => setMensagem('')} style={styles.successBanner}><Text style={styles.successText}>{mensagem}</Text></TouchableOpacity> : null}
        {carregando && apps.length === 0 ? <View style={styles.loading}><ActivityIndicator color={cores.azul} /><Text style={styles.muted}>Conectando à API…</Text></View> : (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tela}
          </ScrollView>
        )}
        {!rotaFluxo ? <View style={styles.tabs}>
          {(['BLOQUEIO', 'ESTRITO', 'INSIGHTS', 'PERFIL'] as Aba[]).map((item) => (
            <TouchableOpacity key={item} onPress={() => setAba(item)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: aba === item }}>
              <FontAwesomeIcon name={item === 'BLOQUEIO' ? 'shield' : item === 'ESTRITO' ? 'clock' : item === 'INSIGHTS' ? 'barChart' : 'user'} color={aba === item ? cores.azul : cores.suave} />
              <Text style={[styles.tabText, aba === item && styles.tabTextActive]}>{tituloAba[item]}</Text>
            </TouchableOpacity>
          ))}
        </View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function AppPrincipal() {
  const [fontesCarregadas] = useFonts({
    FocoQuestFontAwesome: require('./assets/fonts/FontAwesome.ttf'),
  });
  if (!fontesCarregadas) {
    return <View style={styles.fontLoading}><ActivityIndicator color={cores.azul} /></View>;
  }
  return (
    <SafeAreaProvider>
      <TelaFocoQuest />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  avatarPrincipal: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  safe: { flex: 1, backgroundColor: cores.fundo },
  fontLoading: { flex: 1, backgroundColor: cores.fundo, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  headerIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 12, fontWeight: '700', color: cores.azul },
  headerTitle: { marginTop: 4, color: cores.texto, fontSize: 23, fontWeight: '800' },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: { backgroundColor: cores.cartao, borderRadius: 16, padding: 16, marginBottom: 10 },
  cardTitle: { color: cores.texto, fontWeight: '800', fontSize: 17, marginBottom: 12 },
  eyebrow: { color: cores.azul, fontWeight: '700', fontSize: 13 },
  heroTitle: { color: cores.texto, fontSize: 24, fontWeight: '800', marginTop: 8, marginBottom: 8 },
  bodyText: { color: cores.texto, fontSize: 15, lineHeight: 22, marginBottom: 10 },
  muted: { color: cores.suave, fontSize: 15, lineHeight: 22 },
  smallMuted: { color: cores.suave, fontSize: 13, lineHeight: 18, marginTop: 3 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10, marginBottom: 8 },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1, backgroundColor: cores.cartao, borderRadius: 18, padding: 16 },
  metric: { color: cores.texto, fontWeight: '900', fontSize: 28, marginBottom: 4 },
  tag: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99, marginTop: 5 },
  tagText: { fontSize: 12, fontWeight: '700' },
  button: { backgroundColor: cores.azul, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginTop: 7, minHeight: 48 },
  buttonSecondary: { backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.borda },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#1A1124', fontSize: 15, fontWeight: '700' },
  buttonTextSecondary: { color: cores.texto },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  appIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: '#3A2F52', alignItems: 'center', justifyContent: 'center' },
  appIconText: { color: cores.azul, fontSize: 11, fontWeight: '900' },
  rowTitle: { color: cores.texto, fontSize: 15, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  permissionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 4 },
  notice: { backgroundColor: '#3B2F1C', borderRadius: 12, borderColor: cores.amarelo, borderWidth: 1, padding: 12, marginTop: 8 },
  noticeText: { color: cores.amarelo, fontSize: 13, lineHeight: 19 },
  input: { backgroundColor: cores.fundo, borderColor: cores.borda, borderWidth: 1, borderRadius: 10, color: cores.texto, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8, minHeight: 48, fontSize: 15 },
  categoryChip: { borderRadius: 30, borderColor: cores.borda, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  categoryChipSelected: { backgroundColor: '#3A2F52', borderColor: cores.azul },
  categoryText: { color: cores.suave, fontSize: 12, fontWeight: '600' },
  categoryTextSelected: { color: cores.azul },
  smallAction: { minHeight: 44, minWidth: 48, backgroundColor: '#3A2F52', borderColor: cores.azul, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9, marginLeft: 4, alignItems: 'center', justifyContent: 'center' },
  smallActionText: { color: cores.azul, fontWeight: '700', fontSize: 13 },
  profileCard: { paddingVertical: 10, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  sectionLabel: { color: cores.texto, fontSize: 13, fontWeight: '800', marginTop: 12 },
  formRow: { flexDirection: 'row', gap: 9 },
  limitEdit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  limitInput: { width: 53, color: cores.texto, textAlign: 'center', backgroundColor: cores.fundo, borderColor: cores.borda, borderWidth: 1, borderRadius: 8, paddingVertical: 7 },
  removeText: { color: cores.vermelho, fontSize: 10, marginLeft: 4 },
  removeAlarmAction: { backgroundColor: 'transparent', borderColor: cores.vermelho },
  removeAlarmText: { color: cores.vermelho, fontWeight: '700', fontSize: 13 },
  timer: { color: cores.texto, fontVariant: ['tabular-nums'], fontSize: 58, fontWeight: '900', textAlign: 'center', marginVertical: 18 },
  barRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 10 },
  barTrack: { flex: 1, height: 9, backgroundColor: cores.fundo, borderRadius: 99, overflow: 'hidden', marginVertical: 5 },
  barFill: { backgroundColor: cores.azul, height: '100%', borderRadius: 99 },
  mission: { paddingVertical: 11, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  tabs: { flexDirection: 'row', backgroundColor: cores.cartao, borderTopWidth: 1, borderTopColor: cores.borda, paddingBottom: Platform.OS === 'android' ? 4 : 8 },
  tab: { flex: 1, minHeight: 56, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabText: { fontSize: 12, color: cores.suave, fontWeight: '600' },
  tabTextActive: { color: cores.azul },
  errorBanner: { backgroundColor: '#3D2029', paddingHorizontal: 16, paddingVertical: 10 },
  errorText: { color: cores.vermelho, fontSize: 12 },
  successBanner: { backgroundColor: '#1F3D3B', paddingHorizontal: 16, paddingVertical: 8 },
  successText: { color: cores.verde, fontSize: 12 },
  loading: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center' },
  apiAddress: { textAlign: 'center', color: cores.suave, fontSize: 9, paddingVertical: 10 },
  introBlock: { paddingHorizontal: 2, paddingTop: 2, paddingBottom: 4 },
  addSchedule: { alignSelf: 'flex-end', minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#3A2F52', borderWidth: 1, borderColor: cores.azul, marginBottom: 8 },
  addScheduleText: { color: cores.azul, fontSize: 14, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingVertical: 22, gap: 7 },
  emptyIcon: { marginBottom: 4 },
  scheduleCard: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  scheduleIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#3A2F52', alignItems: 'center', justifyContent: 'center' },
  scheduleState: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  scheduleToggle: { width: 48, height: 48, borderRadius: 24, backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.borda, alignItems: 'center', justifyContent: 'center' },
  limitSummary: { paddingVertical: 9, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  choiceCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: cores.cartao, borderRadius: 16, padding: 14 },
  choiceCardDisabled: { opacity: 0.65 },
  choiceIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#3A2F52', alignItems: 'center', justifyContent: 'center' },
  segmentedControl: { flexDirection: 'row', padding: 4, backgroundColor: cores.cartao, borderRadius: 12, borderWidth: 1, borderColor: cores.borda },
  segment: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 9, paddingHorizontal: 8 },
  segmentActive: { backgroundColor: '#3A2F52' },
  segmentUnavailable: { opacity: 0.55 },
  segmentText: { color: cores.suave, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  segmentTextActive: { color: cores.azul, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 48 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: cores.suave, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: cores.azul, borderColor: cores.azul },
  intervalRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 8, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  timeInputWrap: { flex: 1 },
  timeCaption: { color: cores.suave, fontSize: 12, fontWeight: '600', marginBottom: 3 },
  timeInput: { color: cores.texto, backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.borda, borderRadius: 10, minHeight: 48, paddingHorizontal: 12, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  intervalSeparator: { color: cores.suave, paddingBottom: 12 },
  removeInterval: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  addInterval: { minHeight: 48, justifyContent: 'center', marginTop: 8, paddingVertical: 10 },
  addIntervalText: { color: cores.azul, fontSize: 12, fontWeight: '800' },
  weekDays: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  weekDay: { width: 42, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.borda },
  weekDaySelected: { backgroundColor: cores.azul, borderColor: cores.azul },
  weekDayText: { color: cores.suave, fontWeight: '800' },
  weekDayTextSelected: { color: '#1A1124' },
  reviewRow: { paddingVertical: 9, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  reviewLabel: { color: cores.suave, fontSize: 13, fontWeight: '600', marginBottom: 4 },
  selectionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  selectionDisabled: { opacity: 0.62 },
  selectionIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#3A2F52', alignItems: 'center', justifyContent: 'center' },
  pickerTabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: cores.borda },
  pickerTab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  pickerTabActive: { borderBottomColor: cores.azul },
  pickerTabText: { color: cores.suave, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  pickerTabTextActive: { color: cores.azul },
  appPickerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  stickyAction: { paddingTop: 8, paddingBottom: 12, backgroundColor: cores.fundo },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  durationInput: { width: 100, color: cores.texto, backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.borda, borderRadius: 10, padding: 12, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  appIconImage: { width: 34, height: 34, borderRadius: 9 },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroPortrait: { width: 100, minHeight: 106, borderRadius: 16, backgroundColor: cores.cartao, alignItems: 'center', justifyContent: 'center' },
  heroDetails: { flex: 1, minWidth: 0 },
  heroProgressTrack: { height: 7, backgroundColor: cores.fundo, borderRadius: 99, overflow: 'hidden', marginVertical: 7 },
  heroProgressFill: { height: '100%', backgroundColor: cores.azul, borderRadius: 99 },
  wardrobeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  wardrobeIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#3A2F52', alignItems: 'center', justifyContent: 'center' },
  domainEntry: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  domainAdd: { marginTop: 8, paddingHorizontal: 12, minWidth: 88, minHeight: 48, borderRadius: 10, backgroundColor: cores.azul, alignItems: 'center', justifyContent: 'center' },
  domainAddText: { color: '#1A1124', fontSize: 11, fontWeight: '800' },
  domainRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
  removeButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  globalRuleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 8, borderTopColor: cores.borda, borderTopWidth: StyleSheet.hairlineWidth },
});
