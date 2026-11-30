import React from 'react';
import { Text, type TextStyle } from 'react-native';

const glyphs = {
  angleLeft: 0xf104,
  arrowLeft: 0xf060,
  arrowRight: 0xf061,
  barChart: 0xf080,
  bolt: 0xf0e7,
  calendar: 0xf073,
  check: 0xf00c,
  chevronRight: 0xf054,
  clock: 0xf017,
  compass: 0xf14e,
  gift: 0xf06b,
  fire: 0xf06d,
  globe: 0xf0ac,
  hashtag: 0xf292,
  heart: 0xf004,
  home: 0xf015,
  hourglass: 0xf254,
  info: 0xf129,
  list: 0xf03a,
  lock: 0xf023,
  mapMarker: 0xf041,
  pause: 0xf04c,
  play: 0xf04b,
  plus: 0xf067,
  refresh: 0xf021,
  rocket: 0xf135,
  search: 0xf002,
  shield: 0xf132,
  star: 0xf005,
  stop: 0xf04d,
  thLarge: 0xf009,
  times: 0xf00d,
  trash: 0xf1f8,
  trophy: 0xf091,
  user: 0xf007,
  wifi: 0xf1eb,
} as const;

export type FontAwesomeName = keyof typeof glyphs;

export function FontAwesomeIcon({
  name,
  size = 16,
  color = '#BB86FC',
  style,
}: {
  name: FontAwesomeName;
  size?: number;
  color?: string;
  style?: TextStyle;
}) {
  return (
    <Text
      accessible={false}
      style={[{ fontFamily: 'FocoQuestFontAwesome', fontSize: size, color }, style]}
    >
      {String.fromCodePoint(glyphs[name])}
    </Text>
  );
}
