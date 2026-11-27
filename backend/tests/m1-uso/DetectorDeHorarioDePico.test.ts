// M1 — RN04, D23: detecção da faixa de 1 h em que um app é mais aberto.
import { describe, expect, it } from 'vitest';
import { inicioDoDia } from '../../src/comum/datas.js';
import { Abertura, DetectorDeHorarioDePico } from '../../src/m1-uso/DetectorDeHorarioDePico.js';

const HOJE = '2026-11-18'; // analisa de 11/11 a 17/11

// Abertura do app no dia local e na hora local 'HH:MM'.
function aberto(appId: string, dia: string, hora: string): Abertura {
  const minutos = Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
  return { appId, inicio: new Date(inicioDoDia(dia).getTime() + minutos * 60 * 1000) };
}

function emDias(appId: string, dias: string[], hora: string): Abertura[] {
  return dias.map((dia) => aberto(appId, dia, hora));
}

const detector = new DetectorDeHorarioDePico(['telefone', 'mensagens']);

describe('RN04 — DetectorDeHorarioDePico', () => {
  it('aberto em 5 dos 7 dias às 21h → sugestão às 20:55', () => {
    const aberturas = emDias(
      'instagram',
      ['2026-11-11', '2026-11-12', '2026-11-14', '2026-11-16', '2026-11-17'],
      '21:20',
    );
    expect(detector.sugerir(aberturas, HOJE)).toEqual([
      { appId: 'instagram', faixa: '21:00', dias: 5, horarioSugerido: '20:55' },
    ]);
  });

  it('aberto em 4 dos 7 dias já vira sugestão; em 3 dos 7, nada', () => {
    const quatro = emDias(
      'instagram',
      ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'],
      '21:00',
    );
    expect(detector.sugerir(quatro, HOJE)).toHaveLength(1);
    expect(detector.sugerir(quatro.slice(1), HOJE)).toEqual([]);
  });

  it('abrir várias vezes no mesmo dia conta um dia só', () => {
    const aberturas = [
      ...emDias('instagram', ['2026-11-11', '2026-11-12', '2026-11-13'], '21:05'),
      ...emDias('instagram', ['2026-11-11', '2026-11-12', '2026-11-13'], '21:50'),
    ];
    expect(detector.sugerir(aberturas, HOJE)).toEqual([]);
  });

  it('hoje não conta, nem dias antes da janela de 7', () => {
    const aberturas = [
      ...emDias('instagram', ['2026-11-15', '2026-11-16', '2026-11-17'], '21:00'),
      aberto('instagram', HOJE, '21:00'),
      aberto('instagram', '2026-11-10', '21:00'),
    ];
    expect(detector.sugerir(aberturas, HOJE)).toEqual([]);
  });

  it('com mais de uma faixa vale a de mais dias', () => {
    const aberturas = [
      ...emDias('tiktok', ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'], '08:10'),
      ...emDias(
        'tiktok',
        ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'],
        '21:10',
      ),
    ];
    expect(detector.sugerir(aberturas, HOJE)[0].faixa).toBe('21:00');
  });

  it('empate → a faixa mais cedo', () => {
    const dias = ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'];
    const aberturas = [...emDias('tiktok', dias, '21:10'), ...emDias('tiktok', dias, '08:10')];
    expect(detector.sugerir(aberturas, HOJE)).toEqual([
      { appId: 'tiktok', faixa: '08:00', dias: 4, horarioSugerido: '07:55' },
    ]);
  });

  it('faixa da meia-noite → sugestão às 23:55', () => {
    const aberturas = emDias(
      'jogo',
      ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'],
      '00:30',
    );
    expect(detector.sugerir(aberturas, HOJE)[0].horarioSugerido).toBe('23:55');
  });

  it('app essencial fica de fora', () => {
    const aberturas = emDias(
      'telefone',
      ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'],
      '21:00',
    );
    expect(detector.sugerir(aberturas, HOJE)).toEqual([]);
  });
});
