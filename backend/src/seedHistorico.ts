// Seed — P18: 14 dias de histórico de demonstração para o usuário 1, contados para trás a partir
// do dia em que o seed roda. Usa uma semente fixa, então o histórico sai sempre igual.
// Cada módulo tem a sua função; o que cruza módulos fica em seedHistorico, chamada por último.
import { Banco } from './comum/banco.js';
import { diaDaSemana, diaLocal, inicioDoDia, segundaDaSemana, somarDias } from './comum/datas.js';
import { MODELOS_SEMANAIS, recompensaPara } from './m5-missoes/CatalogoDeMissoes.js';

const MS_POR_MINUTO = 60 * 1000;
export const SEMENTE = 2026;
export const DIAS_DE_HISTORICO = 14;

// D17, RN10: dias (quantos dias atrás) em que o Instagram estourou a meta de 30 min.
// O de 4 dias atrás quebra a sequência, então a streak atual fica em 3.
const DIAS_COM_META_ESTOURADA = [4, 11];
// RN04: o Instagram é aberto entre 21h e 22h em todos os dias, menos nestes dois.
const DIAS_SEM_INSTAGRAM_A_NOITE = [6, 13];
// RN02: sessões do X das 23:40 às 00:20, que passam da meia-noite.
const DIAS_COM_USO_APOS_A_MEIA_NOITE = [3, 8, 12];
// RN08, RN12: pausas ignoradas durante o foco (interrompem a sessão). Todas há mais de 7 dias.
const DIAS_COM_PAUSA_IGNORADA_NO_FOCO = [9, 12];
// RN08: a 3ª pausa ignorada é no perfil Estudo, no primeiro dia útil desta lista.
const DIAS_POSSIVEIS_PARA_PAUSA_NA_AGENDA = [8, 10, 11, 13];
// RN03: semana anterior com 17 blocos de 25 min e semana atual com 20 (20 / 17 = +18%).
const BLOCOS_NA_SEMANA_ANTERIOR = 17;
const BLOCOS_NA_SEMANA_ATUAL = 20;

// Gerador de números "aleatórios" com semente fixa (Park–Miller): a sequência é sempre a mesma.
export class SorteioComSemente {
  private estado: number;

  constructor(semente: number) {
    this.estado = semente;
  }

  // Número entre 0 (incluído) e 1 (excluído).
  proximo(): number {
    this.estado = (this.estado * 16807) % 2147483647;
    return (this.estado - 1) / 2147483646;
  }

  // Inteiro entre minimo e maximo, os dois incluídos.
  inteiro(minimo: number, maximo: number): number {
    return minimo + Math.floor(this.proximo() * (maximo - minimo + 1));
  }
}

// ---------- M1 — uso de apps ----------
export function seedM1Historico(banco: Banco, hoje: string, sorteio: SorteioComSemente): void {
  for (let diasAtras = DIAS_DE_HISTORICO; diasAtras >= 1; diasAtras--) {
    const dia = somarDias(hoje, -diasAtras);
    if (ehDiaUtil(dia)) {
      usarDeManha(banco, dia, diasAtras, sorteio);
    }
    usarYoutubeATarde(banco, dia, diasAtras, sorteio);
    if (!DIAS_SEM_INSTAGRAM_A_NOITE.includes(diasAtras)) {
      usarInstagramANoite(banco, dia, diasAtras, sorteio);
    }
    if (DIAS_COM_USO_APOS_A_MEIA_NOITE.includes(diasAtras)) {
      inserirUso(banco, 'x', horario(dia, 23, 40), 40);
    }
  }
}

// Anki e depois Notion. A hora muda a cada dia (7h, 8h, 9h) para não virar sugestão de alarme.
function usarDeManha(banco: Banco, dia: string, diasAtras: number, sorteio: SorteioComSemente) {
  const minutosDeAnki = sorteio.inteiro(10, 15);
  const anki = horario(dia, 7 + (diasAtras % 3), sorteio.inteiro(0, 10));
  inserirUso(banco, 'anki', anki, minutosDeAnki);
  inserirUso(banco, 'notion', depois(anki, minutosDeAnki + 5), sorteio.inteiro(20, 40));
}

