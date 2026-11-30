// Controles pequenos usados em várias telas.
import type { ReactNode } from 'react';

export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
}: {
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
  rotulo: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      className={ligado ? 'interruptor ligado' : 'interruptor'}
      onClick={() => aoMudar(!ligado)}
    >
      <span className="interruptor-bolinha" />
    </button>
  );
}

export function Segmentos<T extends string>({
  opcoes,
  valor,
  aoMudar,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
}) {
  return (
    <div className="segmentos">
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          className={opcao.valor === valor ? 'segmento ativo' : 'segmento'}
          aria-pressed={opcao.valor === valor}
          onClick={() => aoMudar(opcao.valor)}
        >
          {opcao.rotulo}
        </button>
      ))}
    </div>
  );
}

export function Chip({
  ativo,
  aoClicar,
  children,
}: {
  ativo?: boolean;
  aoClicar: () => void;
  children: ReactNode;
}) {
  return (
    <button className={ativo ? 'chip ativo' : 'chip'} aria-pressed={ativo} onClick={aoClicar}>
      {children}
    </button>
  );
}

export function TituloDeSecao({ children, acao, nivel = 2 }: { children: ReactNode; acao?: ReactNode; nivel?: 2 | 3 }) {
  const Titulo = nivel === 3 ? 'h3' : 'h2';
  return (
    <div className="titulo-secao">
      <Titulo>{children}</Titulo>
      {acao}
    </div>
  );
}
