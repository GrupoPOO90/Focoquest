// M3 — RN09: metas com uso real (M1), meia-noite, avisos e aceite pela API.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { seedM3 } from '../../src/seed.js';
import { montarSistema } from '../apoio/sistema.js';

const SEG_15_00 = '2026-11-16T18:00:00Z'; // fora dos perfis (nenhum perfil no banco de teste)

describe('RN09 — aceite: 30 min de YouTube', () => {
  it('depois de 30 minutos de YouTube no mesmo dia, abrir o YouTube → 423 META', async () => {
    const { banco, app, relogio } = montarSistema(SEG_15_00);
    seedM3(banco);

    const aberto = await request(app).post('/api/apps/youtube/abrir');
    expect(aberto.status).toBe(200);
    relogio.avancarMinutos(30);
    await request(app).post(`/api/usos/${aberto.body.sessaoUsoId}/fechar`);

    const resposta = await request(app).post('/api/apps/youtube/abrir');
    expect(resposta.status).toBe(423);
    expect(resposta.body.motivo).toBe('META');
  });

  it('com o app ainda aberto, a sessão em andamento já conta para a meta', async () => {
    const { banco, app, relogio } = montarSistema(SEG_15_00);
    seedM3(banco);
    await request(app).post('/api/apps/tiktok/abrir');
    relogio.avancarMinutos(20);
    const apps = await request(app).get('/api/apps');
    expect(apps.body.find((a: { id: string }) => a.id === 'tiktok')).toMatchObject({
      bloqueado: true,
      motivo: 'META',
    });
  });
});

describe('RN09 — a meta volta a zero à meia-noite', () => {
  it('estourou às 23:30; às 00:00 o app abre de novo', () => {
    const { servicoDeUso, servicoDeMetas, relogio } = montarSistema('2026-11-17T02:00:00Z'); // seg 23:00
    servicoDeMetas.definir(1, 'youtube', 30);
    const { sessaoUsoId } = servicoDeUso.abrir(1, 'youtube');
    relogio.avancarMinutos(30); // 23:30
    servicoDeUso.fechar(1, sessaoUsoId);
    expect(() => servicoDeUso.abrir(1, 'youtube')).toThrow(
      expect.objectContaining({ codigo: 'APP_BLOQUEADO' }),
    );

    relogio.avancarMinutos(30); // terça 00:00
    expect(() => servicoDeUso.abrir(1, 'youtube')).not.toThrow();
    expect(servicoDeMetas.listar(1)[0]).toMatchObject({ minutosUsados: 0, status: 'OK' });
  });
});

describe('RN09 — avisos de 80%', () => {
  it('o aviso sai uma vez por dia por app', () => {
    const { servicoDeUso, servicoDeMetas, relogio } = montarSistema(SEG_15_00);
    servicoDeMetas.definir(1, 'instagram', 30);
    servicoDeMetas.definir(1, 'youtube', 30);
    servicoDeUso.abrir(1, 'instagram');
    relogio.avancarMinutos(23);
    expect(servicoDeMetas.avisosPendentes(1)).toEqual([]);

    relogio.avancarMinutos(1); // 24 min = 80%
    expect(servicoDeMetas.avisosPendentes(1).map((a) => a.appId)).toEqual(['instagram']);
    expect(servicoDeMetas.avisosPendentes(1)).toEqual([]);
    relogio.avancarMinutos(10); // estourou, mas já foi avisado hoje
    expect(servicoDeMetas.avisosPendentes(1)).toEqual([]);
  });

  it('no dia seguinte o mesmo app pode ser avisado de novo', () => {
    const { servicoDeUso, servicoDeMetas, relogio } = montarSistema(SEG_15_00);
    servicoDeMetas.definir(1, 'instagram', 30);
    const primeira = servicoDeUso.abrir(1, 'instagram');
    relogio.avancarMinutos(24);
    servicoDeUso.fechar(1, primeira.sessaoUsoId);
    expect(servicoDeMetas.avisosPendentes(1)).toHaveLength(1);

    relogio.avancarMinutos(24 * 60); // terça, mesmo horário
    servicoDeUso.abrir(1, 'instagram');
    relogio.avancarMinutos(24);
    expect(servicoDeMetas.avisosPendentes(1).map((a) => a.appId)).toEqual(['instagram']);
  });
});

