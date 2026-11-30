// Tela Estatísticas (M1): foco nos 7 dias (RN03), ranking de uso e horários de pico (RN04).
import { useState } from 'react';
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { Interruptor, Segmentos, TituloDeSecao } from '../componentes/Controles';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import { diaCurto, duracao, useDados, type PropsDeTela } from '../contexto';
import { cores } from '../tema';
import type { Alarme, SugestaoDeAlarme } from '../tipos';

// Meta diária de foco do usuário de demonstração (usuarios.meta_foco_min no seed).
const META_DE_FOCO_MIN = 50;
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

type Periodo = 'semana' | 'hoje' | 'tendencia';

function letraDoDia(dia: string): string {
  return LETRAS[new Date(dia + 'T12:00:00Z').getUTCDay()];
}

export function Estatisticas(props: PropsDeTela) {
  const { versao, mostrarErro } = props;
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [semanasAtras, setSemanasAtras] = useState(0);
  const semana = useDados(() => api.semana(periodo === 'hoje' ? 0 : semanasAtras), [versao, periodo, semanasAtras], mostrarErro);
  const ranking = useDados(() => api.usoPorApp(periodo === 'hoje' ? 'hoje' : 'semana'), [versao, periodo], mostrarErro);
  const tendencia = useDados(() => Promise.all([3, 2, 1, 0].map((offset) => api.semana(offset))), [versao], mostrarErro);
  const totalUso = ranking?.reduce((total, app) => total + app.minutos, 0) ?? 0;

  const focoDeHoje = semana && periodo === 'hoje' ? semana.dias[semana.dias.length - 1].minutos : 0;

  return (
    <div className="tela">
      <h1>Estatísticas</h1>
      <Segmentos
        opcoes={[
          { valor: 'hoje', rotulo: 'Dia' },
          { valor: 'semana', rotulo: 'Semana' },
          { valor: 'tendencia', rotulo: 'Tendência' },
        ]}
        valor={periodo}
        aoMudar={setPeriodo}
      />

      {periodo === 'tendencia' ? (
        <div className="cartao resumo-foco">
          <span className="texto-suave">Foco nas últimas 4 semanas</span>
          <strong className="total-foco">{tendencia ? duracao(tendencia.reduce((total, item) => total + item.total, 0)) : '–'}</strong>
          {tendencia && <div className="grafico"><ResponsiveContainer width="100%" height={170}><BarChart data={tendencia} margin={{ top: 14, right: 4, left: -24, bottom: 0 }}><XAxis dataKey="inicio" tickFormatter={diaCurto} tick={{ fill: cores.textoSuave, fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: cores.textoSuave, fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip itemStyle={{ color: cores.texto }} labelFormatter={(dia: string) => diaCurto(dia)} formatter={(minutos: number) => [duracao(minutos), 'Foco']} contentStyle={{ background: cores.cartao, border: 'none', borderRadius: 8, color: cores.texto }} /><Bar dataKey="total" fill={cores.destaque} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>}
        </div>
      ) : semana === null ? (
        <p className="texto-suave">Carregando…</p>
      ) : periodo === 'hoje' ? (
        <div className="cartao resumo-foco">
          <span className="texto-suave">Foco hoje</span>
          <strong className="total-foco">{duracao(focoDeHoje)}</strong>
          <span className="texto-suave">Meta diária: {META_DE_FOCO_MIN} min</span>
        </div>
      ) : (
        <div className="cartao resumo-foco">
          <div className="navegacao-semana">
            <button className="seta" onClick={() => setSemanasAtras(semanasAtras + 1)} aria-label="Semana anterior">
              ‹
            </button>
            <span>
              {semanasAtras === 0 ? 'Últimos 7 dias' : `${diaCurto(semana.inicio)} – ${diaCurto(semana.fim)}`}
            </span>
            <button
              className="seta"
              disabled={semanasAtras === 0}
              onClick={() => setSemanasAtras(semanasAtras - 1)}
              aria-label="Semana seguinte"
            >
              ›
            </button>
          </div>
          <div className="total-linha">
            <strong className="total-foco">{duracao(semana.total)}</strong>
            <Variacao valor={semana.variacaoPercentual} />
          </div>
          <span className="texto-suave">de foco · {duracao(semana.totalAnterior)} nos 7 dias antes</span>
          <div className="grafico">
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={semana.dias} margin={{ top: 14, right: 4, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="dia"
                  tickFormatter={letraDoDia}
                  tick={{ fill: cores.textoSuave, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: cores.textoSuave, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  itemStyle={{ color: cores.texto }}
                  contentStyle={{ background: cores.cartao, border: 'none', borderRadius: 8, color: cores.texto }}
                  labelFormatter={(dia: string) => diaCurto(dia)}
                  formatter={(minutos: number) => [`${minutos} min`, 'Foco']}
                />
                <ReferenceLine
                  y={META_DE_FOCO_MIN}
                  stroke={cores.aviso}
                  strokeDasharray="5 4"
                  label={{ value: `meta ${META_DE_FOCO_MIN}`, fill: cores.aviso, fontSize: 10, position: 'insideTopRight' }}
                />
                <Bar dataKey="minutos" radius={[6, 6, 0, 0]}>
                  {semana.dias.map((dia) => (
                    <Cell
                      key={dia.dia}
                      fill={dia.minutos >= META_DE_FOCO_MIN ? cores.destaque : cores.destaque + '73'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="cartao estatistica-uso"><span className="texto-suave">{periodo === 'hoje' ? 'Tempo de uso hoje' : 'Tempo de uso nos últimos 7 dias'}</span><strong className="total-foco">{ranking === null ? '–' : duracao(totalUso)}</strong></div>
      <TituloDeSecao>{periodo === 'hoje' ? 'Aplicativos mais usados hoje' : 'Aplicativos mais usados nos últimos 7 dias'}</TituloDeSecao>
      <div className="cartao ranking">
        {ranking === null && <p className="texto-suave">Carregando…</p>}
        {ranking?.length === 0 && <p className="vazio">Nenhum uso registrado.</p>}
        {ranking?.map((uso, posicao) => (
          <div key={uso.appId} className="ranking-linha">
            <span className="ranking-posicao">{props.apps.find((app) => app.id === uso.appId) ? <IconeDeApp app={props.apps.find((app) => app.id === uso.appId)!} /> : posicao + 1}</span>
            <span className="ranking-nome">{uso.nome}</span>
            <div className="barra-trilho">
              <div
                className="barra-preenchida"
                style={{ width: `${(uso.minutos / Math.max(1, ranking[0].minutos)) * 100}%`, background: 'var(--destaque)' }}
              />
            </div>
            <span className="ranking-minutos">{duracao(uso.minutos)}</span>
          </div>
        ))}
      </div>

      <HorariosDePico {...props} />
    </div>
  );
}

function Variacao({ valor }: { valor: number | null }) {
  if (valor === null) {
    return <span className="variacao neutra">—</span>;
  }
  const classe = valor > 0 ? 'positiva' : valor < 0 ? 'negativa' : 'neutra';
  const seta = valor > 0 ? '▲' : valor < 0 ? '▼' : '';
  return (
    <span className={`variacao ${classe}`}>
      {seta} {valor > 0 ? '+' : ''}
      {valor}%
    </span>
  );
}

// "Agora não" vale até o fim do dia, só neste navegador.
function chaveDeRecusa(agora: number): string {
  return 'focoquest-alarmes-recusados-' + new Date(agora).toISOString().slice(0, 10);
}

function lerRecusados(agora: number): string[] {
  try {
    return JSON.parse(localStorage.getItem(chaveDeRecusa(agora)) ?? '[]');
  } catch {
    return [];
  }
}

function HorariosDePico({ agora, versao, apps, recarregar, avisar, mostrarErro }: PropsDeTela) {
  const sugestoes = useDados(() => api.sugestoesDeAlarme(), [versao], mostrarErro);
  const alarmes = useDados(() => api.alarmes(), [versao], mostrarErro);
  const [recusados, setRecusados] = useState<string[]>(() => lerRecusados(agora));
  const nome = (appId: string) => apps.find((app) => app.id === appId)?.nome ?? appId;
  const visiveis = (sugestoes ?? []).filter((s) => !recusados.includes(s.appId));

  function recusar(appId: string) {
    const lista = [...recusados, appId];
    setRecusados(lista);
    try {
      localStorage.setItem(chaveDeRecusa(agora), JSON.stringify(lista));
    } catch {
      // Sem armazenamento: a recusa vale só enquanto a página estiver aberta.
    }
  }

  async function acao(fazer: () => Promise<unknown>, mensagem?: string) {
    try {
      await fazer();
      if (mensagem) avisar(mensagem, 'sucesso');
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  return (
    <>
      <TituloDeSecao>Horários de pico</TituloDeSecao>
      {visiveis.length === 0 && (alarmes?.length ?? 0) === 0 && (
        <p className="vazio">Nenhum horário de pico encontrado nos últimos 7 dias.</p>
      )}
      {visiveis.map((sugestao) => (
        <CartaoDeSugestao
          key={sugestao.appId}
          sugestao={sugestao}
          nomeDoApp={nome(sugestao.appId)}
          aoCriar={(horario) =>
            acao(() => api.criarAlarme(sugestao.appId, horario), `Alarme do ${nome(sugestao.appId)} às ${horario}`)
          }
          aoRecusar={() => recusar(sugestao.appId)}
        />
      ))}
      {alarmes?.map((alarme) => (
        <CartaoDeAlarme
          key={alarme.id}
          alarme={alarme}
          nomeDoApp={nome(alarme.appId)}
          aoMudar={(mudanca) => acao(() => api.editarAlarme(alarme.id, mudanca))}
          aoRemover={() => acao(() => api.removerAlarme(alarme.id), 'Alarme removido')}
        />
      ))}
    </>
  );
}

function CartaoDeSugestao({
  sugestao,
  nomeDoApp,
  aoCriar,
  aoRecusar,
}: {
  sugestao: SugestaoDeAlarme;
  nomeDoApp: string;
  aoCriar: (horario: string) => void;
  aoRecusar: () => void;
}) {
  const [horario, setHorario] = useState(sugestao.horarioSugerido);
  return (
    <div className="cartao sugestao">
      <div>
        <strong><IconeFontAwesome nome="bell" /> {nomeDoApp}</strong>
        <p className="texto-suave">
          Você abre o {nomeDoApp} entre {sugestao.faixa} e {Number(sugestao.faixa.slice(0, 2)) + 1}:00 em{' '}
          {sugestao.dias} dos últimos 7 dias. Quer um lembrete antes?
        </p>
      </div>
      <div className="linha-botoes">
        <input type="time" value={horario} onChange={(e) => setHorario(e.target.value)} aria-label="Horário do alarme" />
        <button className="botao-secundario destaque" onClick={() => aoCriar(horario)}>
          Criar alarme
        </button>
        <button className="botao-secundario" onClick={aoRecusar}>
          Agora não
        </button>
      </div>
    </div>
  );
}

function CartaoDeAlarme({
  alarme,
  nomeDoApp,
  aoMudar,
  aoRemover,
}: {
  alarme: Alarme;
  nomeDoApp: string;
  aoMudar: (mudanca: { horario?: string; ativo?: boolean }) => void;
  aoRemover: () => void;
}) {
  const [horario, setHorario] = useState(alarme.horario);
  return (
    <div className="cartao alarme">
      <div className="alarme-topo">
        <div>
          <strong>{nomeDoApp}</strong>
          <span className="texto-suave">Alarme diário</span>
        </div>
        <Interruptor ligado={alarme.ativo} rotulo={`Alarme do ${nomeDoApp}`} aoMudar={(ativo) => aoMudar({ ativo })} />
      </div>
      <div className="linha-botoes">
        <input
          type="time"
          value={horario}
          onChange={(e) => setHorario(e.target.value)}
          onBlur={() => horario !== alarme.horario && aoMudar({ horario })}
          aria-label="Horário do alarme"
        />
        <button className="botao-secundario perigo" onClick={aoRemover}>
          Remover
        </button>
      </div>
    </div>
  );
}
