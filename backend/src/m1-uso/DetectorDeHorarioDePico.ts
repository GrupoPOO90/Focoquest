// M1 — RN04, D23: acha a faixa de 1 h em que um app é aberto em pelo menos 4 dos últimos 7 dias.
import { diaLocal, horaLocal, somarDias } from '../comum/datas.js';

export interface Abertura {
  appId: string;
  inicio: Date;
}

export interface SugestaoDeAlarme {
  appId: string;
  faixa: string; // início da faixa, ex.: '21:00'
  dias: number; // em quantos dos 7 dias o app foi aberto nessa faixa
  horarioSugerido: string; // 5 min antes da faixa, ex.: '20:55'
}

const DIAS_ANALISADOS = 7;
const MINIMO_DE_DIAS = 4;

export class DetectorDeHorarioDePico {
  private readonly appsEssenciais: string[];

  constructor(appsEssenciais: string[]) {
    this.appsEssenciais = appsEssenciais;
  }

  // Analisa os 7 dias locais antes de hoje; hoje ainda está em andamento e não conta.
  sugerir(aberturas: Abertura[], hoje: string): SugestaoDeAlarme[] {
    const diasPorFaixa = this.contarDiasPorFaixa(aberturas, hoje);
    const melhorPorApp: Map<string, SugestaoDeAlarme> = new Map();
    for (const [chave, dias] of diasPorFaixa) {
      const [appId, hora] = chave.split('|');
      const atual = melhorPorApp.get(appId);
      if (atual === undefined || ehMelhorFaixa(dias.size, hora, atual)) {
        melhorPorApp.set(appId, criarSugestao(appId, hora, dias.size));
      }
    }
    const sugestoes: SugestaoDeAlarme[] = [];
    for (const sugestao of melhorPorApp.values()) {
      if (sugestao.dias >= MINIMO_DE_DIAS) {
        sugestoes.push(sugestao);
      }
    }
    return sugestoes;
  }

  // Chave 'appId|HH:00' → conjunto de dias em que o app foi aberto nessa faixa.
  private contarDiasPorFaixa(aberturas: Abertura[], hoje: string): Map<string, Set<string>> {
    const primeiroDia = somarDias(hoje, -DIAS_ANALISADOS);
    const resultado: Map<string, Set<string>> = new Map();
    for (const abertura of aberturas) {
      const dia = diaLocal(abertura.inicio);
      // RN07: apps essenciais nunca recebem alarme.
      if (dia < primeiroDia || dia >= hoje || this.appsEssenciais.includes(abertura.appId)) {
        continue;
      }
      const chave = abertura.appId + '|' + horaLocal(abertura.inicio).slice(0, 2) + ':00';
      const dias = resultado.get(chave) ?? new Set<string>();
      dias.add(dia);
      resultado.set(chave, dias);
    }
    return resultado;
  }
}

// Vale a faixa com mais dias; no empate, a mais cedo.
function ehMelhorFaixa(dias: number, hora: string, atual: SugestaoDeAlarme): boolean {
  return dias > atual.dias || (dias === atual.dias && hora < atual.faixa);
}

// RN04: o alarme é sugerido 5 minutos antes da faixa (a faixa das 00:00 vira 23:55).
function criarSugestao(appId: string, faixa: string, dias: number): SugestaoDeAlarme {
  const hora = Number(faixa.slice(0, 2));
  const horaAnterior = (hora + 23) % 24;
  const horarioSugerido = String(horaAnterior).padStart(2, '0') + ':55';
  return { appId, faixa, dias, horarioSugerido };
}
