// M4 — RN14, RN15, RN16: rota /personagem.
import { Request, Response, Router } from 'express';
import { ServicoDePersonagem } from './ServicoDePersonagem.js';

export function criarRotasDePersonagem(servico: ServicoDePersonagem): Router {
  const rotas = Router();

  rotas.get('/personagem', (req: Request, res: Response) => {
    res.json(servico.consultar(req.usuarioId));
  });

  return rotas;
}
