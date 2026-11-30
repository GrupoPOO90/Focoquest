import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api';
import { Interruptor } from '../componentes/Controles';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import { duracao, type PropsDeTela } from '../contexto';
import type { EntradaDePerfil } from '../tipos';
import { textoDosDias, type EdicaoDeBloqueio } from './Bloqueios';
import { ListaDeBloqueios, TIPOS_DE_ALVO, type TipoDeAlvo } from './ListaDeBloqueios';

const TITULOS = {
  tipo: 'Criar novo bloqueio',
  tempo: 'Tempo ativo',
  'ajustar-tempo': 'Tempo ativo',
  revisao: 'Novo bloqueio',
  lista: 'Lista de bloqueios',
  limite: 'Limite de uso',
  contagem: 'Contagem de inicializações',
};

type Horario = Pick<EntradaDePerfil, 'inicio' | 'fim' | 'diasDaSemana'>;

export function FluxoDeBloqueio({ bloqueio, aoSair, ...props }: PropsDeTela & {
  bloqueio: EdicaoDeBloqueio;
  aoSair: () => void;
}) {
  const perfil = bloqueio === 'novo' ? null : bloqueio;
  const [etapa, setEtapa] = useState<keyof typeof TITULOS>(perfil ? 'revisao' : 'tipo');
  const [alvo, setAlvo] = useState<TipoDeAlvo>('apps');
  const [retornoDaLista, setRetornoDaLista] = useState<'revisao' | 'limite' | 'contagem'>('revisao');
  const [entrada, setEntrada] = useState<EntradaDePerfil>({
    nome: perfil?.nome ?? '',
    apps: perfil?.apps ?? [],
    regrasWeb: perfil?.regrasWeb ?? { sites: [], palavras: [] },
    diasDaSemana: perfil?.diasDaSemana ?? [1, 2, 3, 4, 5],
    inicio: perfil?.inicio ?? '09:00',
    fim: perfil?.fim ?? '12:00',
  });
  const [ocupado, setOcupado] = useState(false);
  const [minutosLimite, setMinutosLimite] = useState('30');
  const [quantidadeAberturas, setQuantidadeAberturas] = useState('5');
  const titulo = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.closest('.conteudo')?.scrollTo({ top: 0 });
  }, [etapa]);

  function voltar() {
    if (etapa === 'lista') setEtapa(retornoDaLista);
    else if (etapa === 'ajustar-tempo') setEtapa('revisao');
    else if (etapa === 'tempo' || etapa === 'limite' || etapa === 'contagem') setEtapa('tipo');
    else if (etapa === 'revisao' && !perfil) setEtapa('tempo');
    else aoSair();
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    try {
      if (perfil) await api.editarPerfil(perfil.id, entrada);
      else await api.criarPerfil(entrada);
      props.avisar(perfil ? 'Bloqueio atualizado.' : 'Bloqueio criado.', 'sucesso');
      props.recarregar();
      aoSair();
    } catch (erro) {
      props.mostrarErro(erro);
    } finally {
      setOcupado(false);
    }
  }

  async function remover() {
    if (!perfil || ocupado) return;
    setOcupado(true);
    try {
      await api.removerPerfil(perfil.id);
      props.avisar('Bloqueio removido.', 'sucesso');
      props.recarregar();
      aoSair();
    } catch (erro) {
      props.mostrarErro(erro);
    } finally {
      setOcupado(false);
    }
  }

  async function salvarLimite(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    try {
      await api.criarLimites(entrada.apps, Number(minutosLimite));
      props.avisar('Limites de uso criados.', 'sucesso');
      props.recarregar();
      aoSair();
    } catch (erro) {
      props.mostrarErro(erro);
    } finally {
      setOcupado(false);
    }
  }

  const total = entrada.apps.length + entrada.regrasWeb.sites.length + entrada.regrasWeb.palavras.length;

  return (
    <div className="tela tela-fluxo">
      <header className="cabecalho-fluxo">
        <button type="button" className="link" onClick={voltar} disabled={ocupado}>‹ Voltar</button>
        <h1 tabIndex={-1} ref={titulo}>{etapa === 'revisao' && perfil ? 'Editar bloqueio' : TITULOS[etapa]}</h1>
      </header>
      {etapa === 'tipo' && (
        <>
          <p className="texto-suave">Escolha como deseja limitar o uso.</p>
          <button className="cartao escolha-de-bloqueio" onClick={() => setEtapa('tempo')}>
            <span className="icone-opcao-bloqueio"><IconeFontAwesome nome="clock" tamanho={22} /></span>
            <span><strong>Horário</strong><span className="texto-suave">Bloqueie em dias e horários definidos.</span></span>
            <IconeFontAwesome nome="chevronRight" tamanho={12} />
          </button>
          <button className="cartao escolha-de-bloqueio" onClick={() => setEtapa('limite')}>
            <span className="icone-opcao-bloqueio"><IconeFontAwesome nome="hourglass" tamanho={22} /></span>
            <span><strong>Limite de uso</strong><span className="texto-suave">Defina quantos minutos por dia cada app pode ser usado.</span></span>
            <IconeFontAwesome nome="chevronRight" tamanho={12} />
          </button>
          <button className="cartao escolha-de-bloqueio" onClick={() => { setEntrada({ ...entrada, apps: [], regrasWeb: { sites: [], palavras: [] } }); setEtapa('contagem'); }}>
            <span className="icone-opcao-bloqueio"><IconeFontAwesome nome="refresh" tamanho={22} /></span>
            <span><strong>Contagem de inicializações</strong><span className="texto-suave">Limite as aberturas diárias de um aplicativo.</span></span>
            <IconeFontAwesome nome="chevronRight" tamanho={12} />
          </button>
        </>
      )}
      {etapa === 'contagem' && (
        <form className="formulario-fluxo" onSubmit={async (evento) => {
          evento.preventDefault();
          if (ocupado) return;
          setOcupado(true);
          try {
            await api.criarLimitesDeAberturas(entrada.apps, Number(quantidadeAberturas), entrada.regrasWeb);
            props.avisar('Limite de aberturas salvo.', 'sucesso');
            props.recarregar();
            aoSair();
          } catch (erro) { props.mostrarErro(erro); }
          finally { setOcupado(false); }
        }}>
          <h2>Lista de bloqueios</h2>
          <div className="cartao alvos-do-bloqueio">
            {TIPOS_DE_ALVO.map(({ valor, rotulo, icone }) => (
              <button className="alvo-do-bloqueio" type="button" key={valor} onClick={() => { setAlvo(valor); setRetornoDaLista('contagem'); setEtapa('lista'); }}>
                <IconeFontAwesome nome={icone} /><strong>{rotulo}</strong>
                <span className="texto-suave">{valor === 'apps' ? entrada.apps.length : entrada.regrasWeb[valor].length}</span>
                <IconeFontAwesome nome="chevronRight" tamanho={11} />
              </button>
            ))}
          </div>
          <label className="campo">Aberturas por dia
            <input type="number" min={1} step={1} required value={quantidadeAberturas} onChange={(evento) => setQuantidadeAberturas(evento.target.value)} />
          </label>
          <div className="rodape-fluxo"><button className="botao-principal" disabled={ocupado || total === 0} type="submit">Criar bloqueio</button></div>
        </form>
      )}
      {etapa === 'limite' && (
        <form className="formulario-fluxo" onSubmit={salvarLimite}>
          <label className="campo">
            Minutos por dia para cada aplicativo
            <input type="number" min={1} step={1} value={minutosLimite} onChange={(evento) => setMinutosLimite(evento.target.value)} required />
          </label>
          <h2>Lista de bloqueios</h2>
          <div className="cartao alvos-do-bloqueio">
            {TIPOS_DE_ALVO.map(({ valor, rotulo, icone }) => (
              <button className="alvo-do-bloqueio" type="button" key={valor} onClick={() => { setAlvo(valor); setRetornoDaLista('limite'); setEtapa('lista'); }}>
                <IconeFontAwesome nome={icone} />
                <strong>{rotulo}</strong>
                <span className="texto-suave">{valor === 'apps' ? entrada.apps.length : entrada.regrasWeb[valor].length}</span>
                <IconeFontAwesome nome="chevronRight" tamanho={11} />
              </button>
            ))}
          </div>
          {(entrada.regrasWeb.sites.length > 0 || entrada.regrasWeb.palavras.length > 0) && (
            <p className="regra-erro" role="status">Limites por site e palavra-chave ainda não estão disponíveis. Remova esses itens para salvar os limites dos apps.</p>
          )}
          <div className="rodape-fluxo">
            <button className="botao-principal" type="submit" disabled={ocupado || entrada.apps.length === 0 || entrada.regrasWeb.sites.length > 0 || entrada.regrasWeb.palavras.length > 0 || !Number.isInteger(Number(minutosLimite)) || Number(minutosLimite) < 1}>
              Criar bloqueio
            </button>
          </div>
        </form>
      )}
      {(etapa === 'tempo' || etapa === 'ajustar-tempo') && (
        <TempoAtivo
          inicial={entrada}
          aoContinuar={(horario) => {
            setEntrada((atual) => ({ ...atual, ...horario }));
            setEtapa('revisao');
          }}
        />
      )}
      {etapa === 'lista' && (
        <ListaDeBloqueios
          inicial={alvo} alvos={entrada} apps={props.apps} limite={retornoDaLista !== 'revisao'}
          aoSalvar={(alvos) => {
            setEntrada((atual) => ({ ...atual, ...alvos }));
            setEtapa(retornoDaLista);
          }}
        />
      )}
      {etapa === 'revisao' && (
        <form className="formulario-fluxo" onSubmit={salvar}>
          <label className="campo">
            Nome do bloqueio
            <input
              value={entrada.nome}
              onChange={(evento) => setEntrada({ ...entrada, nome: evento.target.value })}
              placeholder="Ex.: Estudo"
              required
            />
          </label>
          <h2>Condição</h2>
          <button className="cartao escolha-de-bloqueio" type="button" onClick={() => setEtapa('ajustar-tempo')}>
            <IconeFontAwesome nome="clock" tamanho={20} />
            <span><strong>{textoDoHorario(entrada)}</strong><span className="texto-suave">{textoDosDias(entrada.diasDaSemana)}</span></span>
            <IconeFontAwesome nome="chevronRight" tamanho={12} />
          </button>
          <h2>Lista de bloqueios</h2>
          <div className="cartao alvos-do-bloqueio">
            {TIPOS_DE_ALVO.map(({ valor, rotulo, icone }) => (
              <button className="alvo-do-bloqueio" type="button" key={valor} onClick={() => { setAlvo(valor); setRetornoDaLista('revisao'); setEtapa('lista'); }}>
                <IconeFontAwesome nome={icone} />
                <strong>{rotulo}</strong>
                <span className="texto-suave">{valor === 'apps' ? entrada.apps.length : entrada.regrasWeb[valor].length}</span>
                <IconeFontAwesome nome="chevronRight" tamanho={11} />
              </button>
            ))}
          </div>
          <div className="rodape-fluxo">
            <button className="botao-principal" type="submit" disabled={ocupado || !entrada.nome.trim() || total === 0}>
              {perfil ? 'Salvar alterações' : 'Criar bloqueio'}
            </button>
          </div>
          {perfil && <button className="botao-perigo" type="button" disabled={ocupado} onClick={remover}>Remover bloqueio</button>}
        </form>
      )}
    </div>
  );
}

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIA_INTEIRO = { inicio: '00:00', fim: '24:00' };

