// M2 — RN08: fluxo pela API: abrir → 423 → esperar 10 s → ignorar → abrir 200.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../../src/app.js';
import { BarramentoDeEventos } from '../../src/comum/eventos.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { RepositorioDeApps } from '../../src/m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from '../../src/m1-uso/RepositorioDeSessoesDeUso.js';
import { criarRotasDeUso } from '../../src/m1-uso/rotas.js';
import { ServicoDeUsoDeApps } from '../../src/m1-uso/ServicoDeUsoDeApps.js';
import { BloqueadorComposto } from '../../src/m2-bloqueio/BloqueadorComposto.js';
import { BloqueioComLiberacao } from '../../src/m2-bloqueio/BloqueioComLiberacao.js';
import { BloqueioPorAgenda } from '../../src/m2-bloqueio/BloqueioPorAgenda.js';
import { PausaConsciente } from '../../src/m2-bloqueio/PoliticaDeDesbloqueio.js';
import { RepositorioDePerfis } from '../../src/m2-bloqueio/RepositorioDePerfis.js';
import { RepositorioDeTentativas } from '../../src/m2-bloqueio/RepositorioDeTentativas.js';
import { criarRotasDeTentativas } from '../../src/m2-bloqueio/rotas.js';
import { ServicoDePausaConsciente } from '../../src/m2-bloqueio/ServicoDePausaConsciente.js';
import { seedM2 } from '../../src/seed.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

// Liga M1 e M2 como o main.ts faz, com o seed dos perfis e o relógio numa segunda às 09:00 (Estudo).
function montarApp() {
  const banco = criarBancoDeTeste();
  seedM2(banco);
  const relogio = new RelogioFalso('2026-11-16T12:00:00Z');
  const tentativas = new RepositorioDeTentativas(banco);
  const pausa = new ServicoDePausaConsciente(
    tentativas,
    relogio,
    new BarramentoDeEventos(),
    new PausaConsciente(),
  );
  const composto = new BloqueadorComposto(
    [new BloqueioPorAgenda(new RepositorioDePerfis(banco))],
    ['telefone'],
  );
  const bloqueador = new BloqueioComLiberacao(composto, tentativas);
  const uso = new ServicoDeUsoDeApps(
    new RepositorioDeApps(banco),
    new RepositorioDeSessoesDeUso(banco),
    relogio,
    bloqueador,
    pausa,
  );
  return { relogio, app: criarApp([criarRotasDeUso(uso), criarRotasDeTentativas(pausa)]) };
}

describe('RN08 — /api/tentativas', () => {
  it('abrir → 423 → ignorar (10 s) → abrir 200', async () => {
    const { app, relogio } = montarApp();

    const bloqueado = await request(app).post('/api/apps/instagram/abrir');
    expect(bloqueado.status).toBe(423);
    const { tentativaId } = bloqueado.body;

    const situacao = await request(app).get(`/api/tentativas/${tentativaId}`);
    expect(situacao.body).toMatchObject({
      appId: 'instagram',
      motivo: 'AGENDA',
      segundosRestantes: 10,
    });

    relogio.avancarSegundos(9);
    const cedo = await request(app).post(`/api/tentativas/${tentativaId}/ignorar`);
    expect(cedo.status).toBe(422);
    expect(cedo.body.erro).toBe('PAUSA_INCOMPLETA');

    relogio.avancarSegundos(1);
    const ignorada = await request(app).post(`/api/tentativas/${tentativaId}/ignorar`);
    expect(ignorada.status).toBe(200);
    expect(ignorada.body).toEqual({ liberadoAte: '2026-11-16T12:05:10.000Z' });

    expect((await request(app).post('/api/apps/instagram/abrir')).status).toBe(200);
    expect((await request(app).post(`/api/tentativas/${tentativaId}/ignorar`)).status).toBe(409);
  });

  it('depois dos 5 minutos o app volta a ser bloqueado', async () => {
    const { app, relogio } = montarApp();
    const { body } = await request(app).post('/api/apps/instagram/abrir');
    relogio.avancarSegundos(10);
    await request(app).post(`/api/tentativas/${body.tentativaId}/ignorar`);
    relogio.avancarMinutos(5);
    expect((await request(app).post('/api/apps/instagram/abrir')).status).toBe(423);
  });
});
