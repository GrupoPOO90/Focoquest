// Comum — rotas da demo (só existem com DEMO=true): ver e adiantar o relógio.
import { Request, Response, Router } from 'express';
import { diaLocal, horaLocal } from './datas.js';
import { ErroDeDominio } from './erros.js';
import { RelogioAcelerado } from './relogio.js';

// O relógio da demo anda na velocidade real; os minutos extras vêm do botão "avançar".
const FATOR_DE_ACELERACAO = 1;

// aoAvancar é chamado depois de cada avanço (o main.ts usa para verificar a virada do dia).
export function criarRotasDemo(relogio: RelogioAcelerado, aoAvancar: () => void): Router {
  const rotas = Router();

  function situacaoDoRelogio() {
    const agora = relogio.agora();
    return {
      agora: agora.toISOString(),
      dia: diaLocal(agora),
      hora: horaLocal(agora),
      fator: FATOR_DE_ACELERACAO,
    };
  }

  rotas.get('/demo/relogio', (_req: Request, res: Response) => {
    res.json(situacaoDoRelogio());
  });

  rotas.post('/demo/relogio/avancar', (req: Request, res: Response) => {
    const minutos: unknown = req.body?.minutos;
    if (typeof minutos !== 'number' || !Number.isInteger(minutos) || minutos <= 0) {
      throw new ErroDeDominio(
        'ENTRADA_INVALIDA',
        'Informe minutos como um número inteiro maior que zero.',
      );
    }
    relogio.avancarMinutos(minutos);
    aoAvancar();
    res.json(situacaoDoRelogio());
  });

  return rotas;
}
