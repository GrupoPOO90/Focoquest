// Moldura do celular: barra de status em cima, conteúdo no meio e abas embaixo.
import type { ReactNode } from 'react';
import { IconeFontAwesome, type NomeDoIcone } from './IconeFontAwesome';
import { horaLocal } from '../relogio';

export type Aba = 'principal' | 'foco' | 'estatisticas' | 'rpg' | 'simulacao';

const ABAS: { id: Aba; rotulo: string; icone: NomeDoIcone }[] = [
  { id: 'principal', rotulo: 'Principal', icone: 'shield' },
  { id: 'foco', rotulo: 'Foco', icone: 'clock' },
  { id: 'estatisticas', rotulo: 'Estatísticas', icone: 'barChart' },
  { id: 'rpg', rotulo: 'RPG', icone: 'gamepad' },
  { id: 'simulacao', rotulo: 'Simulação', icone: 'thLarge' },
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
      <div className="conteudo" key={aba}>{children}</div>
      {mostrarAbas && (
        <nav className="abas">
          {ABAS.map((item) => (
            <button
              key={item.id}
              className={item.id === aba ? 'aba ativa' : 'aba'}
              onClick={() => aoTrocarAba(item.id)}
            >
              <IconeFontAwesome nome={item.icone} className="aba-icone" />
              <span className="aba-rotulo">{item.rotulo}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