function eDiaInteiro({ inicio, fim }: Horario) {
  return inicio === DIA_INTEIRO.inicio && fim === DIA_INTEIRO.fim;
}

function textoDoHorario(horario: Horario) {
  return eDiaInteiro(horario) ? 'Dia inteiro' : `${horario.inicio}–${horario.fim}`;
}

function minutosDoHorario(horario: string) {
  const [horas, minutos] = horario.split(':').map(Number);
  return horas * 60 + minutos;
}

function TempoAtivo({ inicial, aoContinuar }: { inicial: Horario; aoContinuar: (horario: Horario) => void }) {
  const [diaInteiro, setDiaInteiro] = useState(eDiaInteiro(inicial));
  const [inicio, setInicio] = useState(eDiaInteiro(inicial) ? '09:00' : inicial.inicio);
  const [fim, setFim] = useState(inicial.fim === '24:00' ? (eDiaInteiro(inicial) ? '12:00' : '00:00') : inicial.fim);
  const [diasDaSemana, setDias] = useState(inicial.diasDaSemana);
  const valido = diaInteiro || (!!inicio && !!fim && inicio !== fim);
  const minutos = diaInteiro ? 1440 : (minutosDoHorario(fim) - minutosDoHorario(inicio) + 1440) % 1440;

  return (
    <form className="formulario-fluxo" onSubmit={(evento) => {
      evento.preventDefault();
      if (valido && diasDaSemana.length) aoContinuar({ ...(diaInteiro ? DIA_INTEIRO : { inicio, fim }), diasDaSemana });
    }}>
      <section className="cartao regras-web" aria-label="Horários">
        <div className="perfil-topo">
          <h2>Horários</h2>
          <span className="rotulo-interruptor texto-suave">Dia inteiro
            <Interruptor rotulo="Dia inteiro" ligado={diaInteiro} aoMudar={setDiaInteiro} />
          </span>
        </div>
        {!diaInteiro && (
          <div className="linha-campos">
            <label className="campo">Início<input type="time" value={inicio} onChange={(evento) => setInicio(evento.target.value)} required /></label>
            <label className="campo">Fim<input type="time" value={fim} onChange={(evento) => setFim(evento.target.value)} required /></label>
          </div>
        )}
        {!valido && inicio === fim && <p className="regra-erro">Escolha horários diferentes.</p>}
      </section>
      <section className="cartao regras-web" aria-label="Dias da semana">
        <div className="perfil-topo"><h2>Dias</h2><span className="texto-suave">{textoDosDias(diasDaSemana)}</span></div>
        <div className="dias-da-agenda">
          {DIAS.map((dia, indice) => {
            const ativo = diasDaSemana.includes(indice);
            return (
              <button
                key={dia} type="button" aria-pressed={ativo} className={ativo ? 'chip ativo' : 'chip'}
                onClick={() => setDias(ativo ? diasDaSemana.filter((item) => item !== indice) : [...diasDaSemana, indice])}
              >{dia}</button>
            );
          })}
        </div>
      </section>
      {valido && <p className="vazio">Tempo ativo por dia: {duracao(minutos)}.</p>}
      <div className="rodape-fluxo">
        <button type="submit" className="botao-principal" disabled={!valido || diasDaSemana.length === 0}>Continuar</button>
      </div>
    </form>
  );
}
