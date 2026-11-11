// Script do "npm run db:reset": apaga o banco, recria com as migrations e roda o seed.
import fs from 'node:fs';
import { abrirBanco, CAMINHO_PADRAO } from './comum/banco.js';
import { RelogioSistema } from './comum/relogio.js';
import { rodarSeed } from './seed.js';

const caminho = process.env.DB_PATH ?? CAMINHO_PADRAO;

fs.rmSync(caminho, { force: true });
const banco = abrirBanco(caminho);
rodarSeed(banco, new RelogioSistema().agora());
banco.close();

console.log(`Banco recriado em ${caminho}`);
