// Comum — rotas da demo: só existem com DEMO=true (o main.ts só as monta nesse caso).
import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../../src/app.js';
import { RelogioAcelerado } from '../../src/comum/relogio.js';
import { criarRotasDemo } from '../../src/comum/rotasDemo.js';

// Mesma escolha que o main.ts faz com a variável DEMO.
function appComDemo(demo: boolean, relogio: RelogioAcelerado, aoAvancar: () => void = () => {}) {
  const rotas: Router[] = [];
  if (demo) {
    rotas.push(criarRotasDemo(relogio, aoAvancar));
  }
  return criarApp(rotas);
}

describe('Demo — relógio', () => {
  it('sem DEMO=true as rotas de demo respondem 404', async () => {
    const app = appComDemo(false, new RelogioAcelerado());
    expect((await request(app).get('/api/demo/relogio')).status).toBe(404);
    expect((await request(app).post('/api/demo/relogio/avancar').send({ minutos: 5 })).status).toBe(
      404,
    );
  });

  it('com DEMO=true, GET /api/demo/relogio devolve a hora e o fator', async () => {
    const resposta = await request(appComDemo(true, new RelogioAcelerado())).get(
      '/api/demo/relogio',
    );
    expect(resposta.status).toBe(200);
    expect(resposta.body.fator).toBe(1);
    expect(resposta.body.hora).toMatch(/^\d{2}:\d{2}$/);
  });

  it('avançar adianta o relógio e chama aoAvancar', async () => {
    const relogio = new RelogioAcelerado();
    let chamadas = 0;
    const app = appComDemo(true, relogio, () => chamadas++);
    const antes = relogio.agora().getTime();

    const resposta = await request(app).post('/api/demo/relogio/avancar').send({ minutos: 60 });

    expect(resposta.status).toBe(200);
    expect(new Date(resposta.body.agora).getTime() - antes).toBeGreaterThanOrEqual(60 * 60 * 1000);
    expect(chamadas).toBe(1);
  });

  it('avançar com minutos inválidos → 400 ENTRADA_INVALIDA', async () => {
    const app = appComDemo(true, new RelogioAcelerado());
    const resposta = await request(app).post('/api/demo/relogio/avancar').send({ minutos: -5 });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('ENTRADA_INVALIDA');
  });
});
