// M1 — RN02: avisa a virada do dia (00:00 em São Paulo) publicando DiaVirou.
import { diaLocal, somarDias } from '../comum/datas.js';
import { BarramentoDeEventos, DiaVirou } from '../comum/eventos.js';
import { Relogio } from '../comum/interfaces.js';

export class AgendadorDiario {
  private readonly relogio: Relogio;
  private readonly barramento: BarramentoDeEventos;
  private ultimoDia: string;

  constructor(relogio: Relogio, barramento: BarramentoDeEventos) {
    this.relogio = relogio;
    this.barramento = barramento;
    this.ultimoDia = diaLocal(relogio.agora());
  }

  // Publica um DiaVirou para cada dia que passou desde a última verificação, em ordem.
  // Se o relógio pulou 3 dias, saem 3 eventos: quem assina não perde nenhum fechamento de dia.
  verificar(): void {
    const hoje = diaLocal(this.relogio.agora());
    // Dias 'YYYY-MM-DD' podem ser comparados como texto.
    while (this.ultimoDia < hoje) {
      const proximoDia = somarDias(this.ultimoDia, 1);
      this.barramento.publicar(new DiaVirou(this.ultimoDia, proximoDia));
      this.ultimoDia = proximoDia;
    }
  }
}