// Fora dos perfis Estudo (8h–12h) e Trabalho (14h–18h) dos dias úteis; sempre abaixo da meta de 30.
function usarYoutubeATarde(
  banco: Banco,
  dia: string,
  diasAtras: number,
  sorteio: SorteioComSemente,
) {
  const horas = ehDiaUtil(dia) ? [12, 13, 19] : [15, 16, 17];
  const inicio = horario(dia, horas[diasAtras % 3], sorteio.inteiro(0, 30));
  inserirUso(banco, 'youtube', inicio, sorteio.inteiro(10, 25));
}

// RN04: sempre na faixa das 21h. Nos dias de meta estourada, 45 min (meta: 30).
function usarInstagramANoite(
  banco: Banco,
  dia: string,
  diasAtras: number,
  sorteio: SorteioComSemente,
) {
  if (DIAS_COM_META_ESTOURADA.includes(diasAtras)) {
    inserirUso(banco, 'instagram', horario(dia, 21, 5), 45);
    return;
  }
  inserirUso(banco, 'instagram', horario(dia, 21, sorteio.inteiro(0, 35)), sorteio.inteiro(10, 20));
}

function inserirUso(banco: Banco, appId: string, inicio: Date, minutos: number): void {
  banco
    .prepare('INSERT INTO sessoes_uso (usuario_id, app_id, inicio, fim) VALUES (1, ?, ?, ?)')
    .run(appId, inicio.toISOString(), depois(inicio, minutos).toISOString());
}

// ---------- M3 — blocos de foco ----------
// RN11: 2 a 4 blocos de 25 min por dia útil e 0 a 2 no fim de semana, a partir das 9h (10h no fim
// de semana). Os totais de cada semana são fixos (RN03); o sorteio só decide em que dia cai cada bloco.
export function seedM3Historico(banco: Banco, hoje: string, sorteio: SorteioComSemente): void {
  const blocosPorDia: Map<number, number> = new Map();
  distribuirBlocos(hoje, [1, 2, 3, 4, 5, 6], BLOCOS_NA_SEMANA_ATUAL, sorteio, blocosPorDia);
  distribuirBlocos(
    hoje,
    [7, 8, 9, 10, 11, 12, 13],
    BLOCOS_NA_SEMANA_ANTERIOR,
    sorteio,
    blocosPorDia,
  );
  const primeiroDia = somarDias(hoje, -DIAS_DE_HISTORICO);
  blocosPorDia.set(
    DIAS_DE_HISTORICO,
    sorteio.inteiro(minimoDeBlocos(primeiroDia), maximoDeBlocos(primeiroDia)),
  );

  for (let diasAtras = DIAS_DE_HISTORICO; diasAtras >= 1; diasAtras--) {
    const dia = somarDias(hoje, -diasAtras);
    const primeiraHora = ehDiaUtil(dia) ? 9 : 10;
    const blocos = blocosPorDia.get(diasAtras) ?? 0;
    for (let i = 0; i < blocos; i++) {
      inserirBlocoConcluido(banco, depois(horario(dia, primeiraHora, 0), i * 30));
    }
  }
}

// Começa cada dia no mínimo e sorteia o dia de cada bloco que falta, sem passar do máximo.
function distribuirBlocos(
  hoje: string,
  diasAtras: number[],
  total: number,
  sorteio: SorteioComSemente,
  blocosPorDia: Map<number, number>,
): void {
  let soma = 0;
  for (const d of diasAtras) {
    const minimo = minimoDeBlocos(somarDias(hoje, -d));
    blocosPorDia.set(d, minimo);
    soma += minimo;
  }
  while (soma < total) {
    const d = diasAtras[sorteio.inteiro(0, diasAtras.length - 1)];
    const atual = blocosPorDia.get(d) ?? 0;
    if (atual < maximoDeBlocos(somarDias(hoje, -d))) {
      blocosPorDia.set(d, atual + 1);
      soma++;
    }
  }
}

