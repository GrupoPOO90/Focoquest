import React, { useMemo } from 'react';
import { View } from 'react-native';
import { ALTURA, CORES, CORPO, COSMETICOS, ESTAGIOS, LARGURA, type Camada } from './sprites';

export function PersonagemPixel({ estagio, equipados, tamanho }: { estagio: string; equipados: string[]; tamanho: number }) {
  const matriz = useMemo(() => {
    const base = ESTAGIOS[estagio] ?? ESTAGIOS.Aprendiz;
    const porEspaco: Record<string, Camada> = {};
    for (const id of equipados) {
      const cosmetico = COSMETICOS[id];
      if (cosmetico) porEspaco[cosmetico.espaco] = cosmetico.camada;
    }
    const camadas = [
      porEspaco.CAPA ?? [],
      CORPO,
      base.corpo,
      base.extra,
      porEspaco.CABECA ?? base.cabeca,
      porEspaco.ARMA ?? base.arma,
    ];
    const pixels = Array.from({ length: ALTURA }, () => Array.from({ length: LARGURA }, () => '.'));
    for (const camada of camadas) {
      for (const [linha, coluna, faixa] of camada) {
        for (let indice = 0; indice < faixa.length; indice += 1) {
          if (faixa[indice] !== '.' && linha >= 0 && linha < ALTURA && coluna + indice >= 0 && coluna + indice < LARGURA) {
            pixels[linha][coluna + indice] = faixa[indice];
          }
        }
      }
    }
    return pixels;
  }, [equipados, estagio]);

  const ladoPixel = tamanho / ALTURA;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Personagem ${estagio}`}
      style={{ width: ladoPixel * LARGURA, height: tamanho, alignSelf: 'center' }}
    >
      {matriz.map((linha, indiceLinha) => (
        <View key={`linha-${indiceLinha}`} style={{ height: ladoPixel, flexDirection: 'row' }}>
          {linha.map((cor, indiceColuna) => (
            <View
              key={`pixel-${indiceLinha}-${indiceColuna}`}
              style={{ width: ladoPixel, height: ladoPixel, backgroundColor: CORES[cor] ?? 'transparent' }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
