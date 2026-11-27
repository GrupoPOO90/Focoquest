// M5 — RN18, RN19, RN20: rotas /missoes e /conquistas.
import { Request, Response, Router } from 'express';
import { ServicoDeConquistas } from './ServicoDeConquistas.js';
import { ServicoDeMissoes } from './ServicoDeMissoes.js';

export function criarRotasDeMissoes(servico: ServicoDeMissoes): Router {
  const rotas = Router();

  // Sorteia as missões do período se ainda não existirem (a demo não precisa virar o dia).
  rotas.get('/missoes', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  return rotas;
}

// RN20: todas as conquistas, marcando as obtidas e quando.
export function criarRotasDeConquistas(servico: ServicoDeConquistas): Router {
  const rotas = Router();

  rotas.get('/conquistas', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  return rotas;
}
