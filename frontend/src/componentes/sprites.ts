// Sprites originais em pixel art (16 × 20), desenhados em camadas. Gerados a partir de uma
// grade de caracteres: cada letra é uma cor da paleta e '.' não pinta nada.
export type Camada = [linha: number, coluna: number, pixels: string][];

export const LARGURA = 16;
export const ALTURA = 20;

export const CORES: Record<string, string> = {
  "k": "#14101C",
  "p": "#BB86FC",
  "d": "#7E57C2",
  "l": "#D7B8FF",
  "s": "#F2C9A0",
  "b": "#8D6E63",
  "g": "#B0BEC5",
  "G": "#78909C",
  "o": "#03DAC6",
  "y": "#FFD54F",
  "c": "#80DEEA",
  "m": "#5D4037",
  "n": "#283593",
  "r": "#CF6679",
  "w": "#E8E6F0"
};

export const CORPO: Camada = [[0, 0, "................"], [1, 0, "................"], [2, 0, "................"], [3, 0, ".....kkkkkk....."], [4, 0, "....kddddddk...."], [5, 0, "....kdssssdk...."], [6, 0, "....kskssksk...."], [7, 0, "....kssssssk...."], [8, 0, ".....kssssk....."], [9, 0, "....kppppppk...."], [10, 0, "...kppppppppk..."], [11, 0, "..kspplpplppsk.."], [12, 0, "...kpppllpppk..."], [13, 0, "...kpppllpppk..."], [14, 0, "...kpppllpppk..."], [15, 0, "..kppppllppppk.."], [16, 0, "..kddddddddddk.."], [17, 0, "...kdk....kdk..."], [18, 0, "...kkk....kkk..."], [19, 0, "................"]];

// Cada estágio tem detalhes no corpo, um extra (escudo) e o que usa na cabeça e na mão.
export const ESTAGIOS: Record<string, { corpo: Camada; extra: Camada; cabeca: Camada; arma: Camada }> = {
  Aprendiz: {
    corpo: [],
    extra: [],
    cabeca: [],
    arma: [[1, 13, "klk"], [2, 13, "klk"], [3, 13, "kbk"], [4, 13, "kbk"], [5, 13, "kbk"], [6, 13, "kbk"], [7, 13, "kbk"], [8, 13, "kbk"], [9, 13, "kbk"], [10, 13, "kbk"], [11, 13, "kbk"], [12, 13, "kbk"], [13, 13, "kbk"], [14, 13, "kbk"], [15, 13, "kbk"], [16, 13, "kbk"], [17, 13, "kbk"], [18, 14, "k"]],
  },
  Guerreiro: {
    corpo: [[9, 4, "kGGkkGGk"], [13, 3, "kyyyyyyyyk"]],
    extra: [[10, 0, "kkkk"], [11, 0, "kGGk"], [12, 0, "kGyk"], [13, 0, "kGGk"], [14, 0, "kGGk"], [15, 0, ".kk."]],
    cabeca: [[2, 2, "...kkkkkk..."], [3, 2, "..kGggggGk.."], [4, 2, "..kggggggk.."], [5, 2, "..kgk..kgk.."]],
    arma: [[1, 14, "k"], [2, 13, "kgk"], [3, 13, "kgk"], [4, 13, "kgk"], [5, 13, "kgk"], [6, 13, "kgk"], [7, 13, "kgk"], [8, 13, "kgk"], [9, 13, "kgk"], [10, 12, "kyyy"], [11, 13, "kmk"], [12, 13, "kmk"], [13, 14, "k"]],
  },
  Mestre: {
    corpo: [[16, 3, "yyyyyyyyyy"], [11, 6, "y..y"]],
    extra: [],
    cabeca: [[0, 2, "....kkkk...."], [1, 2, "...kddddk..."], [2, 2, "..kddddddk.."], [3, 2, ".kddddddddk."], [4, 2, ".kd......dk."], [5, 2, ".kd......dk."], [6, 2, ".kd......dk."], [7, 2, ".kdk....kdk."]],
    arma: [[0, 12, "kkkk"], [1, 12, "kook"], [2, 12, "kowk"], [3, 12, "kkkk"], [4, 13, "kbk"], [5, 13, "kbk"], [6, 13, "kbk"], [7, 13, "kbk"], [8, 13, "kbk"], [9, 13, "kbk"], [10, 13, "kbk"], [11, 13, "kbk"], [12, 13, "kbk"], [13, 13, "kbk"], [14, 13, "kbk"], [15, 13, "kbk"], [16, 13, "kbk"], [17, 13, "kbk"], [18, 14, "k"]],
  },
};

