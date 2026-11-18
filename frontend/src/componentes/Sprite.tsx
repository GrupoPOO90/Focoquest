// Personagem em pixel art: capa (atrás), corpo, detalhes do estágio, cabeça e arma.
// Um cosmético equipado substitui o padrão do estágio no mesmo espaço (o elmo vira coroa, etc.).
import { ALTURA, CORES, CORPO, COSMETICOS, ESTAGIOS, LARGURA, type Camada } from './sprites';

interface Props {
  estagio: string;
  equipados: string[]; // ids dos itens equipados
  tamanho: number; // altura em px
}

export function Sprite({ estagio, equipados, tamanho }: Props) {
  const base = ESTAGIOS[estagio] ?? ESTAGIOS.Aprendiz;
  const porEspaco: Record<string, Camada> = {};
  for (const id of equipados) {
    const cosmetico = COSMETICOS[id];
    if (cosmetico) porEspaco[cosmetico.espaco] = cosmetico.camada;
  }
  const camadas: Camada[] = [
    porEspaco.CAPA ?? [],
    CORPO,
    base.corpo,
    base.extra,
    porEspaco.CABECA ?? base.cabeca,
    porEspaco.ARMA ?? base.arma,
  ];
  return (
    <PixelArt
      camadas={camadas}
      x={0}
      y={0}
      largura={LARGURA}
      altura={ALTURA}
      tamanho={tamanho}
      titulo={`Personagem ${estagio}`}
    />
  );
}

// Ícone de um item da loja: o cosmético recortado sozinho, ou a poção.
export function IconeDoItem({ itemId, tamanho }: { itemId: string; tamanho: number }) {
  const camada = COSMETICOS[itemId]?.camada ?? POCAO;
  const caixa = caixaDe(camada);
  return (
    <PixelArt
      camadas={[camada]}
      x={caixa.x}
      y={caixa.y}
      largura={caixa.largura}
      altura={caixa.altura}
      tamanho={tamanho}
      titulo={itemId}
    />
  );
}

const POCAO: Camada = [
  [0, 3, 'kkk'],
  [1, 3, 'kbk'],
  [2, 2, 'kkkkk'],
  [3, 2, 'kwrrk'],
  [4, 1, 'kwrrrrk'],
  [5, 1, 'krrrrrk'],
  [6, 1, 'krrrrrk'],
  [7, 2, 'kkkkk'],
];

function PixelArt(props: {
  camadas: Camada[];
  x: number;
  y: number;
  largura: number;
  altura: number;
  tamanho: number;
  titulo: string;
}) {
  const { camadas, x, y, largura, altura, tamanho, titulo } = props;
  return (
    <svg
      viewBox={`${x} ${y} ${largura} ${altura}`}
      height={tamanho}
      width={(tamanho * largura) / altura}
      shapeRendering="crispEdges"
      role="img"
      aria-label={titulo}
    >
      {camadas.map((camada, i) => (
        <g key={i}>{retangulos(camada)}</g>
      ))}
    </svg>
  );
}

// Junta pixels vizinhos da mesma cor numa linha só, para desenhar menos retângulos.
function retangulos(camada: Camada) {
  const lista = [];
  for (const [linha, coluna, pixels] of camada) {
    let inicio = 0;
    while (inicio < pixels.length) {
      const cor = pixels[inicio];
      let fim = inicio;
      while (fim + 1 < pixels.length && pixels[fim + 1] === cor) fim++;
      if (cor !== '.') {
        lista.push(
          <rect
            key={`${linha}-${coluna + inicio}`}
            x={coluna + inicio}
            y={linha}
            width={fim - inicio + 1}
            height={1}
            fill={CORES[cor]}
          />,
        );
      }
      inicio = fim + 1;
    }
  }
  return lista;
}

// Menor retângulo que contém os pixels pintados (com 1 de folga).
function caixaDe(camada: Camada) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [linha, coluna, pixels] of camada) {
    for (let i = 0; i < pixels.length; i++) {
      if (pixels[i] === '.') continue;
      minX = Math.min(minX, coluna + i);
      maxX = Math.max(maxX, coluna + i);
      minY = Math.min(minY, linha);
      maxY = Math.max(maxY, linha);
    }
  }
  const lado = Math.max(maxX - minX, maxY - minY) + 3;
  const cx = (minX + maxX + 1) / 2;
  const cy = (minY + maxY + 1) / 2;
  return { x: cx - lado / 2, y: cy - lado / 2, largura: lado, altura: lado };
}
