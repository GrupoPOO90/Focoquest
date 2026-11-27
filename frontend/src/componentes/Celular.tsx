// Moldura do celular: barra de status em cima, conteúdo no meio e abas embaixo.
import type { ReactNode } from 'react';
import { horaLocal } from '../relogio';

export type Aba = 'principal' | 'foco' | 'bloqueios' | 'estatisticas' | 'rpg';

const ABAS: { id: Aba; rotulo: string; icone: string }[] = [
  { id: 'principal', rotulo: 'Principal', icone: '⌂' },
  { id: 'foco', rotulo: 'Foco', icone: '◷' },
  { id: 'bloqueios', rotulo: 'Bloqueios', icone: '⊘' },
  { id: 'estatisticas', rotulo: 'Estatísticas', icone: '▥' },
  { id: 'rpg', rotulo: 'RPG', icone: '⚔' },
];

interface Props {
  agora: number;
  demo: boolean;
  aba: Aba;
  aoTrocarAba: (aba: Aba) => void;
  mostrarAbas: boolean;
  children: ReactNode;
}

export function Celular({ agora, demo, aba, aoTrocarAba, mostrarAbas, children }: Props) {
  return (
    <div className="celular">
      <div className="barra-status">
        <span className="hora">{horaLocal(agora)}</span>
        <span className="entalhe" />
        <span className="icones-status">
          {demo && <span className="selo-demo">DEMO</span>}
          <span>●●●</span>
          <span className="bateria" />
        </span>
      </div>
      <div className="conteudo">{children}</div>
      {mostrarAbas && (
        <nav className="abas">
          {ABAS.map((item) => (
            <button
              key={item.id}
              className={item.id === aba ? 'aba ativa' : 'aba'}
              onClick={() => aoTrocarAba(item.id)}
            >
              <span className="aba-icone">{item.icone}</span>
              <span className="aba-rotulo">{item.rotulo}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
