// M1 — RN02, RN03, RN07: rotas de apps, sessões de uso e estatísticas.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDeEstatisticas } from './ServicoDeEstatisticas.js';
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

export function criarRotasDeEstatisticas(servico: ServicoDeEstatisticas): Router {
  const rotas = Router();

  // RN03: GET /estatisticas/semana?semanasAtras=0 (0 = semana atual).
  rotas.get('/estatisticas/semana', (req: Request, res: Response) => {
    const texto = req.query.semanasAtras;
    const semanasAtras = texto === undefined ? 0 : Number(texto);
    if (!Number.isInteger(semanasAtras) || semanasAtras < 0) {
      throw new ErroDeDominio(
        'ENTRADA_INVALIDA',
        'semanasAtras deve ser um inteiro a partir de 0.',
      );
    }
    res.json(servico.semana(req.usuarioId, semanasAtras));
  });

  // RN03: GET /estatisticas/apps?periodo=hoje|semana (padrão: hoje).
  rotas.get('/estatisticas/apps', (req: Request, res: Response) => {
    const periodo = req.query.periodo ?? 'hoje';
    if (periodo !== 'hoje' && periodo !== 'semana') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', "periodo deve ser 'hoje' ou 'semana'.");
    }
    res.json(servico.usoPorApp(req.usuarioId, periodo));
  });

  return rotas;
}
