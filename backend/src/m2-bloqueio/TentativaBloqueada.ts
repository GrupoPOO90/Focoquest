// M2 — RN08: tentativa de abrir um app bloqueado; ignorar a pausa libera o app por 5 minutos.
import { ErroDeDominio } from '../comum/erros.js';
import { MotivoDeBloqueio } from '../comum/interfaces.js';
import { PoliticaDeDesbloqueio } from './PoliticaDeDesbloqueio.js';

export const MINUTOS_DE_LIBERACAO = 5;
const MS_POR_MINUTO = 60 * 1000;

export class TentativaBloqueada {
  readonly id: number;
  readonly usuarioId: number;
  readonly appId: string;
  readonly motivo: MotivoDeBloqueio;
  readonly ocorridaEm: Date;
  private _ignoradaEm: Date | null;
  private _liberadoAte: Date | null;

  constructor(
    id: number,
    usuarioId: number,
    appId: string,
    motivo: MotivoDeBloqueio,
    ocorridaEm: Date,
    ignoradaEm: Date | null,
    liberadoAte: Date | null,
  ) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.appId = appId;
    this.motivo = motivo;
    this.ocorridaEm = ocorridaEm;
    this._ignoradaEm = ignoradaEm;
    this._liberadoAte = liberadoAte;
  }

  get ignoradaEm(): Date | null {
    return this._ignoradaEm;
  }

  get liberadoAte(): Date | null {
    return this._liberadoAte;
  }

  // RN08: "abrir mesmo assim". Cada tentativa só pode ser ignorada uma vez.
  // Devolve até quando o app fica liberado.
  ignorar(agora: Date, politica: PoliticaDeDesbloqueio): Date {
    if (this._ignoradaEm !== null) {
      throw new ErroDeDominio(
        'TENTATIVA_JA_USADA',
        'Esta tentativa já foi usada para abrir o app.',
      );
    }
    if (!politica.podeDesbloquear(this, agora)) {
      throw new ErroDeDominio('PAUSA_INCOMPLETA', 'Respire um pouco: espere a pausa terminar.');
    }
    const liberadoAte = new Date(agora.getTime() + MINUTOS_DE_LIBERACAO * MS_POR_MINUTO);
    this._ignoradaEm = agora;
    this._liberadoAte = liberadoAte;
    return liberadoAte;
  }

  // O app está liberado por esta tentativa no instante? Vale até liberadoAte, sem incluí-lo.
  liberaEm(instante: Date): boolean {
    return this._liberadoAte !== null && instante < this._liberadoAte;
  }
}