describe('RN09 — rotas /limites', () => {
  it('prioriza contagem sobre agenda e liberação temporária sem registrar outra tentativa', async () => {
    const { app, relogio } = montarSistema(SEG_15_00);
    await request(app).post('/api/limites-aberturas').send({ apps: ['instagram'], quantidade: 1 });
    const primeira = await request(app).post('/api/apps/instagram/abrir');
    expect(primeira.status).toBe(200);
    await request(app).post(`/api/usos/${primeira.body.sessaoUsoId}/fechar`);
    await request(app).post('/api/perfis-bloqueio').send({
      nome: 'Estudo', apps: ['instagram'], diasDaSemana: [1], inicio: '14:00', fim: '16:00',
    });
    const bloqueado = await request(app).post('/api/apps/instagram/abrir');
    expect(bloqueado.status).toBe(423);
    expect(bloqueado.body).toMatchObject({ motivo: 'CONTAGEM' });
    expect(bloqueado.body.tentativaId).toBeUndefined();

    // Uma liberação de agenda existente não contorna o limite de novas aberturas.
    await request(app).delete('/api/limites-aberturas/instagram');
    const agenda = await request(app).post('/api/apps/instagram/abrir');
    expect(agenda.body.motivo).toBe('AGENDA');
    relogio.avancarSegundos(10);
    expect((await request(app).post(`/api/tentativas/${agenda.body.tentativaId}/ignorar`)).status).toBe(200);
    await request(app).post('/api/limites-aberturas').send({ apps: ['instagram'], quantidade: 1 });
    expect((await request(app).post('/api/apps/instagram/abrir')).body.motivo).toBe('CONTAGEM');
  });

  it('limita novas aberturas de apps e reinicia a contagem no dia seguinte', async () => {
    const { app, relogio } = montarSistema(SEG_15_00);
    const criado = await request(app).post('/api/limites-aberturas').send({ apps: ['telefone', 'youtube'], quantidade: 1 });
    expect(criado.status).toBe(201);
    const primeira = await request(app).post('/api/apps/telefone/abrir');
    expect(primeira.status).toBe(200);
    expect((await request(app).post('/api/apps/telefone/abrir')).status).toBe(200);
    await request(app).post(`/api/usos/${primeira.body.sessaoUsoId}/fechar`);
    const bloqueado = await request(app).post('/api/apps/telefone/abrir');
    expect(bloqueado.status).toBe(423);
    expect(bloqueado.body.motivo).toBe('CONTAGEM');
    const lista = await request(app).get('/api/limites-aberturas');
    expect(lista.body.find((item: { appId: string }) => item.appId === 'telefone')).toMatchObject({ abertas: 1, quantidade: 1 });
    relogio.avancarMinutos(24 * 60);
    expect((await request(app).post('/api/apps/telefone/abrir')).status).toBe(200);
  });

  it('conta acessos a sites e palavras-chave com limite e reinicia no dia seguinte', async () => {
    const { app, relogio } = montarSistema(SEG_15_00);
    const resposta = await request(app).post('/api/limites-aberturas').send({
      apps: [], quantidade: 1, regrasWeb: { sites: ['example.org'], palavras: ['vídeo curto'] },
    });
    expect(resposta.status).toBe(201);
    const visitar = (endereco: string) => request(app).post('/api/limites-aberturas-web/visitar').send({ endereco });
    expect((await visitar('https://sub.example.org')).body.bloqueado).toBe(false);
    expect((await visitar('https://sub.example.org')).body).toMatchObject({ bloqueado: true, valor: 'example.org' });
    expect((await visitar('https://other.org/?q=v%C3%ADdeo+curto')).body.bloqueado).toBe(false);
    expect((await visitar('https://other.org/?q=v%C3%ADdeo+curto')).body).toMatchObject({ bloqueado: true, valor: 'vídeo curto' });
    expect((await visitar('https://example.org.outro.net')).body.bloqueado).toBe(false);
    relogio.avancarMinutos(24 * 60);
    expect((await visitar('https://example.org')).body.bloqueado).toBe(false);
  });
  it('cria limites para vários apps numa única operação e não sobrescreve limites existentes', async () => {
    const { app } = montarSistema(SEG_15_00);
    const criado = await request(app).post('/api/limites').send({ apps: ['telefone', 'youtube'], minutos: 15 });
    expect(criado.status).toBe(201);
    expect(criado.body).toHaveLength(2);
    const conflito = await request(app).post('/api/limites').send({ apps: ['telefone', 'instagram'], minutos: 30 });
    expect(conflito.status).toBe(400);
    const limites = await request(app).get('/api/limites');
    expect(limites.body).toHaveLength(2);
    expect(limites.body.find((item: { appId: string }) => item.appId === 'telefone').minutos).toBe(15);
  });

  it('reverte todos os limites quando um app não existe', async () => {
    const { app } = montarSistema(SEG_15_00);
    const resposta = await request(app).post('/api/limites').send({ apps: ['telefone', 'inexistente'], minutos: 15 });
    expect(resposta.status).toBe(404);
    expect((await request(app).get('/api/limites')).body).toHaveLength(0);
  });
  it('aplica um limite diário a um app essencial mesmo quando ele é isento da agenda', async () => {
    const { app, relogio } = montarSistema(SEG_15_00);
    const agenda = await request(app).post('/api/perfis-bloqueio').send({
      nome: 'Tarde',
      apps: ['telefone'],
      diasDaSemana: [1],
      inicio: '14:00',
      fim: '17:00',
    });
    expect(agenda.status).toBe(201);
    expect(agenda.body.bloqueandoAgora).toBe(true);

    const limite = await request(app).put('/api/limites/telefone').send({ minutos: 10 });
    expect(limite.status).toBe(200);
    expect((await request(app).get('/api/limites/telefone')).body.status).toBe('OK');
    const aberto = await request(app).post('/api/apps/telefone/abrir');
    expect(aberto.status).toBe(200);
    expect(aberto.body.minutosRestantes).toBe(10);

    relogio.avancarMinutos(10);
    expect((await request(app).get('/api/limites/telefone')).body.status).toBe('ESTOURADO');
    const apps = await request(app).get('/api/apps');
    expect(apps.body).toContainEqual(expect.objectContaining({
      id: 'telefone', bloqueado: true, motivo: 'META',
    }));
    const tentativa = await request(app).post('/api/apps/telefone/abrir');
    expect(tentativa.status).toBe(423);
    expect(tentativa.body.motivo).toBe('META');
  });

  it('PUT define, GET lista, DELETE remove (204) e de novo → 404', async () => {
    const { app } = montarSistema(SEG_15_00);
    const definido = await request(app).put('/api/limites/youtube').send({ minutos: 45 });
    expect(definido.status).toBe(200);
    expect(definido.body).toMatchObject({
      appId: 'youtube',
      minutos: 45,
      status: 'OK',
      minutosRestantes: 45,
    });
    expect((await request(app).get('/api/limites')).body).toHaveLength(1);
    expect((await request(app).delete('/api/limites/youtube')).status).toBe(204);
    expect((await request(app).delete('/api/limites/youtube')).status).toBe(404);
  });

  it('minutos inválidos → 400; app inexistente → 404', async () => {
    const { app } = montarSistema(SEG_15_00);
    expect((await request(app).put('/api/limites/youtube').send({ minutos: 0 })).status).toBe(400);
    expect((await request(app).put('/api/limites/youtube').send({})).status).toBe(400);
    expect((await request(app).put('/api/limites/orkut').send({ minutos: 10 })).status).toBe(404);
  });

  it('GET /limites/avisos devolve o aviso só na primeira vez', async () => {
    const { app, relogio } = montarSistema(SEG_15_00);
    await request(app).put('/api/limites/instagram').send({ minutos: 30 });
    await request(app).post('/api/apps/instagram/abrir');
    relogio.avancarMinutos(25);
    expect((await request(app).get('/api/limites/avisos')).body).toHaveLength(1);
    expect((await request(app).get('/api/limites/avisos')).body).toHaveLength(0);
  });
});
