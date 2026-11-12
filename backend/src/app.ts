// Comum — cria o servidor Express: JSON, usuário fixo, rotas em /api e tratamento de erros.
import express, { Express, NextFunction, Request, Response, Router } from 'express';
import { ErroDeDominio, statusHttp } from './comum/erros.js';

// Avisa o TypeScript que toda requisição tem o campo usuarioId (preenchido abaixo).
declare module 'express-serve-static-core' {
  interface Request {
    usuarioId: number;
  }
}

export function criarApp(rotas: Router[]): Express {
  const app = express();
  app.use(express.json());

  // D16: sem login, todas as rotas usam o usuário 1 do seed.
  // Se o login opcional for feito, este passo passa a ler o usuário do token.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.usuarioId = 1;
    next();
  });

  for (const rota of rotas) {
    app.use('/api', rota);
  }

  // Nenhuma rota respondeu: 404 no mesmo formato de erro da API.
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ erro: 'NAO_ENCONTRADO', mensagem: 'Rota não encontrada.' });
  });

  app.use(tratarErro);
  return app;
}

// O Express reconhece o tratador de erros por ter 4 parâmetros.
function tratarErro(erro: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(erro);
    return;
  }
  if (erro instanceof ErroDeDominio) {
    // Os dados extras (ex.: motivo e tentativaId no 423) vão no mesmo nível de erro e mensagem.
    res
      .status(statusHttp(erro.codigo))
      .json({ erro: erro.codigo, mensagem: erro.mensagem, ...erro.dados });
    return;
  }
  // JSON mal formado no corpo da requisição.
  if (erro instanceof SyntaxError) {
    res.status(400).json({ erro: 'ENTRADA_INVALIDA', mensagem: 'O corpo não é um JSON válido.' });
    return;
  }
  console.error(erro);
  res.status(500).json({ erro: 'ERRO_INTERNO', mensagem: 'Algo deu errado no servidor.' });
}
