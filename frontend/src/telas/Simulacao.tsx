import { TituloDeSecao } from '../componentes/Controles';
import { IconeDeApp } from '../componentes/IconeDeApp';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import type { SituacaoDoApp } from '../tipos';

export function Simulacao({ apps, aoAbrirApp, aoAbrirNavegador }: {
  apps: SituacaoDoApp[];
  aoAbrirApp: (app: SituacaoDoApp) => void;
  aoAbrirNavegador: () => void;
}) {
  return (
    <div className="tela">
      <h1>Simulação</h1>
      <button className="cartao escolha-de-bloqueio" onClick={aoAbrirNavegador}>
        <IconeFontAwesome nome="globe" tamanho={22} />
        <strong>Navegador simulado</strong>
        <IconeFontAwesome nome="chevronRight" tamanho={12} />
      </button>
      <TituloDeSecao>Aplicativos</TituloDeSecao>
      <div className="grade-apps">
        {apps.map((app) => (
          <button key={app.id} className="app" onClick={() => aoAbrirApp(app)}>
            <span className={`app-icone categoria-${app.categoria.toLowerCase()}`}>
              <IconeDeApp app={app} />
              {app.bloqueado && <span className="selo selo-bloqueio"><IconeFontAwesome nome="lock" tamanho={11} /></span>}
              {!app.bloqueado && app.aviso && <span className="selo selo-aviso"><IconeFontAwesome nome="warning" tamanho={11} /></span>}
              {app.aberto && <span className="ponto-aberto" />}
            </span>
            <span className="app-nome">{app.nome}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