function minimoDeBlocos(dia: string): number {
  return ehDiaUtil(dia) ? 2 : 0;
}

function maximoDeBlocos(dia: string): number {
  return ehDiaUtil(dia) ? 4 : 2;
}

// Um Pomodoro 25 completo: 25 min de foco e 5 de pausa.
function inserirBlocoConcluido(banco: Banco, inicio: Date): void {
  banco
    .prepare(
      `INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio, pausa_inicio, encerrada_em, minutos_foco)
       VALUES (1, 'POMODORO_25', 'CONCLUIDA', ?, ?, ?, 25)`,
    )
    .run(inicio.toISOString(), depois(inicio, 25).toISOString(), depois(inicio, 30).toISOString());
}

// ---------- Vários módulos ----------
// Pausas ignoradas (M1, M2, M3), dias cumpridos (M1, M3), conquistas e missões da semana (M3, M5).
export function seedHistorico(banco: Banco, agora: Date): void {
  const hoje = diaLocal(agora);
  seedPausasIgnoradas(banco, hoje);
  seedDiasCumpridos(banco, hoje);
  seedConquistas(banco);
  seedMissoesDaSemana(banco, hoje, agora);
}

// RN08, RN12: 3 pausas ignoradas, nenhuma nos últimos 7 dias. Duas foram durante o foco das 19h,
// que por isso ficou interrompido; a outra no perfil Estudo, às 11:30, depois dos blocos da manhã. Depois de ignorar, 5 min de Instagram.
function seedPausasIgnoradas(banco: Banco, hoje: string): void {
  for (const diasAtras of DIAS_COM_PAUSA_IGNORADA_NO_FOCO) {
    const dia = somarDias(hoje, -diasAtras);
    const tentativa = horario(dia, 19, 10);
    inserirSessaoInterrompida(banco, horario(dia, 19, 0), depois(tentativa, 0.25));
    inserirPausaIgnorada(banco, 'FOCO', tentativa);
  }
  const diaNaAgenda = primeiroDiaUtil(hoje, DIAS_POSSIVEIS_PARA_PAUSA_NA_AGENDA);
  inserirPausaIgnorada(banco, 'AGENDA', horario(diaNaAgenda, 11, 30));
}

// A tentativa é ignorada 15 s depois (RN08 pede 10 s) e libera o app por 5 min.
function inserirPausaIgnorada(banco: Banco, motivo: string, ocorridaEm: Date): void {
  const ignoradaEm = depois(ocorridaEm, 0.25);
  banco
    .prepare(
      `INSERT INTO tentativas_bloqueadas
         (usuario_id, app_id, motivo, ocorrida_em, ignorada_em, liberado_ate)
       VALUES (1, 'instagram', ?, ?, ?, ?)`,
    )
    .run(
      motivo,
      ocorridaEm.toISOString(),
      ignoradaEm.toISOString(),
      depois(ignoradaEm, 5).toISOString(),
    );
  inserirUso(banco, 'instagram', ignoradaEm, 5);
}

// RN11: sessão interrompida no meio do bloco, então não conta minutos de foco.
function inserirSessaoInterrompida(banco: Banco, inicio: Date, encerradaEm: Date): void {
  banco
    .prepare(
      `INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio, encerrada_em, minutos_foco)
       VALUES (1, 'POMODORO_25', 'INTERROMPIDA', ?, ?, 0)`,
    )
    .run(inicio.toISOString(), encerradaEm.toISOString());
}

// D17: todos os dias do histórico foram cumpridos, menos os de meta estourada.
function seedDiasCumpridos(banco: Banco, hoje: string): void {
  const inserir = banco.prepare(
    'INSERT OR IGNORE INTO dias_cumpridos (usuario_id, dia) VALUES (1, ?)',
  );
  for (let diasAtras = 1; diasAtras <= DIAS_DE_HISTORICO; diasAtras++) {
    if (!DIAS_COM_META_ESTOURADA.includes(diasAtras)) {
      inserir.run(somarDias(hoje, -diasAtras));
    }
  }
}

