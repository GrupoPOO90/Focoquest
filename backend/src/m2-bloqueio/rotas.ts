// M2 — RN05, RN06: rotas /perfis-bloqueio.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDePausaConsciente } from './ServicoDePausaConsciente.js';
import { lerRegrasWeb } from './RegrasWeb.js';
import { EntradaDePerfil, ServicoDePerfis } from './ServicoDePerfis.js';

export function criarRotasDePerfis(servico: ServicoDePerfis): Router {
  const rotas = Router();

  rotas.get('/perfis-bloqueio', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  rotas.get('/regras-web-ativas', (req: Request, res: Response) => {
    const perfis = servico.listar(req.usuarioId).filter((perfil) => perfil.bloqueandoAgora);
    res.json({
      sites: [...new Set(perfis.flatMap((perfil) => perfil.regrasWeb.sites))],
      palavras: [...new Set(perfis.flatMap((perfil) => perfil.regrasWeb.palavras))],
    });
  });

  rotas.post('/perfis-bloqueio', (req: Request, res: Response) => {
    res.status(201).json(servico.criar(req.usuarioId, lerEntradaDePerfil(req.body)));
  });

  rotas.put('/perfis-bloqueio/:id', (req: Request, res: Response) => {
    const id = lerId(req.params.id);
    res.json(servico.editar(req.usuarioId, id, lerEntradaDePerfil(req.body)));
  });

  rotas.patch('/perfis-bloqueio/:id/ativo', (req: Request, res: Response) => {
    const ativo: unknown = req.body?.ativo;
    if (typeof ativo !== 'boolean') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe ativo como true ou false.');
    }
    res.json(servico.definirAtivo(req.usuarioId, lerId(req.params.id), ativo));
  });

  rotas.delete('/perfis-bloqueio/:id', (req: Request, res: Response) => {
    servico.remover(req.usuarioId, lerId(req.params.id));
    res.status(204).end();
  });

  rotas.post('/perfis-bloqueio/:id/pausar', (req: Request, res: Response) => {
    const minutos: unknown = req.body?.minutos;
    if (typeof minutos !== 'number') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe minutos: 5, 15 ou 30.');
    }
    res.json(servico.pausar(req.usuarioId, lerId(req.params.id), minutos));
  });

  return rotas;
}

function lerId(texto: unknown): number {
  const id = Number(texto);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'O id deve ser um número inteiro.');
  }
  return id;
}

// Confere os tipos do corpo; as regras (horário, dias, apps) ficam nas classes de regra.
function lerEntradaDePerfil(corpo: unknown): EntradaDePerfil {
  if (typeof corpo !== 'object' || corpo === null) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Envie os dados do perfil em JSON.');
  }
  const { nome, apps, diasDaSemana, inicio, fim, regrasWeb } = corpo as Record<string, unknown>;
  if (typeof nome !== 'string' || typeof inicio !== 'string' || typeof fim !== 'string') {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'nome, inicio e fim devem ser textos.');
  }
  if (!Array.isArray(apps) || !apps.every((app) => typeof app === 'string')) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'apps deve ser uma lista de ids de apps.');
  }
  if (!Array.isArray(diasDaSemana) || !diasDaSemana.every((dia) => typeof dia === 'number')) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'diasDaSemana deve ser uma lista de números.');
  }
  return { nome, apps, diasDaSemana, inicio, fim, regrasWeb: regrasWeb === undefined ? undefined : lerRegrasWeb(regrasWeb) };
}

// RN08: tela de pausa consciente.
export function criarRotasDeTentativas(servico: ServicoDePausaConsciente): Router {
  const rotas = Router();

  rotas.get('/tentativas/:id', (req: Request, res: Response) => {
    res.json(servico.consultar(req.usuarioId, lerId(req.params.id)));
  });

  // 200 { liberadoAte }; 422 PAUSA_INCOMPLETA antes de 10 s; 409 TENTATIVA_JA_USADA.
  rotas.post('/tentativas/:id/ignorar', (req: Request, res: Response) => {
    res.json(servico.ignorar(req.usuarioId, lerId(req.params.id)));
  });

  return rotas;
}
