// M1 — RN02, RN07: rotas /apps e /usos.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../../src/app.js';
import { criarRotasDeUso } from '../../src/m1-uso/rotas.js';
import { montarUso } from './apoio.js';

function montarApp() {
  const uso = montarUso('2026-11-15T15:00:00Z');
  return { ...uso, app: criarApp([criarRotasDeUso(uso.servico)]) };
}

describe('RN07 — POST /api/apps/:appId/abrir', () => {
  it('app bloqueado → 423 com motivo e tentativaId', async () => {
    const { app, bloqueador } = montarApp();
    bloqueador.bloqueados = ['instagram'];
    const resposta = await request(app).post('/api/apps/instagram/abrir');
    expect(resposta.status).toBe(423);
    expect(resposta.body).toEqual({
      erro: 'APP_BLOQUEADO',
      mensagem: 'Instagram está bloqueado agora.',
      motivo: 'AGENDA',
      tentativaId: 7,
    });
  });

  it('app livre → 200 com sessaoUsoId', async () => {
    const { app } = montarApp();
    const resposta = await request(app).post('/api/apps/instagram/abrir');
    expect(resposta.status).toBe(200);
    expect(resposta.body.sessaoUsoId).toBeTypeOf('number');
  });

  it('app inexistente → 404', async () => {
    const { app } = montarApp();
    expect((await request(app).post('/api/apps/orkut/abrir')).status).toBe(404);
  });
});

describe('RN02 — GET /api/apps e POST /api/usos/:id/fechar', () => {
  it('lista os 10 apps com a situação de cada um', async () => {
    const { app, bloqueador } = montarApp();
    bloqueador.bloqueados = ['tiktok'];
    const resposta = await request(app).get('/api/apps');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toHaveLength(10);
    expect(resposta.body.find((a: { id: string }) => a.id === 'tiktok')).toMatchObject({
      bloqueado: true,
      motivo: 'AGENDA',
      aberto: false,
    });
  });

  it('fechar → 204; fechar de novo → 409; id inválido → 400', async () => {
    const { app } = montarApp();
    const { body } = await request(app).post('/api/apps/notion/abrir');
    expect((await request(app).post(`/api/usos/${body.sessaoUsoId}/fechar`)).status).toBe(204);
    expect((await request(app).post(`/api/usos/${body.sessaoUsoId}/fechar`)).status).toBe(409);
    expect((await request(app).post('/api/usos/abc/fechar')).status).toBe(400);
  });
});
