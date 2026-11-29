// Tela Principal: streak, card do personagem, grade de apps e botão de iniciar foco.
import { Sprite } from '../componentes/Sprite';
import { IconeFontAwesome } from '../componentes/IconeFontAwesome';
import type { Personagem, SituacaoDoApp, Streak } from '../tipos';

interface Props {
  apps: SituacaoDoApp[];
  personagem: Personagem | null;
  streak: Streak | null;
  equipados: string[];
  aoAbrirApp: (app: SituacaoDoApp) => void;
  aoIniciarFoco: () => void;
}

const TEXTO_DE_HOJE: Record<Streak['hoje'], string> = {
  EM_ANDAMENTO: 'Hoje: tudo dentro das metas',
  EM_RISCO: 'Hoje: cuidado, uma meta passou de 80%',
  NAO_CUMPRIDO: 'Hoje: uma meta estourou',
  SEM_METAS: 'Defina metas para contar a streak',
};

export function Principal({ apps, personagem, streak, equipados, aoAbrirApp, aoIniciarFoco }: Props) {
  return (
    <div className="tela tela-principal">
      <div className="cartao cartao-streak">
        <span className="streak-fogo"><IconeFontAwesome nome="fire" /></span>
        <div>
          <strong className="streak-numero">
            {streak ? streak.atual : '–'} {streak?.atual === 1 ? 'dia' : 'dias'}
          </strong>
          <span className="texto-suave">{streak ? TEXTO_DE_HOJE[streak.hoje] : 'Carregando…'}</span>
        </div>
      </div>

      <CartaoDoPersonagem personagem={personagem} equipados={equipados} />

      <div className="grade-apps">
        {apps.map((app) => (
          <button key={app.id} className="app" onClick={() => aoAbrirApp(app)}>
            <span className={`app-icone categoria-${app.categoria.toLowerCase()}`}>
              {app.icone}
              {app.bloqueado && <span className="selo selo-bloqueio"><IconeFontAwesome nome="lock" tamanho={11} /></span>}
              {!app.bloqueado && app.aviso && <span className="selo selo-aviso"><IconeFontAwesome nome="warning" tamanho={11} /></span>}
              {app.aberto && <span className="ponto-aberto" />}
            </span>
            <span className="app-nome">{app.nome}</span>
          </button>
        ))}
      </div>

      <button className="botao-principal" onClick={aoIniciarFoco}>
        Iniciar foco
      </button>
    </div>
  );
}

// RN15: subir de n para n+1 custa 100 × n XP; o nível n começa em 100 × n × (n − 1) / 2.
export function progressoDoNivel(personagem: Personagem): { atual: number; custo: number } {
  const n = personagem.nivel;
  const inicioDoNivel = (100 * n * (n - 1)) / 2;
  return { atual: personagem.xpTotal - inicioDoNivel, custo: 100 * n };
}

function CartaoDoPersonagem({ personagem, equipados }: { personagem: Personagem | null; equipados: string[] }) {
  if (personagem === null) {
    return <div className="cartao cartao-personagem texto-suave">Carregando personagem…</div>;
  }
  const xp = progressoDoNivel(personagem);
  const corDoHp = personagem.hp <= 30 ? 'var(--bloqueio)' : 'var(--sucesso)';
  return (
    <div className="cartao cartao-personagem">
      <div className="avatar">
        <Sprite estagio={personagem.estagio} equipados={equipados} tamanho={64} />
      </div>
      <div className="personagem-info">
        <div className="personagem-titulo">
          <strong>Nível {personagem.nivel}</strong>
          <span className="texto-suave">
            {personagem.estagio}
          </span>
          {personagem.exausto && <span className="selo-texto bloqueio">Exausto</span>}
          <span className="moedas"><IconeFontAwesome nome="money" /> {personagem.moedas}</span>
        </div>
        <BarraDeStatus rotulo="XP" valor={xp.atual} maximo={xp.custo} cor="var(--destaque)" />
        <BarraDeStatus rotulo="HP" valor={personagem.hp} maximo={100} cor={corDoHp} />
      </div>
    </div>
  );
}

export function BarraDeStatus({ rotulo, valor, maximo, cor }: { rotulo: string; valor: number; maximo: number; cor: string }) {
  const porcentagem = Math.max(0, Math.min(100, (valor / maximo) * 100));
  return (
    <div className="barra">
      <span className="barra-rotulo">{rotulo}</span>
      <div className="barra-trilho">
        <div className="barra-preenchida" style={{ width: `${porcentagem}%`, background: cor }} />
      </div>
      <span className="barra-valor">
        {valor}/{maximo}
      </span>
    </div>
  );
}
