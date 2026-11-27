// M1 — RN04, D23: sugestões, criação e disparo de alarmes pela API.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { montarSistema } from '../apoio/sistema.js';

const QUA_09_00 = '2026-11-18T12:00:00Z'; // quarta 18/11, 09:00 local

describe('RN04 — GET /api/alarmes/sugestoes', () => {
  it('Instagram aberto às 21h em 5 dias → sugestão às 20:55, que some depois de virar alarme', async () => {
    const sistema = montarSistema('2026-11-13T00:10:00Z'); // quinta 12/11, 21:10 local
    for (let i = 0; i < 5; i++) {
      const { sessaoUsoId } = sistema.servicoDeUso.abrir(1, 'instagram');
      sistema.relogio.avancarMinutos(5);
      sistema.servicoDeUso.fechar(1, sessaoUsoId);
      sistema.relogio.avancarMinutos(24 * 60 - 5);
    }
    // Agora é terça 17/11, 21:10: os dias 12 a 16 entram na janela.
    const sugestoes = await request(sistema.app).get('/api/alarmes/sugestoes');
    expect(sugestoes.body).toEqual([
      { appId: 'instagram', faixa: '21:00', dias: 5, horarioSugerido: '20:55' },
    ]);

    const criado = await request(sistema.app)
      .post('/api/alarmes')
      .send({ appId: 'instagram', horario: '20:55' });
    expect(criado.status).toBe(201);
    expect((await request(sistema.app).get('/api/alarmes/sugestoes')).body).toEqual([]);
  });
});

describe('RN04 — POST, PATCH e DELETE /api/alarmes', () => {
  it('segundo alarme do mesmo app → 409 ALARME_EXISTENTE', async () => {
    const { app } = montarSistema(QUA_09_00);
    await request(app).post('/api/alarmes').send({ appId: 'instagram', horario: '20:55' });
    const repetido = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'instagram', horario: '10:00' });
    expect(repetido.status).toBe(409);
    expect(repetido.body.erro).toBe('ALARME_EXISTENTE');
  });

  it('app essencial, app inexistente e horário inválido são recusados', async () => {
    const { app } = montarSistema(QUA_09_00);
    const essencial = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'telefone', horario: '10:00' });
    expect(essencial.status).toBe(400);
    const inexistente = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'orkut', horario: '10:00' });
    expect(inexistente.status).toBe(404);
    const horario = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'instagram', horario: '25:00' });
    expect(horario.body.erro).toBe('HORARIO_INVALIDO');
  });

  it('PATCH muda o horário e desliga; DELETE remove', async () => {
    const { app } = montarSistema(QUA_09_00);
    const { body } = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'instagram', horario: '20:55' });
    const editado = await request(app)
      .patch(`/api/alarmes/${body.id}`)
      .send({ horario: '21:30', ativo: false });
    expect(editado.body).toMatchObject({ horario: '21:30', ativo: false });
    expect((await request(app).delete(`/api/alarmes/${body.id}`)).status).toBe(204);
    expect((await request(app).delete(`/api/alarmes/${body.id}`)).status).toBe(404);
  });
});

describe('D23 — GET /api/alarmes/pendentes', () => {
  it('toca uma única vez por dia e de novo no dia seguinte', async () => {
    const { app, relogio } = montarSistema(QUA_09_00);
    await request(app).post('/api/alarmes').send({ appId: 'instagram', horario: '09:10' });
    expect((await request(app).get('/api/alarmes/pendentes')).body).toEqual([]);

    relogio.avancarMinutos(10);
    const tocou = await request(app).get('/api/alarmes/pendentes');
    expect(tocou.body).toHaveLength(1);
    expect(tocou.body[0]).toMatchObject({ appId: 'instagram', horario: '09:10' });
    relogio.avancarMinutos(60);
    expect((await request(app).get('/api/alarmes/pendentes')).body).toEqual([]);

    relogio.avancarMinutos(24 * 60);
    expect((await request(app).get('/api/alarmes/pendentes')).body).toHaveLength(1);
  });

  it('alarme desativado não toca', async () => {
    const { app, relogio } = montarSistema(QUA_09_00);
    const { body } = await request(app)
      .post('/api/alarmes')
      .send({ appId: 'instagram', horario: '09:10' });
    await request(app).patch(`/api/alarmes/${body.id}`).send({ ativo: false });
    relogio.avancarMinutos(10);
    expect((await request(app).get('/api/alarmes/pendentes')).body).toEqual([]);
  });
});