// RN20: PRIMEIRO_FOCO no primeiro bloco e DEZ_HORAS_DE_FOCO no bloco que passou de 600 min.
function seedConquistas(banco: Banco): void {
  const blocos = banco
    .prepare(
      `SELECT pausa_inicio, minutos_foco FROM sessoes_foco
       WHERE usuario_id = 1 AND minutos_foco > 0 ORDER BY pausa_inicio`,
    )
    .all() as { pausa_inicio: string; minutos_foco: number }[];
  const inserir = banco.prepare(
    'INSERT OR IGNORE INTO conquistas_usuario (usuario_id, codigo, obtida_em) VALUES (1, ?, ?)',
  );
  let total = 0;
  for (const bloco of blocos) {
    if (total === 0) {
      inserir.run('PRIMEIRO_FOCO', bloco.pausa_inicio);
    }
    const antes = total;
    total += bloco.minutos_foco;
    if (antes < 600 && total >= 600) {
      inserir.run('DEZ_HORAS_DE_FOCO', bloco.pausa_inicio);
    }
  }
}

// RN18: as 2 missões semanais em andamento (de segunda a segunda), com o progresso do histórico.
// Os alvos ficam acima do máximo possível com o histórico, para nenhuma já estar concluída.
function seedMissoesDaSemana(banco: Banco, hoje: string, agora: Date): void {
  const segunda = segundaDaSemana(hoje);
  const inicio = inicioDoDia(segunda).toISOString();
  const fim = inicioDoDia(somarDias(segunda, 7)).toISOString();
  const foco = banco
    .prepare(
      `SELECT COALESCE(SUM(minutos_foco), 0) AS minutos FROM sessoes_foco
       WHERE usuario_id = 1 AND minutos_foco > 0 AND pausa_inicio >= ? AND pausa_inicio < ?`,
    )
    .get(inicio, agora.toISOString()) as { minutos: number };
  const dias = banco
    .prepare('SELECT COUNT(*) AS total FROM dias_cumpridos WHERE usuario_id = 1 AND dia >= ?')
    .get(segunda) as { total: number };

  inserirMissaoSemanal(banco, 0, 600, foco.minutos, inicio, fim); // MINUTOS_FOCO
  inserirMissaoSemanal(banco, 1, 6, dias.total, inicio, fim); // DIAS_SEM_ESTOURAR
}

function inserirMissaoSemanal(
  banco: Banco,
  indiceDoModelo: number,
  alvo: number,
  progresso: number,
  inicio: string,
  fim: string,
): void {
  const modelo = MODELOS_SEMANAIS[indiceDoModelo];
  const recompensa = recompensaPara(modelo, alvo);
  banco
    .prepare(
      `INSERT INTO missoes (usuario_id, periodo, tipo, alvo, progresso, recompensa_xp,
         recompensa_moedas, inicio, fim, estado)
       VALUES (1, 'SEMANAL', ?, ?, ?, ?, ?, ?, ?, 'ATIVA')`,
    )
    .run(modelo.tipo, alvo, progresso, recompensa.xp, recompensa.moedas, inicio, fim);
}

// ---------- Ajudantes de data ----------
function ehDiaUtil(dia: string): boolean {
  const semana = diaDaSemana(inicioDoDia(dia));
  return semana >= 1 && semana <= 5;
}

function primeiroDiaUtil(hoje: string, diasAtras: number[]): string {
  for (const d of diasAtras) {
    if (ehDiaUtil(somarDias(hoje, -d))) {
      return somarDias(hoje, -d);
    }
  }
  return somarDias(hoje, -diasAtras[0]);
}

// Instante local do dia, ex.: horario('2026-11-18', 21, 5) → 21:05 em São Paulo.
function horario(dia: string, hora: number, minuto: number): Date {
  return depois(inicioDoDia(dia), hora * 60 + minuto);
}

function depois(instante: Date, minutos: number): Date {
  return new Date(instante.getTime() + minutos * MS_POR_MINUTO);
}
