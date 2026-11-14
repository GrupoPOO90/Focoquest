// M3 — RN11, RN12: serviço de foco com banco, barramento e BloqueioPorFoco.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ErroDeDominio } from '../../src/comum/erros.js';
import { FocoConcluido } from '../../src/comum/eventos.js';
import { montarSistema } from '../apoio/sistema.js';

const SEG_15_00 = '2026-11-16T18:00:00Z'; // nenhum perfil de agenda no banco de teste
const erro = (codigo: string) => expect.objectContaining({ codigo });

function montar() {
  const sistema = montarSistema(SEG_15_00);
  const concluidos: FocoConcluido[] = [];
  sistema.barramento.assinar('FocoConcluido', (evento) => {
    if (evento instanceof FocoConcluido) {
      concluidos.push(evento);
    }
  });
  return { ...sistema, concluidos };
}

describe('RN11 — ServicoDeFoco', () => {
  it('aos 24 min recusa; aos 25 vai para PAUSA e publica FocoConcluido com 25', () => {
    const { servicoDeFoco, relogio, concluidos } = montar();
    const { id } = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(24);
    expect(() => servicoDeFoco.concluirBloco(1, id)).toThrow(erro('FOCO_EM_ANDAMENTO'));
    expect(concluidos).toHaveLength(0);

    relogio.avancarMinutos(1);
    expect(servicoDeFoco.concluirBloco(1, id).estado).toBe('PAUSA');
    expect(concluidos).toHaveLength(1);
    expect(concluidos[0]).toMatchObject({ usuarioId: 1, sessaoId: id, minutos: 25 });
  });

  it('segunda sessão com uma ativa → SESSAO_ATIVA; depois de concluir, pode iniciar outra', () => {
    const { servicoDeFoco, relogio } = montar();
    const { id } = servicoDeFoco.iniciar(1, 'POMODORO_25');
    expect(() => servicoDeFoco.iniciar(1, 'POMODORO_50')).toThrow(erro('SESSAO_ATIVA'));
    relogio.avancarMinutos(25);
    servicoDeFoco.concluirBloco(1, id);
    expect(() => servicoDeFoco.iniciar(1, 'POMODORO_25')).toThrow(erro('SESSAO_ATIVA')); // ainda na PAUSA
    servicoDeFoco.encerrarPausa(1, id);
    expect(servicoDeFoco.atual(1)).toBeNull();
    expect(() => servicoDeFoco.iniciar(1, 'POMODORO_50')).not.toThrow();
  });
});

describe('RN12 — PausaIgnorada interrompe o foco', () => {
  it('pausa ignorada no minuto 10 do FOCO → sessão INTERROMPIDA', () => {
    const { servicoDeFoco, servicoDeUso, servicoDePausaConsciente, relogio } = montar();
    const { id } = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(10);
    let tentativaId = 0;
    try {
      servicoDeUso.abrir(1, 'instagram');
    } catch (erroDeAbrir) {
      if (erroDeAbrir instanceof ErroDeDominio) {
        tentativaId = Number(erroDeAbrir.dados.tentativaId);
      }
    }
    relogio.avancarSegundos(10);
    servicoDePausaConsciente.ignorar(1, tentativaId);
    expect(servicoDeFoco.atual(1)).toBeNull();
    expect(() => servicoDeFoco.concluirBloco(1, id)).toThrow(erro('TRANSICAO_INVALIDA'));
  });

  it('pausa ignorada durante a PAUSA não muda a sessão', () => {
    const { servicoDeFoco, servicoDePausaConsciente, relogio } = montar();
    const { id } = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(25);
    servicoDeFoco.concluirBloco(1, id);
    // Na PAUSA o Instagram não está bloqueado; registramos uma tentativa direto para gerar o evento.
    const tentativaId = servicoDePausaConsciente.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(10);
    servicoDePausaConsciente.ignorar(1, tentativaId);
    expect(servicoDeFoco.atual(1)?.estado).toBe('PAUSA');
  });
});

