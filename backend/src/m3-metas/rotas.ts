// M3 — RN09, RN10, RN11: rotas /limites (metas diárias), /foco (sessões Pomodoro) e /streak.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import { ServicoDeFoco } from './ServicoDeFoco.js';
import { ServicoDeMetas } from './ServicoDeMetas.js';
import { ServicoDeStreak } from './ServicoDeStreak.js';

export function criarRotasDeMetas(servicoDeMetas: ServicoDeMetas): Router {
  const rotas = Router();

  rotas.get('/limites', (req: Request, res: Response) => {
    res.json(servicoDeMetas.listar(req.usuarioId));
  });

  // RN09: a tela pergunta de tempos em tempos; cada aviso vem uma vez por app por dia.
  rotas.get('/limites/avisos', (req: Request, res: Response) => {
    res.json(servicoDeMetas.avisosPendentes(req.usuarioId));
  });

  rotas.get('/limites/:appId', (req: Request, res: Response) => {
    const meta = servicoDeMetas.listar(req.usuarioId).find((item) => item.appId === String(req.params.appId));
    res.json(meta ?? null);
  });

  rotas.post('/limites', (req: Request, res: Response) => {
    const { apps, minutos } = req.body ?? {};
    if (!Array.isArray(apps) || !apps.every((app) => typeof app === 'string' && app.length > 0) || typeof minutos !== 'number') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe os apps e os minutos do limite.');
    }
    res.status(201).json(servicoDeMetas.definirVarios(req.usuarioId, apps, minutos));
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

// RN11: rotas /foco. As respostas trazem inicio e fimPrevisto para o timer da tela.
export function criarRotasDeFoco(servicoDeFoco: ServicoDeFoco): Router {
  const rotas = Router();

  rotas.post('/foco', (req: Request, res: Response) => {
    const modo: unknown = req.body?.modo;
    if (typeof modo !== 'string') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe o modo: POMODORO_25 ou POMODORO_50.');
    }
    res.status(201).json(servicoDeFoco.iniciar(req.usuarioId, modo));
  });

  // 200 com a sessão, ou 204 se não houver sessão em andamento.
  rotas.get('/foco/atual', (req: Request, res: Response) => {
    const sessao = servicoDeFoco.atual(req.usuarioId);
    if (sessao === null) {
      res.status(204).end();
      return;
    }
    res.json(sessao);
  });

  rotas.post('/foco/:id/concluir-bloco', (req: Request, res: Response) => {
    res.json(servicoDeFoco.concluirBloco(req.usuarioId, lerId(req.params.id)));
  });

  rotas.post('/foco/:id/interromper', (req: Request, res: Response) => {
    res.json(servicoDeFoco.interromper(req.usuarioId, lerId(req.params.id)));
  });

  rotas.post('/foco/:id/encerrar-pausa', (req: Request, res: Response) => {
    res.json(servicoDeFoco.encerrarPausa(req.usuarioId, lerId(req.params.id)));
  });

  return rotas;
}

function lerId(texto: unknown): number {
  const id = Number(texto);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'O id da sessão deve ser um número inteiro.');
  }
  return id;
}

// RN10: streak atual, melhor streak e situação de hoje.
export function criarRotasDeStreak(servicoDeStreak: ServicoDeStreak): Router {
  const rotas = Router();

  rotas.get('/streak', (req: Request, res: Response) => {
    res.json(servicoDeStreak.consultar(req.usuarioId));
  });

  return rotas;
}
