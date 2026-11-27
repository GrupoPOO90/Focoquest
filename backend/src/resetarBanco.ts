// Script do "npm run db:reset": apaga o banco, recria com as migrations e roda o seed.
// O histórico é gerado a partir de DEMO_INICIO (padrão 08:50 de hoje), o mesmo instante em que o
// relógio de demo começa: assim o banco e a demo sempre combinam.
import fs from 'node:fs';
import { abrirBanco, CAMINHO_PADRAO } from './comum/banco.js';
import { avisoDeFimDeSemana, lerInicioDaDemo, textoDoInicio } from './comum/inicioDaDemo.js';
import { RelogioSistema } from './comum/relogio.js';
import { rodarSeed } from './seed.js';

const caminho = process.env.DB_PATH ?? CAMINHO_PADRAO;

fs.rmSync(caminho, { force: true });
const banco = abrirBanco(caminho);
const inicio = lerInicioDaDemo(process.env.DEMO_INICIO, new RelogioSistema().agora());
rodarSeed(banco, inicio);
banco.close();

console.log(
  `Banco recriado em ${caminho}, com o histórico até ${textoDoInicio(inicio)} (DEMO_INICIO)`,
);
const aviso = avisoDeFimDeSemana(inicio);
if (aviso !== null) {
  console.warn(aviso);
}
