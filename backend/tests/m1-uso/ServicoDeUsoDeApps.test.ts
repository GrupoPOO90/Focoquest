// M1 — RN02, RN07: abrir e fechar apps.
import { describe, expect, it } from 'vitest';
import { montarUso } from './apoio.js';

const MEIO_DIA = '2026-11-15T15:00:00Z'; // 12:00 local

describe('RN02 — ServicoDeUsoDeApps', () => {
  it('abrir B fecha A no mesmo instante', () => {
    const { servico, sessoes, relogio } = montarUso(MEIO_DIA);
    const a = servico.abrir(1, 'instagram');
    relogio.avancarMinutos(15);
    const b = servico.abrir(1, 'tiktok');

    const sessaoA = sessoes.buscarPorId(a.sessaoUsoId);
    expect(sessaoA?.getFim()?.toISOString()).toBe('2026-11-15T15:15:00.000Z');
    expect(sessoes.buscarAberta(1)?.id).toBe(b.sessaoUsoId);
  });

  it('abrir de novo o app aberto mantém a mesma sessão', () => {
    const { servico } = montarUso(MEIO_DIA);
    const primeira = servico.abrir(1, 'instagram');
    const segunda = servico.abrir(1, 'instagram');
    expect(segunda.sessaoUsoId).toBe(primeira.sessaoUsoId);
  });

  it('fechar grava o fim e não deixa fechar de novo', () => {
    const { servico, sessoes, relogio } = montarUso(MEIO_DIA);
    const { sessaoUsoId } = servico.abrir(1, 'instagram');
    relogio.avancarMinutos(5);
    servico.fechar(1, sessaoUsoId);
    expect(sessoes.buscarAberta(1)).toBeNull();
    expect(() => servico.fechar(1, sessaoUsoId)).toThrow(
      expect.objectContaining({ codigo: 'SESSAO_JA_FECHADA' }),
    );
  });

  it('listar marca o app aberto agora', () => {
    const { servico } = montarUso(MEIO_DIA);
    servico.abrir(1, 'notion');
    const apps = servico.listar(1);
    expect(apps).toHaveLength(10);
    expect(apps.filter((app) => app.aberto).map((app) => app.id)).toEqual(['notion']);
  });

  it('app inexistente → NAO_ENCONTRADO', () => {
    const { servico } = montarUso(MEIO_DIA);
    expect(() => servico.abrir(1, 'orkut')).toThrow(
      expect.objectContaining({ codigo: 'NAO_ENCONTRADO' }),
    );
  });
});

describe('RN02 — ConsultaDeUsoPorSessoes', () => {
  it('sessão de 23:50 a 00:20 dá 10 + 20 minutos', () => {
    const { servico, relogio, consulta } = montarUso('2026-11-16T02:50:00Z'); // 23:50
    const { sessaoUsoId } = servico.abrir(1, 'instagram');
    relogio.avancarMinutos(30); // 00:20
    servico.fechar(1, sessaoUsoId);
    expect(consulta.minutosNoDia(1, 'instagram', '2026-11-15')).toBe(10);
    expect(consulta.minutosNoDia(1, 'instagram', '2026-11-16')).toBe(20);
  });

  it('conta a sessão aberta até agora e soma com as já fechadas', () => {
    const { servico, relogio, consulta } = montarUso(MEIO_DIA);
    servico.abrir(1, 'instagram');
    relogio.avancarMinutos(10);
    servico.abrir(1, 'notion'); // fecha o Instagram com 10 min
    relogio.avancarMinutos(5);
    servico.abrir(1, 'instagram'); // abre de novo e fica aberto
    relogio.avancarMinutos(7);
    expect(consulta.minutosNoDia(1, 'instagram', '2026-11-15')).toBe(17);
    expect(consulta.minutosNoDia(1, 'notion', '2026-11-15')).toBe(5);
  });
});

describe('RN07 — abrir app bloqueado', () => {
  it('registra a tentativa e lança APP_BLOQUEADO com motivo e tentativaId, sem abrir sessão', () => {
    const { servico, bloqueador, registro, sessoes } = montarUso(MEIO_DIA);
    bloqueador.bloqueados = ['instagram'];
    expect(() => servico.abrir(1, 'instagram')).toThrow(
      expect.objectContaining({
        codigo: 'APP_BLOQUEADO',
        dados: { motivo: 'AGENDA', tentativaId: 7 },
      }),
    );
    expect(registro.chamadas).toEqual(['instagram:AGENDA']);
    expect(sessoes.buscarAberta(1)).toBeNull();
  });

  it('app ESSENCIAL nunca é bloqueado', () => {
    const { servico, bloqueador } = montarUso(MEIO_DIA);
    bloqueador.bloqueados = ['telefone'];
    expect(() => servico.abrir(1, 'telefone')).not.toThrow();
    expect(servico.listar(1).find((app) => app.id === 'telefone')?.bloqueado).toBe(false);
  });
});
