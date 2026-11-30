import type { CSSProperties } from 'react';

const glifos = {
  home: 0xf015,
  clock: 0xf017,
  shield: 0xf132,
  barChart: 0xf080,
  gamepad: 0xf11b,
  fire: 0xf06d,
  lock: 0xf023,
  warning: 0xf071,
  bell: 0xf0f3,
  trophy: 0xf091,
  money: 0xf0d6,
  bullseye: 0xf140,
  hourglass: 0xf254,
  leaf: 0xf06c,
  fileText: 0xf15c,
  check: 0xf00c,
  globe: 0xf0ac,
  hashtag: 0xf292,
  instagram: 0xf16d,
  youtube: 0xf16a,
  music: 0xf001,
  book: 0xf02d,
  graduationCap: 0xf19d,
  phone: 0xf095,
  comment: 0xf075,
  cloud: 0xf0c2,
  thLarge: 0xf009,
  chevronRight: 0xf054,
  chevronDown: 0xf078,
  refresh: 0xf021,
} as const;

export type NomeDoIcone = keyof typeof glifos;

export function IconeFontAwesome({
  nome,
  tamanho,
  className,
  style,
}: {
  nome: NomeDoIcone;
  tamanho?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={['icone-fontawesome', className].filter(Boolean).join(' ')}
      style={{ fontSize: tamanho, ...style }}
    >
      {String.fromCodePoint(glifos[nome])}
    </span>
  );
}
