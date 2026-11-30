// M1 — RN02, RN03, RN04, RN07: rotas de apps, sessões de uso, estatísticas e alarmes.
import { Request, Response, Router } from 'express';
import { ErroDeDominio } from '../comum/erros.js';
import type { Categoria } from './Aplicativo.js';
import { lerRegrasWeb } from '../m2-bloqueio/RegrasWeb.js';
import { MudancaDeAlarme, ServicoDeAlarmes } from './ServicoDeAlarmes.js';
import { ServicoDeEstatisticas } from './ServicoDeEstatisticas.js';
import { ServicoDeUsoDeApps } from './ServicoDeUsoDeApps.js';

export function criarRotasDeUso(servico: ServicoDeUsoDeApps): Router {
  const rotas = Router();

  rotas.post('/apps/android/register', (req: Request, res: Response) => {
    const { nome, pacoteAndroid, categoria } = req.body ?? {};
    if (typeof nome !== 'string' || typeof pacoteAndroid !== 'string') {
      throw new ErroDeDominio(
        'ENTRADA_INVALIDA',
        'Informe nome e pacoteAndroid do app instalado.',
      );
    }
    if (categoria !== 'DISTRACAO' && categoria !== 'PRODUTIVIDADE' && categoria !== 'ESSENCIAL') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Categoria de app inválida.');
    }
    res
      .status(201)
      .json(servico.registrarAndroid(nome, pacoteAndroid, categoria as Categoria));
  });

  rotas.get('/apps', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  rotas.get('/limites-aberturas', (req: Request, res: Response) => {
    res.json(servico.limitesDeAberturas(req.usuarioId));
  });
  rotas.post('/limites-aberturas', (req: Request, res: Response) => {
    const { apps, quantidade, regrasWeb } = req.body ?? {};
    if (!Array.isArray(apps) || !apps.every((app) => typeof app === 'string' && app.length > 0) || typeof quantidade !== 'number') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe os aplicativos e a quantidade de aberturas.');
    }
    res.status(201).json(servico.definirLimitesDeAberturas(req.usuarioId, apps, quantidade, regrasWeb === undefined ? undefined : lerRegrasWeb(regrasWeb)));
  });
  rotas.get('/limites-aberturas-web', (req: Request, res: Response) => {
    res.json(servico.limitesWeb(req.usuarioId));
  });
  rotas.post('/limites-aberturas-web/visitar', (req: Request, res: Response) => {
    if (typeof req.body?.endereco !== 'string') throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe o endereço.');
    res.json(servico.visitarEndereco(req.usuarioId, req.body.endereco));
  });
  rotas.delete('/limites-aberturas-web/:tipo/:valor', (req: Request, res: Response) => {
    servico.removerLimiteWeb(req.usuarioId, String(req.params.tipo), String(req.params.valor));
    res.status(204).end();
  });
  rotas.put('/limites-aberturas/:appId', (req: Request, res: Response) => {
    const quantidade: unknown = req.body?.quantidade;
    if (typeof quantidade !== 'number') throw new ErroDeDominio('ENTRADA_INVALIDA', 'Informe a quantidade de aberturas.');
    res.json(servico.definirLimiteDeAberturas(req.usuarioId, String(req.params.appId), quantidade));
  });
  rotas.delete('/limites-aberturas/:appId', (req: Request, res: Response) => {
    servico.removerLimiteDeAberturas(req.usuarioId, String(req.params.appId));
    res.status(204).end();
  });

  // 200 com a sessão aberta, ou 423 { motivo, tentativaId } se o app estiver bloqueado.
  rotas.post('/apps/:appId/abrir', (req: Request, res: Response) => {
    res.json(servico.abrir(req.usuarioId, String(req.params.appId)));
  });

  rotas.post('/usos/:id/fechar', (req: Request, res: Response) => {
    servico.fechar(req.usuarioId, lerId(req.params.id));
    res.status(204).end();
  });

  return rotas;
}

export function criarRotasDeEstatisticas(servico: ServicoDeEstatisticas): Router {
  const rotas = Router();

  // RN03: GET /estatisticas/semana?semanasAtras=0 (0 = os 7 dias até hoje).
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

// RN04, D23: alarmes de horário de pico.
export function criarRotasDeAlarmes(servico: ServicoDeAlarmes): Router {
  const rotas = Router();

  rotas.get('/alarmes/sugestoes', (req: Request, res: Response) => {
    res.json(servico.sugestoes(req.usuarioId));
  });

  rotas.get('/alarmes', (req: Request, res: Response) => {
    res.json(servico.listar(req.usuarioId));
  });

  // O frontend consulta de tempos em tempos; cada alarme aparece uma vez por dia.
  rotas.get('/alarmes/pendentes', (req: Request, res: Response) => {
    res.json(servico.pendentes(req.usuarioId));
  });

  rotas.post('/alarmes', (req: Request, res: Response) => {
    const appId: unknown = req.body?.appId;
    const horario: unknown = req.body?.horario;
    if (typeof appId !== 'string' || typeof horario !== 'string') {
      throw new ErroDeDominio('ENTRADA_INVALIDA', "Informe appId e horario ('HH:MM').");
    }
    res.status(201).json(servico.criar(req.usuarioId, appId, horario));
  });

  rotas.patch('/alarmes/:id', (req: Request, res: Response) => {
    res.json(servico.editar(req.usuarioId, lerId(req.params.id), lerMudanca(req.body)));
  });

  rotas.delete('/alarmes/:id', (req: Request, res: Response) => {
    servico.remover(req.usuarioId, lerId(req.params.id));
    res.status(204).end();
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

// PATCH aceita horario, ativo ou os dois.
function lerMudanca(corpo: unknown): MudancaDeAlarme {
  if (typeof corpo !== 'object' || corpo === null) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Envie horario e/ou ativo em JSON.');
  }
  const { horario, ativo } = corpo as Record<string, unknown>;
  if (horario === undefined && ativo === undefined) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Envie horario e/ou ativo.');
  }
  if (horario !== undefined && typeof horario !== 'string') {
    throw new ErroDeDominio('ENTRADA_INVALIDA', "horario deve ser 'HH:MM'.");
  }
  if (ativo !== undefined && typeof ativo !== 'boolean') {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'ativo deve ser true ou false.');
  }
  return { horario, ativo };
}