export type Espaco = 'CABECA' | 'ARMA' | 'CAPA';

// Cosméticos da loja (D21): o equipado substitui o padrão do estágio no mesmo espaço.
export const COSMETICOS: Record<string, { espaco: Espaco; camada: Camada }> = {
  'chapeu-de-mago': { espaco: 'CABECA', camada: [[0, 1, "......kk......"], [1, 1, ".....kddk....."], [2, 1, "....kddydk...."], [3, 1, "...kddddddk..."], [4, 1, "..kkkkkkkkkk.."]] },
  'coroa-dourada': { espaco: 'CABECA', camada: [[1, 2, "...k.kk.k..."], [2, 2, "...kykyyky.."], [3, 2, "...kyyryyk.."]] },
  'espada-de-madeira': { espaco: 'ARMA', camada: [[1, 14, "k"], [2, 13, "kbk"], [3, 13, "kbk"], [4, 13, "kbk"], [5, 13, "kbk"], [6, 13, "kbk"], [7, 13, "kbk"], [8, 13, "kbk"], [9, 13, "kbk"], [10, 12, "kyyy"], [11, 13, "kmk"], [12, 13, "kmk"], [13, 14, "k"]] },
  'espada-de-cristal': { espaco: 'ARMA', camada: [[1, 14, "k"], [2, 13, "kck"], [3, 13, "kck"], [4, 13, "kck"], [5, 13, "kck"], [6, 13, "kck"], [7, 13, "kck"], [8, 13, "kck"], [9, 13, "kck"], [10, 12, "kyyy"], [11, 13, "kmk"], [12, 13, "kmk"], [13, 14, "k"]] },
  'capa-de-viajante': { espaco: 'CAPA', camada: [[8, 3, "kmmmmmmmmk"], [9, 1, "kmmmmmmmmmmmmk"], [10, 1, "kmmmmmmmmmmmmk"], [11, 1, "kmmmmmmmmmmmmk"], [12, 1, "kmmmmmmmmmmmmk"], [13, 1, "kmmmmmmmmmmmmk"], [14, 1, "kmmmmmmmmmmmmk"], [15, 1, "kmmmmmmmmmmmmk"], [16, 1, "kmmmmmmmmmmmmk"], [17, 1, "kmmmmmmmmmmmmk"], [18, 1, "kmmmmmmmmmmmmk"], [19, 1, "kkkkkkkkkkkkkk"]] },
  'capa-estrelada': { espaco: 'CAPA', camada: [[8, 3, "knnnnnnnnk"], [9, 1, "knnnnnnnnnnnnk"], [10, 1, "knnnnnnnnnnnnk"], [11, 1, "knnnnnnnnnnnnk"], [12, 1, "knnnnnnnnnnnnk"], [13, 1, "knnnnnnnnnnnnk"], [14, 1, "knnnnnnnnnnnnk"], [15, 1, "knnnnnnnnnnnnk"], [16, 1, "knnnnnnnnnnnnk"], [17, 1, "knnnnnnnnnnnnk"], [18, 1, "knnnnnnnnnnnnk"], [19, 1, "kkkkkkkkkkkkkk"], [11, 2, "y"], [14, 13, "y"], [18, 3, "y"], [17, 12, "y"], [10, 13, "y"]] },
};
