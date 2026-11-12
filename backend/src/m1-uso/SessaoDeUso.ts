// M1 — RN02: um período em que o usuário ficou com um app aberto.
import { minutosPorDia } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';

export class SessaoDeUso {
  readonly id: number;
  readonly usuarioId: number;
  readonly appId: string;
  readonly inicio: Date;
  private _fim: Date | null; // null = ainda aberta

  constructor(id: number, usuarioId: number, appId: string, inicio: Date, fim: Date | null) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.appId = appId;
    this.inicio = inicio;
    this._fim = fim;
  }

  // Leitura do fim; só o método fechar pode mudá-lo.
  get fim(): Date | null {
    return this._fim;
  }

  estaAberta(): boolean {
    return this._fim === null;
  }

  // Uma sessão só pode ser fechada uma vez.
  fechar(instante: Date): void {
    if (this._fim !== null) {
      throw new ErroDeDominio('SESSAO_JA_FECHADA', 'Esta sessão de uso já foi fechada.');
    }
    this._fim = instante;
  }

  // RN02: minutos desta sessão dentro do dia local. Se ainda estiver aberta, conta até "agora".
  minutosNoDia(dia: string, agora: Date): number {
    const fim = this._fim ?? agora;
    let total = 0;
    for (const pedaco of minutosPorDia(this.inicio, fim)) {
      if (pedaco.dia === dia) {
        total += pedaco.minutos;
      }
    }
    return total;
  }
}
