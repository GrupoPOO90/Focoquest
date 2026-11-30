import { useState } from 'react';
import { Segmentos } from '../componentes/Controles';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import type { EntradaDePerfil, SituacaoDoApp } from '../tipos';
import { EditorDeRegrasWeb } from '../componentes/EditorDeRegrasWeb';

export const TIPOS_DE_ALVO = [
  { valor: 'apps', rotulo: 'Apps', icone: 'thLarge' },
  { valor: 'sites', rotulo: 'Sites', icone: 'globe' },
  { valor: 'palavras', rotulo: 'Palavras-chave', icone: 'hashtag' },
] as const;

export type TipoDeAlvo = typeof TIPOS_DE_ALVO[number]['valor'];
type Alvos = Pick<EntradaDePerfil, 'apps' | 'regrasWeb'>;

export function ListaDeBloqueios({ inicial, alvos, apps, aoSalvar, limite = false }: {
  inicial: TipoDeAlvo;
  alvos: Alvos;
  apps: SituacaoDoApp[];
  aoSalvar: (alvos: Alvos) => void;
  limite?: boolean;
}) {
  const [tipo, setTipo] = useState<TipoDeAlvo>(inicial);
  const [rascunho, setRascunho] = useState(alvos);

  return (
    <>
      <Segmentos opcoes={[...TIPOS_DE_ALVO]} valor={tipo} aoMudar={setTipo} />
      {tipo === 'apps' ? (
        <SeletorDeApps
          apps={apps}
          limite={limite}
          selecionados={rascunho.apps}
          aoAlterar={(ids) => setRascunho((atual) => ({ ...atual, apps: ids }))}
        />
      ) : (
        <div className="cartao regras-web">
          <EditorDeRegrasWeb
            key={tipo}
            tipo={tipo}
            valores={rascunho.regrasWeb[tipo]}
            aoAlterar={(valores) => setRascunho((atual) => ({
              ...atual,
              regrasWeb: { ...atual.regrasWeb, [tipo]: valores },
            }))}
          />
        </div>
      )}
      <div className="rodape-fluxo">
        <button className="botao-principal" onClick={() => aoSalvar(rascunho)}>Salvar lista</button>
      </div>
    </>
  );
}

const GRUPOS = [
  { categoria: 'DISTRACAO', rotulo: 'Distrações', icone: 'gamepad' },
  { categoria: 'PRODUTIVIDADE', rotulo: 'Produtividade', icone: 'fileText' },
] as const;

function SeletorDeApps({ apps, selecionados, aoAlterar, limite }: {
  apps: SituacaoDoApp[];
  selecionados: string[];
  aoAlterar: (ids: string[]) => void;
  limite: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [expandidos, setExpandidos] = useState<string[]>([]);
  const termo = busca.trim().toLocaleLowerCase('pt-BR');
  const filtrados = apps.filter((app) => (limite || app.categoria !== 'ESSENCIAL')
    && app.nome.toLocaleLowerCase('pt-BR').includes(termo));

  function selecionar(ids: string[], marcado: boolean) {
    aoAlterar(marcado ? [...new Set([...selecionados, ...ids])] : selecionados.filter((id) => !ids.includes(id)));
  }

  return (
    <>
      <label className="campo">
        Buscar apps
        <input type="search" value={busca} onChange={(evento) => setBusca(evento.target.value)} />
      </label>
      {filtrados.length === 0 && <p className="vazio">Nenhum app encontrado.</p>}
      {[...GRUPOS, ...(limite ? [{ categoria: 'ESSENCIAL' as const, rotulo: 'Essenciais', icone: 'phone' as const }] : [])].map(({ categoria, rotulo, icone }) => {
        const grupo = filtrados.filter((app) => app.categoria === categoria);
        if (grupo.length === 0) return null;
        const ids = grupo.map((app) => app.id);
        const marcados = ids.filter((id) => selecionados.includes(id)).length;
        const aberto = !!termo || expandidos.includes(categoria);
        return (
          <section className="cartao grupo-de-apps" key={categoria} aria-label={rotulo}>
            <div className="linha-selecao">
              <button
                className="botao-grupo"
                aria-expanded={aberto}
                aria-controls={`grupo-${categoria}`}
                onClick={() => setExpandidos(aberto ? expandidos.filter((item) => item !== categoria) : [...expandidos, categoria])}
                disabled={!!termo}
              >
                <span className={`icone-de-selecao categoria-${categoria.toLowerCase()}`}><IconeFontAwesome nome={icone} /></span>
                <strong>{rotulo}</strong>
                <span className="texto-suave">{marcados}/{ids.length}</span>
                <IconeFontAwesome nome={aberto ? 'chevronDown' : 'chevronRight'} tamanho={11} />
              </button>
              <input
                type="checkbox"
                aria-label={`Selecionar apps de ${rotulo}`}
                checked={marcados === ids.length}
                ref={(input) => { if (input) input.indeterminate = marcados > 0 && marcados < ids.length; }}
                onChange={(evento) => selecionar(ids, evento.target.checked)}
              />
            </div>
            <div id={`grupo-${categoria}`} hidden={!aberto}>
              {grupo.map((app) => (
                <label key={app.id} className="linha-selecao item-de-app">
                  <span className={`icone-de-selecao categoria-${app.categoria.toLowerCase()}`}><IconeDeApp app={app} /></span>
                  <span>{app.nome}</span>
                  <input type="checkbox" checked={selecionados.includes(app.id)} onChange={(evento) => selecionar([app.id], evento.target.checked)} />
                </label>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
