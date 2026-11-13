// M2 — RN05, RN06, RN07: perfis gravados no banco + BloqueioPorAgenda + aceite com o seed.
import { describe, expect, it } from 'vitest';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { BloqueioPorAgenda } from '../../src/m2-bloqueio/BloqueioPorAgenda.js';
import { BloqueadorComposto } from '../../src/m2-bloqueio/BloqueadorComposto.js';
import { RepositorioDePerfis } from '../../src/m2-bloqueio/RepositorioDePerfis.js';
import { ServicoDePerfis } from '../../src/m2-bloqueio/ServicoDePerfis.js';
import { RepositorioDeApps } from '../../src/m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from '../../src/m1-uso/RepositorioDeSessoesDeUso.js';
import { ServicoDeUsoDeApps } from '../../src/m1-uso/ServicoDeUsoDeApps.js';
import { RegistroDeTentativasProvisorio } from '../../src/m1-uso/provisorios.js';
import { seedM2 } from '../../src/seed.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

const SEG_09_00 = '2026-11-16T12:00:00Z';

function montar(inicioIso: string) {
  const banco = criarBancoDeTeste();
  const relogio = new RelogioFalso(inicioIso);
  const repositorio = new RepositorioDePerfis(banco);
  const servico = new ServicoDePerfis(repositorio, relogio);
  const agenda = new BloqueioPorAgenda(repositorio);
  return { banco, relogio, repositorio, servico, agenda };
}

const ESTUDO = {
  nome: 'Estudo',
  apps: ['instagram', 'tiktok'],
  diasDaSemana: [1, 2, 3, 4, 5],
  inicio: '08:00',
  fim: '12:00',
};

describe('RN05 — ServicoDePerfis + BloqueioPorAgenda', () => {
  it('cria, grava e bloqueia com motivo AGENDA até o fim da janela', () => {
    const { servico, agenda } = montar(SEG_09_00);
    const criado = servico.criar(1, ESTUDO);
    expect(criado).toMatchObject({
      nome: 'Estudo',
      ativo: true,
      bloqueandoAgora: true,
      pausasRestantesHoje: 3,
    });
    const decisao = agenda.avaliar(1, 'instagram', new Date(SEG_09_00));
    expect(decisao).toMatchObject({ bloqueado: true, motivo: 'AGENDA' });
    expect(decisao.ate?.toISOString()).toBe('2026-11-16T15:00:00.000Z'); // 12:00 local
  });

  it('editar e desligar o perfil mudam o bloqueio', () => {
    const { servico, agenda } = montar(SEG_09_00);
    const { id } = servico.criar(1, ESTUDO);
    servico.editar(1, id, { ...ESTUDO, apps: ['youtube'] });
    expect(agenda.avaliar(1, 'instagram', new Date(SEG_09_00)).bloqueado).toBe(false);
    expect(agenda.avaliar(1, 'youtube', new Date(SEG_09_00)).bloqueado).toBe(true);
    servico.definirAtivo(1, id, false);
    expect(agenda.avaliar(1, 'youtube', new Date(SEG_09_00)).bloqueado).toBe(false);
  });

  it('remover apaga o perfil; perfil de outro usuário ou inexistente → NAO_ENCONTRADO', () => {
    const { servico } = montar(SEG_09_00);
    const { id } = servico.criar(1, ESTUDO);
    servico.remover(1, id);
    expect(servico.listar(1)).toEqual([]);
    expect(() => servico.remover(1, id)).toThrow(
      expect.objectContaining({ codigo: 'NAO_ENCONTRADO' }),
    );
  });

  it('app fora do catálogo → ENTRADA_INVALIDA', () => {
    const { servico } = montar(SEG_09_00);
    expect(() => servico.criar(1, { ...ESTUDO, apps: ['orkut'] })).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });
});

describe('RN06 — pausa gravada no banco', () => {
  it('a pausa vale depois de reler o perfil do banco e conta para o limite', () => {
    const { servico, agenda, relogio } = montar(SEG_09_00);
    const { id } = servico.criar(1, ESTUDO);
    const { ate } = servico.pausar(1, id, 5);
    expect(ate.toISOString()).toBe('2026-11-16T12:05:00.000Z');
    expect(agenda.avaliar(1, 'instagram', relogio.agora()).bloqueado).toBe(false);
    relogio.avancarMinutos(5);
    expect(agenda.avaliar(1, 'instagram', relogio.agora()).bloqueado).toBe(true);
    servico.pausar(1, id, 5);
    relogio.avancarMinutos(5);
    servico.pausar(1, id, 5);
    relogio.avancarMinutos(5);
    expect(() => servico.pausar(1, id, 5)).toThrow(
      expect.objectContaining({ codigo: 'LIMITE_DE_PAUSAS' }),
    );
  });
});

describe('RN07 — aceite com o seed', () => {
  it('abrir o Instagram num horário de Estudo → APP_BLOQUEADO com motivo AGENDA', () => {
    const { banco, relogio, repositorio } = montar(SEG_09_00);
    seedM2(banco);
    const composto = new BloqueadorComposto(
      [new BloqueioPorAgenda(repositorio)],
      ['telefone', 'mensagens'],
    );
    const uso = new ServicoDeUsoDeApps(
      new RepositorioDeApps(banco),
      new RepositorioDeSessoesDeUso(banco),
      relogio,
      composto,
      new RegistroDeTentativasProvisorio(),
    );
    expect(() => uso.abrir(1, 'instagram')).toThrow(
      expect.objectContaining({
        codigo: 'APP_BLOQUEADO',
        dados: expect.objectContaining({ motivo: 'AGENDA' }),
      }),
    );
    expect(() => uso.abrir(1, 'notion')).not.toThrow();
  });

  it('o seed cria Trabalho, Estudo e Sono (inativo)', () => {
    const { banco, servico } = montar(SEG_09_00);
    seedM2(banco);
    const perfis = servico.listar(1);
    expect(perfis.map((p) => [p.nome, p.inicio, p.fim, p.ativo])).toEqual([
      ['Trabalho', '14:00', '18:00', true],
      ['Estudo', '08:00', '12:00', true],
      ['Sono', '23:00', '07:00', false],
    ]);
    expect(perfis[0].apps).toEqual(['instagram', 'tiktok', 'youtube', 'x', 'jogo']);
  });
});
