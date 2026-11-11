// Dados iniciais: uma função por módulo, chamadas em ordem.
import { Banco } from './comum/banco.js';

// Roda todos os seeds numa transação só. "agora" vem do relógio de quem chamou.
export function rodarSeed(banco: Banco, agora: Date): void {
  const rodar = banco.transaction(() => {
    seedM1(banco, agora);
    seedM2(banco);
    seedM3(banco);
    seedM4(banco);
    seedM5(banco);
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
    ['instagram', 'Instagram', 'IG', 'DISTRACAO'],
    ['tiktok', 'TikTok', 'TT', 'DISTRACAO'],
    ['youtube', 'YouTube', 'YT', 'DISTRACAO'],
    ['x', 'X', 'X', 'DISTRACAO'],
    ['jogo', 'Jogo', 'JG', 'DISTRACAO'],
    ['notion', 'Notion', 'NO', 'PRODUTIVIDADE'],
    ['kindle', 'Kindle', 'KI', 'PRODUTIVIDADE'],
    ['anki', 'Anki', 'AN', 'PRODUTIVIDADE'],
    ['telefone', 'Telefone', 'TE', 'ESSENCIAL'],
    ['mensagens', 'Mensagens', 'ME', 'ESSENCIAL'],
  ];
  const inserirApp = banco.prepare(
    'INSERT OR IGNORE INTO aplicativos (id, nome, icone, categoria) VALUES (?, ?, ?, ?)',
  );
  for (const app of apps) {
    inserirApp.run(app[0], app[1], app[2], app[3]);
  }
}

// M2 (Rafael): será preenchida no P18 (dados de demonstração).
export function seedM2(banco: Banco): void {
  void banco;
}

// M3 (Vitória): será preenchida no P18 (dados de demonstração).
export function seedM3(banco: Banco): void {
  void banco;
}

// M4 (RPG): o catálogo da loja será criado no P14; o personagem, no P13.
export function seedM4(banco: Banco): void {
  void banco;
}

// M5 (RPG): será preenchida no P15 e no P18.
export function seedM5(banco: Banco): void {
  void banco;
}
