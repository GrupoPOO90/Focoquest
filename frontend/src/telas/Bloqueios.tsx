// Tela Bloqueios: perfis agendados (M2, RN05/RN06) e metas diárias por app (M3, RN09).
import { useState } from 'react';
import { api } from '../api';
import { Chip, Interruptor, TituloDeSecao } from '../componentes/Controles';
import { useDados, type PropsDeTela } from '../contexto';
import { horaLocal } from '../relogio';
import type { EntradaDePerfil, MetaDiaria, PerfilDeBloqueio, SituacaoDoApp } from '../tipos';

const PAUSAS_POR_DIA = 3;
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']; // 0 = domingo
const NOMES_DOS_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function Bloqueios(props: PropsDeTela) {
  const { versao, mostrarErro } = props;
  const perfis = useDados(() => api.perfis(), [versao], mostrarErro);
  const metas = useDados(() => api.metas(), [versao], mostrarErro);
  const [editando, setEditando] = useState<PerfilDeBloqueio | 'novo' | null>(null);

  if (editando !== null) {
    return (
      <EditorDePerfil
        {...props}
        perfil={editando === 'novo' ? null : editando}
        aoFechar={() => setEditando(null)}
      />
    );
  }

  return (
    <div className="tela">
      <h1>Bloqueios</h1>

      <TituloDeSecao acao={<button className="link" onClick={() => setEditando('novo')}>+ Novo perfil</button>}>
        Perfis
      </TituloDeSecao>
      {perfis === null && <p className="texto-suave">Carregando…</p>}
      {perfis?.map((perfil) => (
        <CartaoDePerfil key={perfil.id} perfil={perfil} {...props} aoEditar={() => setEditando(perfil)} />
      ))}

      <TituloDeSecao>Metas diárias</TituloDeSecao>
      {metas === null && <p className="texto-suave">Carregando…</p>}
      {metas?.map((meta) => <CartaoDeMeta key={meta.appId} meta={meta} {...props} />)}
      {metas && <NovaMeta metas={metas} {...props} />}
    </div>
  );
}

// "1,2,3,4,5" → "Seg a Sex"; todos → "Todos os dias".
function textoDosDias(dias: number[]): string {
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
      <div className="perfil-topo">
        <div>
          <strong>{perfil.nome}</strong>
          <span className="texto-suave">
            {textoDosDias(perfil.diasDaSemana)} · {perfil.inicio}–{perfil.fim}
          </span>
        </div>
        <Interruptor
          ligado={perfil.ativo}
          rotulo={`Perfil ${perfil.nome}`}
          aoMudar={(ativo) => acao(() => api.definirPerfilAtivo(perfil.id, ativo))}
        />
      </div>

      <div className="perfil-selos">
        {perfil.pausadoAte ? (
          <span className="selo-texto aviso">Pausado até {horaLocal(Date.parse(perfil.pausadoAte))}</span>
        ) : (
          perfil.bloqueandoAgora && <span className="selo-texto bloqueio">Ativo agora</span>
        )}
        <span className="perfil-apps">
          {perfil.apps.map((id) => apps.find((app) => app.id === id)?.icone ?? id).join(' · ')}
        </span>
      </div>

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

function EditorDePerfil({
  perfil,
  apps,
  recarregar,
  avisar,
  mostrarErro,
  aoFechar,
}: PropsDeTela & { perfil: PerfilDeBloqueio | null; aoFechar: () => void }) {
  const [entrada, setEntrada] = useState<EntradaDePerfil>(
    perfil
      ? { nome: perfil.nome, apps: perfil.apps, diasDaSemana: perfil.diasDaSemana, inicio: perfil.inicio, fim: perfil.fim }
      : { nome: '', apps: [], diasDaSemana: [1, 2, 3, 4, 5], inicio: '09:00', fim: '12:00' },
  );
  const bloqueaveis = apps.filter((app) => app.categoria !== 'ESSENCIAL');

  function alternar(lista: string[] | number[], item: string | number) {
    const valores = lista as (string | number)[];
    return valores.includes(item) ? valores.filter((v) => v !== item) : [...valores, item];
  }

  async function salvar() {
    try {
      if (perfil) {
        await api.editarPerfil(perfil.id, entrada);
      } else {
        await api.criarPerfil(entrada);
      }
      avisar(`Perfil ${entrada.nome} salvo`, 'sucesso');
      recarregar();
      aoFechar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  async function remover() {
    if (!perfil) return;
    try {
      await api.removerPerfil(perfil.id);
      avisar(`Perfil ${perfil.nome} removido`, 'sucesso');
      recarregar();
      aoFechar();
    } catch (erro) {
      mostrarErro(erro);
    }
  }

  return (
    <div className="tela">
      <div className="titulo-secao">
        <button className="link" onClick={aoFechar}>
          ‹ Voltar
        </button>
      </div>
      <h1>{perfil ? 'Editar perfil' : 'Novo perfil'}</h1>

      <label className="campo">
        <span>Nome</span>
        <input value={entrada.nome} onChange={(e) => setEntrada({ ...entrada, nome: e.target.value })} placeholder="Ex.: Estudo" />
      </label>

      <div className="campo">
        <span>Dias</span>
        <div className="linha-chips">
          {DIAS.map((letra, dia) => (
            <Chip
              key={dia}
              ativo={entrada.diasDaSemana.includes(dia)}
              aoClicar={() => setEntrada({ ...entrada, diasDaSemana: alternar(entrada.diasDaSemana, dia) as number[] })}
            >
              {letra}
            </Chip>
          ))}
        </div>
      </div>

      <div className="linha-campos">
        <label className="campo">
          <span>Início</span>
          <input type="time" value={entrada.inicio} onChange={(e) => setEntrada({ ...entrada, inicio: e.target.value })} />
        </label>
        <label className="campo">
          <span>Fim</span>
          <input type="time" value={entrada.fim} onChange={(e) => setEntrada({ ...entrada, fim: e.target.value })} />
        </label>
      </div>

      <div className="campo">
        <span>Apps bloqueados</span>
        <div className="linha-chips">
          {bloqueaveis.map((app) => (
            <Chip
              key={app.id}
              ativo={entrada.apps.includes(app.id)}
              aoClicar={() => setEntrada({ ...entrada, apps: alternar(entrada.apps, app.id) as string[] })}
            >
              {app.nome}
            </Chip>
          ))}
        </div>
      </div>

      <button className="botao-principal" onClick={salvar}>
        Salvar
      </button>
      {perfil && (
        <button className="botao-perigo" onClick={remover}>
          Remover perfil
        </button>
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
  const nome = apps.find((app) => app.id === meta.appId)?.nome ?? meta.appId;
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
      <div className="meta-topo">
        <strong>{nome}</strong>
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
  const semMeta = apps.filter(
    (app) => app.categoria !== 'ESSENCIAL' && !metas.some((meta) => meta.appId === app.id),
  );
  const [appId, setAppId] = useState('');
  if (semMeta.length === 0) return null;
  const escolhido: SituacaoDoApp | undefined = semMeta.find((app) => app.id === appId);

  return (
    <div className="cartao meta nova-meta">
      <label className="campo">
        <span>Nova meta</span>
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
