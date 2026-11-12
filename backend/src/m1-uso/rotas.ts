// M1 — RN02, RN07: rotas de apps e sessões de uso.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDeUsoDeApps } from './ServicoDeUsoDeApps.js';

export function criarRotasDeUso(servico: ServicoDeUsoDeApps): Router {
  const rotas = Router();

  rotas.get('/apps', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  // 200 com a sessão aberta, ou 423 { motivo, tentativaId } se o app estiver bloqueado.
  rotas.post('/apps/:appId/abrir', (req: Request, res: Response) => {
    res.json(servico.abrir(req.usuarioId, String(req.params.appId)));
  });

  rotas.post('/usos/:id/fechar', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'O id da sessão deve ser um número inteiro.');
    }
    servico.fechar(req.usuarioId, id);
    res.status(204).end();
  });

  return rotas;
}