describe('RN11 — BloqueioPorFoco (pelo sistema montado)', () => {
  it('durante o FOCO bloqueia DISTRACAO com motivo FOCO até o fim do bloco', () => {
    const { servicoDeFoco, servicoDeUso, relogio } = montar();
    servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(5);
    expect(() => servicoDeUso.abrir(1, 'instagram')).toThrow(
      expect.objectContaining({
        codigo: 'APP_BLOQUEADO',
        dados: expect.objectContaining({ motivo: 'FOCO' }),
      }),
    );
    const instagram = servicoDeUso.listar(1).find((app) => app.id === 'instagram');
    expect(instagram).toMatchObject({ bloqueado: true, motivo: 'FOCO' });
  });

  it('não bloqueia apps de PRODUTIVIDADE nem ESSENCIAL durante o FOCO', () => {
    const { servicoDeFoco, servicoDeUso } = montar();
    servicoDeFoco.iniciar(1, 'POMODORO_25');
    expect(() => servicoDeUso.abrir(1, 'notion')).not.toThrow();
    expect(() => servicoDeUso.abrir(1, 'telefone')).not.toThrow();
  });

  it('não bloqueia fora do FOCO: na PAUSA, sem sessão, nem depois do fim previsto', () => {
    const { servicoDeFoco, servicoDeUso, relogio } = montar();
    expect(() => servicoDeUso.abrir(1, 'instagram')).not.toThrow(); // sem sessão
    const { id } = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(25); // fim previsto, ainda sem concluir
    expect(() => servicoDeUso.abrir(1, 'youtube')).not.toThrow();
    servicoDeFoco.concluirBloco(1, id); // PAUSA
    expect(() => servicoDeUso.abrir(1, 'tiktok')).not.toThrow();
  });
});

describe('RN11 — rotas /foco', () => {
  it('POST 201 com inicio e fimPrevisto; GET atual 200; concluir aos 25; encerrar pausa; GET atual 204', async () => {
    const { app, relogio } = montar();
    const criada = await request(app).post('/api/foco').send({ modo: 'POMODORO_25' });
    expect(criada.status).toBe(201);
    expect(criada.body).toMatchObject({
      estado: 'FOCO',
      modo: 'POMODORO_25',
      inicio: '2026-11-16T18:00:00.000Z',
      fimPrevisto: '2026-11-16T18:25:00.000Z',
    });
    const id = criada.body.id;
    expect((await request(app).get('/api/foco/atual')).body.id).toBe(id);

    relogio.avancarMinutos(24);
    const cedo = await request(app).post(`/api/foco/${id}/concluir-bloco`);
    expect(cedo.status).toBe(422);
    expect(cedo.body.erro).toBe('FOCO_EM_ANDAMENTO');

    relogio.avancarMinutos(1);
    const pausa = await request(app).post(`/api/foco/${id}/concluir-bloco`);
    expect(pausa.body).toMatchObject({ estado: 'PAUSA', fimPrevisto: '2026-11-16T18:30:00.000Z' });

    expect((await request(app).post(`/api/foco/${id}/encerrar-pausa`)).body.estado).toBe(
      'CONCLUIDA',
    );
    expect((await request(app).get('/api/foco/atual')).status).toBe(204);
  });

  it('segunda sessão → 409 SESSAO_ATIVA; modo inválido → 400; interromper na PAUSA → 409', async () => {
    const { app, relogio } = montar();
    expect((await request(app).post('/api/foco').send({ modo: 'POMODORO_90' })).status).toBe(400);
    const { body } = await request(app).post('/api/foco').send({ modo: 'POMODORO_25' });
    const segunda = await request(app).post('/api/foco').send({ modo: 'POMODORO_25' });
    expect(segunda.status).toBe(409);
    expect(segunda.body.erro).toBe('SESSAO_ATIVA');
    relogio.avancarMinutos(25);
    await request(app).post(`/api/foco/${body.id}/concluir-bloco`);
    expect((await request(app).post(`/api/foco/${body.id}/interromper`)).status).toBe(409);
  });
});
