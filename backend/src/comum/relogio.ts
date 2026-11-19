// Comum — relógios: o único arquivo que pode ler a hora real (new Date() sem argumento).
import { Relogio } from './interfaces.js';

const MS_POR_SEGUNDO = 1000;
const MS_POR_MINUTO = 60 * MS_POR_SEGUNDO;

// Hora real do computador. Usado quando o servidor roda normalmente.
export class RelogioSistema implements Relogio {
  agora(): Date {
    return new Date();
  }
}

// Relógio parado, usado nos testes: só anda quando o teste manda.
export class RelogioFalso implements Relogio {
  private instante: Date;

  constructor(inicioIso: string) {
    this.instante = new Date(inicioIso);
  }

  agora(): Date {
    // Devolve uma cópia para ninguém alterar o relógio por fora.
    return new Date(this.instante.getTime());
  }

  avancarMinutos(minutos: number): void {
    this.instante = new Date(this.instante.getTime() + minutos * MS_POR_MINUTO);
  }

  avancarSegundos(segundos: number): void {
    this.instante = new Date(this.instante.getTime() + segundos * MS_POR_SEGUNDO);
  }

  definir(instanteIso: string): void {
    this.instante = new Date(instanteIso);
  }
}

// Relógio da demo: anda na velocidade da hora real, mas começa no instante pedido (DEMO_INICIO)
// e os botões da demo podem adiantá-lo.
export class RelogioAcelerado implements Relogio {
  private adiantamentoMs: number;

  // Sem inicio, começa na hora real.
  constructor(inicio?: Date) {
    this.adiantamentoMs = inicio === undefined ? 0 : inicio.getTime() - Date.now();
  }

  agora(): Date {
    return new Date(Date.now() + this.adiantamentoMs);
  }

  avancarMinutos(minutos: number): void {
    this.adiantamentoMs += minutos * MS_POR_MINUTO;
  }
}
