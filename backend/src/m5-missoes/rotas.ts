// M5 — RN18, RN19: rota /missoes.
import { Request, Response, Router } from 'express';
import { ServicoDeMissoes } from './ServicoDeMissoes.js';

export function criarRotasDeMissoes(servico: ServicoDeMissoes): Router {
  const rotas = Router();

  // Sorteia as missões do período se ainda não existirem (a demo não precisa virar o dia).
  rotas.get('/missoes', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  return rotas;
}
