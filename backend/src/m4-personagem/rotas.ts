// M4 — RN14 a RN17: rotas /personagem, /loja e /inventario.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDeLoja } from './ServicoDeLoja.js';
import { ServicoDePersonagem } from './ServicoDePersonagem.js';

export function criarRotasDePersonagem(servico: ServicoDePersonagem): Router {
  const rotas = Router();

  rotas.get('/personagem', (req: Request, res: Response) => {
    res.json(servico.consultar(req.usuarioId));
  });

  rotas.post('/personagem/atalho', (req: Request, res: Response) => {
    const tipo: unknown = req.body?.tipo;
    if (tipo !== 'moedas' && tipo !== 'xp') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe moedas ou xp.');
    }
    res.json(servico.aplicarAtalho(req.usuarioId, tipo));
  });

  return rotas;
}

// RN17: loja e inventário.
export function criarRotasDeLoja(servico: ServicoDeLoja): Router {
  const rotas = Router();

  rotas.get('/loja/itens', (_req: Request, res: Response) => {
    res.json(servico.catalogo());
  });

  rotas.post('/loja/comprar', (req: Request, res: Response) => {
    const itemId: unknown = req.body?.itemId;
    if (typeof itemId !== 'string') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe o itemId.');
    }
    res.json(servico.comprar(req.usuarioId, itemId));
  });

  rotas.get('/inventario', (req: Request, res: Response) => {
    res.json(servico.inventario(req.usuarioId));
  });

  rotas.post('/inventario/:itemId/equipar', (req: Request, res: Response) => {
    res.json(servico.equipar(req.usuarioId, String(req.params.itemId)));
  });

  rotas.post('/inventario/:itemId/desequipar', (req: Request, res: Response) => {
    res.json(servico.desequipar(req.usuarioId, String(req.params.itemId)));
  });

  rotas.post('/inventario/:itemId/usar', (req: Request, res: Response) => {
    res.json(servico.usarPocao(req.usuarioId, String(req.params.itemId)));
  });

  return rotas;
}
