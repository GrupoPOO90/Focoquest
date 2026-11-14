// M3 — RN09: rotas /limites (metas diárias por app).
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDeMetas } from './ServicoDeMetas.js';

export function criarRotasDeMetas(servicoDeMetas: ServicoDeMetas): Router {
  const rotas = Router();

  rotas.get('/limites', (req: Request, res: Response) => {
    res.json(servicoDeMetas.listar(req.usuarioId));
  });

  // RN09: a tela pergunta de tempos em tempos; cada aviso vem uma vez por app por dia.
  rotas.get('/limites/avisos', (req: Request, res: Response) => {
    res.json(servicoDeMetas.avisosPendentes(req.usuarioId));
  });

  rotas.put('/limites/:appId', (req: Request, res: Response) => {
    const minutos: unknown = req.body?.minutos;
    if (typeof minutos !== 'number') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe minutos como número.');
    }
    res.json(servicoDeMetas.definir(req.usuarioId, String(req.params.appId), minutos));
  });

  rotas.delete('/limites/:appId', (req: Request, res: Response) => {
    servicoDeMetas.remover(req.usuarioId, String(req.params.appId));
    res.status(204).end();
  });

  return rotas;
}
