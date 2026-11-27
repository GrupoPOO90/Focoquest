// Comum — servidor HTTP: formato dos erros e rota inexistente.
import { Request, Response, Router } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarApp } from '../../src/app.js';
import { ErroDeDominio } from '../../src/comum/erros.js';

function rotasDeTeste(): Router {
  const rotas = Router();
  rotas.get('/teste/usuario', (req: Request, res: Response) => {
    res.json({ usuarioId: req.usuarioId });
  });
  rotas.get('/teste/saldo', () => {
    throw new ErroDeDominio('SALDO_INSUFICIENTE', 'Moedas insuficientes.');
  });
  rotas.get('/teste/sessao', () => {
    throw new ErroDeDominio('SESSAO_ATIVA', 'Já existe uma sessão de foco ativa.');
  });
  rotas.get('/teste/desconhecido', () => {
    throw new ErroDeDominio('CODIGO_QUALQUER', 'Erro sem status na tabela.');
  });
  rotas.get('/teste/quebrou', () => {
    throw new Error('detalhe interno');
  });
  return rotas;
}

describe('Comum — criarApp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('coloca o usuário fixo 1 em toda requisição', async () => {
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/teste/usuario');
    expect(resposta.body).toEqual({ usuarioId: 1 });
  });

  it('ErroDeDominio de regra de negócio vira 422 com { erro, mensagem }', async () => {
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/teste/saldo');
    expect(resposta.status).toBe(422);
    expect(resposta.body).toEqual({
      erro: 'SALDO_INSUFICIENTE',
      mensagem: 'Moedas insuficientes.',
    });
  });

  it('ErroDeDominio de conflito vira 409', async () => {
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/teste/sessao');
    expect(resposta.status).toBe(409);
    expect(resposta.body.erro).toBe('SESSAO_ATIVA');
  });

  it('código fora da tabela vira 400', async () => {
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/teste/desconhecido');
    expect(resposta.status).toBe(400);
  });

  it('erro inesperado vira 500 sem mostrar o detalhe interno', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/teste/quebrou');
    expect(resposta.status).toBe(500);
    expect(resposta.body.erro).toBe('ERRO_INTERNO');
    expect(JSON.stringify(resposta.body)).not.toContain('detalhe interno');
  });

  it('rota inexistente → 404 em JSON', async () => {
    const resposta = await request(criarApp([rotasDeTeste()])).get('/api/nao-existe');
    expect(resposta.status).toBe(404);
    expect(resposta.type).toMatch(/json/);
    expect(resposta.body.erro).toBe('NAO_ENCONTRADO');
  });

  it('JSON mal formado no corpo → 400', async () => {
    const resposta = await request(criarApp([]))
      .post('/api/qualquer')
      .set('Content-Type', 'application/json')
      .send('{ quebrado');
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('ENTRADA_INVALIDA');
  });
});
