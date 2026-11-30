import { useState } from 'react';
import { api } from '../api';
import { Chip, Interruptor } from '../componentes/Controles';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import { useDados, type PropsDeTela } from '../contexto';
import { horaLocal } from '../relogio';
import type { MetaDiaria, PerfilDeBloqueio, SituacaoDoApp } from '../tipos';

const PAUSAS_POR_DIA = 3;
const NOMES_DOS_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export type EdicaoDeBloqueio = PerfilDeBloqueio | 'novo';

interface Props extends PropsDeTela {
  aoEditarBloqueio: (bloqueio: EdicaoDeBloqueio) => void;
}

export function Bloqueios({ aoEditarBloqueio, ...props }: Props) {
  const { versao, mostrarErro } = props;
  const minuto = Math.floor(props.agora / 60_000);
  const perfis = useDados(() => api.perfis(), [versao, minuto], mostrarErro);
  const metas = useDados(() => api.metas(), [versao], mostrarErro);
  const contagens = useDados(() => api.limitesDeAberturas(), [versao], mostrarErro);
  const contagensWeb = useDados(() => api.limitesDeAberturasWeb(), [versao], mostrarErro);

  return (
    <section className="conteudo-secao-bloqueio" aria-labelledby="titulo-bloqueio">
      <div className="titulo-secao">
        <h2 id="titulo-bloqueio" className="titulo-bloqueio"><IconeFontAwesome nome="shield" tamanho={20} /> Bloqueios</h2>
        <button className="botao-secundario destaque" onClick={() => aoEditarBloqueio('novo')}>+ Adicionar</button>
      </div>
      {(perfis === null || metas === null || contagens === null || contagensWeb === null) && <p className="vazio">Carregando…</p>}
      {perfis?.length === 0 && metas?.length === 0 && contagens?.length === 0 && contagensWeb?.length === 0 && <p className="vazio">Nenhum bloqueio configurado.</p>}
      {perfis?.map((perfil) => (
        <CartaoDePerfil key={perfil.id} perfil={perfil} {...props} aoEditar={() => aoEditarBloqueio(perfil)} />
      ))}
      {metas?.map((meta) => <CartaoDeMeta key={meta.appId} meta={meta} {...props} />)}
      {contagens?.map((contagem) => (
        <div className="cartao meta" key={contagem.appId}>
          <span className="tipo-bloqueio"><IconeFontAwesome nome="refresh" /> Contagem de inicializações</span>
          <div className="meta-topo"><strong>{props.apps.find((app) => app.id === contagem.appId)?.nome ?? contagem.appId}</strong><span>{contagem.abertas}/{contagem.quantidade} aberturas</span></div>
          <button className="botao-secundario perigo" onClick={async () => {
            try {
              await api.removerLimiteDeAberturas(contagem.appId);
              props.avisar('Limite de aberturas removido.', 'sucesso');
              props.recarregar();
            } catch (erro) { props.mostrarErro(erro); }
          }}>Remover</button>
        </div>
      ))}
      {contagensWeb?.map((contagem) => (
        <div className="cartao meta" key={`${contagem.tipo}-${contagem.valor}`}>
          <span className="tipo-bloqueio"><IconeFontAwesome nome={contagem.tipo === 'sites' ? 'globe' : 'hashtag'} /> Contagem de acessos</span>
          <div className="meta-topo"><strong>{contagem.valor}</strong><span>{contagem.abertas}/{contagem.quantidade} acessos</span></div>
          <button className="botao-secundario perigo" onClick={async () => {
            try { await api.removerLimiteDeAberturasWeb(contagem.tipo, contagem.valor); props.recarregar(); }
            catch (erro) { props.mostrarErro(erro); }
          }}>Remover</button>
        </div>
      ))}
    </section>
  );
}

export function LimitesDiarios(props: PropsDeTela) {
  const metas = useDados(() => api.metas(), [props.versao], props.mostrarErro);
  if (metas === null) return <p className="vazio">Carregando…</p>;
  return (
    <>
      {metas.map((meta) => <CartaoDeMeta key={meta.appId} meta={meta} {...props} />)}
      <NovaMeta metas={metas} {...props} />
    </>
  );
}

