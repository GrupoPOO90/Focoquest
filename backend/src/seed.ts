// Dados iniciais: uma função por módulo, chamadas em ordem.
import { Banco } from './comum/banco.js';
import { diaLocal, inicioDoDia, somarDias } from './comum/datas.js';
import { MODELOS_DIARIOS, recompensaPara } from './m5-missoes/CatalogoDeMissoes.js';
import {
  seedHistorico,
  seedM1Historico,
  seedM3Historico,
  SEMENTE,
  SorteioComSemente,
} from './seedHistorico.js';

// Roda todos os seeds numa transação só. "agora" vem do relógio de quem chamou.
// P18: depois dos dados iniciais, 14 dias de histórico de demonstração (seedHistorico.ts).
export function rodarSeed(banco: Banco, agora: Date): void {
  const rodar = banco.transaction(() => {
    seedM1(banco, agora);
    seedM2(banco);
    seedM3(banco);
    seedM4(banco);
    seedM5(banco, agora);
    const sorteio = new SorteioComSemente(SEMENTE);
    seedM1Historico(banco, diaLocal(agora), sorteio);
    seedM3Historico(banco, diaLocal(agora), sorteio);
    seedHistorico(banco, agora);
  });
  rodar();
}

// M1 (Lucas): usuário de demonstração e catálogo de apps (D13, D16).
export function seedM1(banco: Banco, agora: Date): void {
  // D16: sem login, o sistema usa este usuário. A senha de demonstração será "demo1234";
  // enquanto o login for opcional, senha_hash guarda só o texto "sem-login".
  banco
    .prepare(
      `INSERT OR IGNORE INTO usuarios (id, email, apelido, senha_hash, meta_foco_min, criado_em)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(1, 'demo@focoquest.dev', 'foquinha', 'sem-login', 50, agora.toISOString());

  // D13: apps fictícios, com iniciais no lugar de logotipos.
  const apps = [
    ['instagram', 'Instagram', 'IG', 'DISTRACAO', 'com.instagram.android'],
    ['tiktok', 'TikTok', 'TT', 'DISTRACAO', 'com.zhiliaoapp.musically'],
    ['youtube', 'YouTube', 'YT', 'DISTRACAO', 'com.google.android.youtube'],
    ['x', 'X', 'X', 'DISTRACAO', 'com.twitter.android'],
    ['jogo', 'Jogo', 'JG', 'DISTRACAO', null],
    ['notion', 'Notion', 'NO', 'PRODUTIVIDADE', 'notion.id'],
    ['kindle', 'Kindle', 'KI', 'PRODUTIVIDADE', 'com.amazon.kindle'],
    ['anki', 'Anki', 'AN', 'PRODUTIVIDADE', 'com.ichi2.anki'],
    ['telefone', 'Telefone', 'TE', 'ESSENCIAL', 'com.google.android.dialer'],
    ['mensagens', 'Mensagens', 'ME', 'ESSENCIAL', 'com.google.android.apps.messaging'],
  ];
  const inserirApp = banco.prepare(
    'INSERT OR IGNORE INTO aplicativos (id, nome, icone, categoria, pacote_android) VALUES (?, ?, ?, ?, ?)',
  );
  for (const app of apps) {
    inserirApp.run(app[0], app[1], app[2], app[3], app[4]);
  }
}

// M2 (Rafael): perfis Trabalho, Estudo e Sono com os apps de distração.
export function seedM2(banco: Banco): void {
  const distracoes = ['instagram', 'tiktok', 'youtube', 'x', 'jogo'];
  // [id, nome, início, fim, dias da semana (0 = domingo), ativo]
  const perfis = [
    [1, 'Trabalho', '14:00', '18:00', '1,2,3,4,5', 1],
    [2, 'Estudo', '08:00', '12:00', '1,2,3,4,5', 1],
    [3, 'Sono', '23:00', '07:00', '0,1,2,3,4,5,6', 0],
  ];
  const inserirPerfil = banco.prepare(
    `INSERT OR IGNORE INTO perfis_bloqueio (id, usuario_id, nome, inicio, fim, dias_semana, ativo)
     VALUES (?, 1, ?, ?, ?, ?, ?)`,
  );
  const inserirApp = banco.prepare(
    'INSERT OR IGNORE INTO perfil_bloqueio_apps (perfil_id, app_id) VALUES (?, ?)',
  );
  for (const perfil of perfis) {
    inserirPerfil.run(perfil[0], perfil[1], perfil[2], perfil[3], perfil[4], perfil[5]);
    for (const appId of distracoes) {
      inserirApp.run(perfil[0], appId);
    }
  }
}

// M3 (Vitória): metas diárias de Instagram, YouTube e TikTok.
// Os dias cumpridos da streak vêm do histórico (seedHistorico.ts).
export function seedM3(banco: Banco): void {
  const metas = [
    ['instagram', 30],
    ['youtube', 30],
    ['tiktok', 20],
  ];
  const inserir = banco.prepare(
    'INSERT OR IGNORE INTO limites_diarios (usuario_id, app_id, minutos) VALUES (1, ?, ?)',
  );
  for (const meta of metas) {
    inserir.run(meta[0], meta[1]);
  }
}

// M4 (RPG) — D21: catálogo da loja (6 cosméticos, 2 por espaço, e a poção) e o personagem
// de demo no nível 4 (RN15: 820 XP), com 90 HP e 60 moedas, como nos esboços da especificação.
export function seedM4(banco: Banco): void {
  const itens = [
    ['chapeu-de-mago', 'Chapéu de mago', 'COSMETICO', 'CABECA', 30],
    ['coroa-dourada', 'Coroa dourada', 'COSMETICO', 'CABECA', 150],
    ['espada-de-madeira', 'Espada de madeira', 'COSMETICO', 'ARMA', 40],
    ['espada-de-cristal', 'Espada de cristal', 'COSMETICO', 'ARMA', 120],
    ['capa-de-viajante', 'Capa de viajante', 'COSMETICO', 'CAPA', 50],
    ['capa-estrelada', 'Capa estrelada', 'COSMETICO', 'CAPA', 100],
    ['pocao-de-vida', 'Poção de vida', 'POCAO', null, 35],
  ];
  const inserir = banco.prepare(
    'INSERT OR IGNORE INTO itens (id, nome, tipo, espaco, preco) VALUES (?, ?, ?, ?, ?)',
  );
  for (const item of itens) {
    inserir.run(item[0], item[1], item[2], item[3], item[4]);
  }
  banco
    .prepare(
      'INSERT OR IGNORE INTO personagens (usuario_id, xp_total, hp, moedas) VALUES (1, 820, 90, 60)',
    )
    .run();
}

// M5 (RPG): as 3 missões diárias de hoje. A de foco pede o mínimo (25 min), para que um
// Pomodoro 25 na apresentação conclua uma missão. As semanais vêm do histórico.
export function seedM5(banco: Banco, agora: Date): void {
  const hoje = diaLocal(agora);
  const inicio = inicioDoDia(hoje).toISOString();
  const fim = inicioDoDia(somarDias(hoje, 1)).toISOString();
  const inserir = banco.prepare(
    `INSERT INTO missoes (usuario_id, periodo, tipo, alvo, progresso, recompensa_xp,
       recompensa_moedas, inicio, fim, estado)
     VALUES (1, 'DIARIA', ?, ?, 0, ?, ?, ?, ?, 'ATIVA')`,
  );
  for (const modelo of MODELOS_DIARIOS) {
    const alvo = modelo.minimo;
    const recompensa = recompensaPara(modelo, alvo);
    inserir.run(modelo.tipo, alvo, recompensa.xp, recompensa.moedas, inicio, fim);
  }
}