// "1,2,3,4,5" → "Seg a Sex"; todos → "Todos os dias".
export function textoDosDias(dias: number[]): string {
  const ordenados = [...dias].sort();
  if (ordenados.length === 7) return 'Todos os dias';
  if (ordenados.join(',') === '1,2,3,4,5') return 'Seg a Sex';
  if (ordenados.join(',') === '0,6') return 'Fim de semana';
  return ordenados.map((d) => NOMES_DOS_DIAS[d]).join(', ');
}

function CartaoDePerfil({
  perfil,
  recarregar,
  avisar,
  mostrarErro,
  apps,
  aoEditar,
}: PropsDeTela & { perfil: PerfilDeBloqueio; aoEditar: () => void }) {
  const [pausando, setPausando] = useState(false);
  const usadas = PAUSAS_POR_DIA - perfil.pausasRestantesHoje;

  async function acao(fazer: () => Promise<unknown>, mensagem?: string) {
    try {
      await fazer();
      if (mensagem) avisar(mensagem, 'sucesso');
      setPausando(false);
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  return (
    <div className="cartao perfil">
      <span className="tipo-bloqueio"><IconeFontAwesome nome="clock" /> Horário</span>
      <div className="perfil-topo">
        <div>
          <strong>{perfil.nome}</strong>
          <span className="texto-suave">
            {textoDosDias(perfil.diasDaSemana)} · {perfil.inicio === '00:00' && perfil.fim === '24:00' ? 'Dia inteiro' : `${perfil.inicio}–${perfil.fim}`}
          </span>
        </div>
        <Interruptor
          ligado={perfil.ativo}
          rotulo={`Bloqueio ${perfil.nome}`}
          aoMudar={(ativo) => acao(() => api.definirPerfilAtivo(perfil.id, ativo))}
        />
      </div>

      <div className="perfil-selos">
        {perfil.pausadoAte ? (
          <span className="selo-texto aviso">Pausado até {horaLocal(Date.parse(perfil.pausadoAte))}</span>
        ) : (
          perfil.bloqueandoAgora && <span className="selo-texto bloqueio">Ativo agora</span>
        )}
        <div className="mini-apps perfil-apps">
          {perfil.apps.map((id) => {
            const app = apps.find((item) => item.id === id);
            return (
              <span
                key={id}
                className={app ? `mini-app categoria-${app.categoria.toLowerCase()}` : 'mini-app'}
                title={app?.nome ?? id}
                aria-label={app?.nome ?? id}
                role="img"
              >
                {app ? <IconeDeApp app={app} /> : id}
              </span>
            );
          })}
        </div>
      </div>

      {((perfil.regrasWeb?.sites.length ?? 0) > 0 || (perfil.regrasWeb?.palavras.length ?? 0) > 0) && (
        <div className="resumo-regras-agenda texto-suave">
          {perfil.regrasWeb.sites.length > 0 && <span><IconeFontAwesome nome="globe" /> {perfil.regrasWeb.sites.length} {perfil.regrasWeb.sites.length === 1 ? 'site' : 'sites'}</span>}
          {perfil.regrasWeb.palavras.length > 0 && <span><IconeFontAwesome nome="hashtag" /> {perfil.regrasWeb.palavras.length} {perfil.regrasWeb.palavras.length === 1 ? 'palavra-chave' : 'palavras-chave'}</span>}
        </div>
      )}

      {pausando ? (
        <div className="perfil-pausa">
          <span className="texto-suave">
            {usadas} de {PAUSAS_POR_DIA} pausas hoje
          </span>
          <div className="linha-chips">
            {[5, 15, 30].map((minutos) => (
              <Chip
                key={minutos}
                aoClicar={() => acao(() => api.pausarPerfil(perfil.id, minutos), `${perfil.nome} pausado por ${minutos} min`)}
              >
                {minutos} min
              </Chip>
            ))}
            <button className="link" onClick={() => setPausando(false)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="linha-botoes">
          {perfil.bloqueandoAgora && (
            <button
              className="botao-secundario"
              disabled={perfil.pausasRestantesHoje === 0}
              onClick={() => setPausando(true)}
            >
              Pausar ({usadas} de {PAUSAS_POR_DIA} hoje)
            </button>
          )}
          <button className="botao-secundario" onClick={aoEditar}>
            Editar
          </button>
        </div>
      )}
    </div>
  );
}

const COR_DO_STATUS: Record<MetaDiaria['status'], string> = {
  OK: 'var(--sucesso)',
  AVISO: 'var(--aviso)',
  ESTOURADO: 'var(--bloqueio)',
};

function CartaoDeMeta({ meta, apps, recarregar, avisar, mostrarErro }: PropsDeTela & { meta: MetaDiaria }) {
  const [editando, setEditando] = useState(false);
  const app = apps.find((item) => item.id === meta.appId);
  const nome = app?.nome ?? meta.appId;
  const porcentagem = Math.min(100, (meta.minutosUsados / meta.minutos) * 100);

  async function remover() {
    try {
      await api.removerMeta(meta.appId);
      avisar(`Meta de ${nome} removida`, 'sucesso');
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  return (
    <div className="cartao meta">
      <span className="tipo-bloqueio"><IconeFontAwesome nome="hourglass" /> Limite diário</span>
      <div className="meta-topo">
        <strong className="meta-app">
          {app && <IconeDeApp app={app} />}
          {nome}
        </strong>
        <span className="meta-valor" style={{ color: COR_DO_STATUS[meta.status] }}>
          {meta.minutosUsados}/{meta.minutos} min
        </span>
      </div>
      <div className="barra-trilho">
        <div className="barra-preenchida" style={{ width: `${porcentagem}%`, background: COR_DO_STATUS[meta.status] }} />
      </div>
      {editando ? (
        <SeletorDeMinutos
          inicial={meta.minutos}
          aoSalvar={async (minutos) => {
            try {
              await api.definirMeta(meta.appId, minutos);
              avisar(`Meta de ${nome}: ${minutos} min por dia`, 'sucesso');
              setEditando(false);
              recarregar();
            } catch (erro) {
              mostrarErro(erro);
            }
          }}
          aoCancelar={() => setEditando(false)}
        />
      ) : (
        <div className="linha-botoes">
          <button className="botao-secundario" onClick={() => setEditando(true)}>
            Alterar
          </button>
          <button className="botao-secundario perigo" onClick={remover}>
            Remover
          </button>
        </div>
      )}
    </div>
  );
}

function NovaMeta({ metas, apps, recarregar, avisar, mostrarErro }: PropsDeTela & { metas: MetaDiaria[] }) {
  const semMeta = apps.filter((app) => !metas.some((meta) => meta.appId === app.id));
  const [appId, setAppId] = useState('');
  if (semMeta.length === 0) return null;
  const escolhido: SituacaoDoApp | undefined = semMeta.find((app) => app.id === appId);

  return (
    <div className="cartao meta nova-meta">
      <label className="campo">
        <span>Novo limite</span>
        <select value={appId} onChange={(e) => setAppId(e.target.value)}>
          <option value="">Escolha um app…</option>
          {semMeta.map((app) => (
            <option key={app.id} value={app.id}>
              {app.nome}
            </option>
          ))}
        </select>
      </label>
      {escolhido && (
        <SeletorDeMinutos
          inicial={30}
          aoSalvar={async (minutos) => {
            try {
              await api.definirMeta(escolhido.id, minutos);
              avisar(`Meta de ${escolhido.nome}: ${minutos} min por dia`, 'sucesso');
              setAppId('');
              recarregar();
            } catch (erro) {
              mostrarErro(erro);
            }
          }}
          aoCancelar={() => setAppId('')}
        />
      )}
    </div>
  );
}

// 15, 30 ou 60 min, ou um valor livre.
function SeletorDeMinutos({
  inicial,
  aoSalvar,
  aoCancelar,
}: {
  inicial: number;
  aoSalvar: (minutos: number) => void;
  aoCancelar: () => void;
}) {
  const [texto, setTexto] = useState(String(inicial));
  const minutos = Number(texto);
  const valido = Number.isInteger(minutos) && minutos > 0;
  return (
    <div className="seletor-minutos">
      <div className="linha-chips">
        {[15, 30, 60].map((valor) => (
          <Chip key={valor} ativo={minutos === valor} aoClicar={() => setTexto(String(valor))}>
            {valor} min
          </Chip>
        ))}
        <input
          className="minutos-livres"
          type="number"
          min={1}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-label="Minutos por dia"
        />
      </div>
      <div className="linha-botoes">
        <button className="botao-secundario" onClick={aoCancelar}>
          Cancelar
        </button>
        <button className="botao-secundario destaque" disabled={!valido} onClick={() => aoSalvar(minutos)}>
          Salvar
        </button>
      </div>
    </div>
  );
}
