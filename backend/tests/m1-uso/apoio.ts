// Apoio dos testes do M1: monta o serviço de uso com banco em memória e relógio falso.
import { Bloqueador, DecisaoDeBloqueio, RegistroDeTentativas } from '../../src/comum/interfaces.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { ConsultaDeUsoPorSessoes } from '../../src/m1-uso/ConsultaDeUsoPorSessoes.js';
import { RepositorioDeApps } from '../../src/m1-uso/RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from '../../src/m1-uso/RepositorioDeSessoesDeUso.js';
import { ServicoDeUsoDeApps } from '../../src/m1-uso/ServicoDeUsoDeApps.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

// Bloqueador de teste: bloqueia os apps da lista com o motivo informado.
export class BloqueadorDeTeste implements Bloqueador {
  bloqueados: string[] = [];
  avaliar(_usuarioId: number, appId: string): DecisaoDeBloqueio {
    if (this.bloqueados.includes(appId)) {
      return { bloqueado: true, motivo: 'AGENDA' };
    }
    return { bloqueado: false };
  }
}

// Registro de tentativas de teste: guarda as chamadas e devolve 7, 8, 9...
export class RegistroDeTeste implements RegistroDeTentativas {
  chamadas: string[] = [];
  registrar(_usuarioId: number, appId: string, motivo: string): number {
    this.chamadas.push(`${appId}:${motivo}`);
    return 6 + this.chamadas.length;
  }
}

export function montarUso(inicioIso: string) {
  const banco = criarBancoDeTeste();
  const relogio = new RelogioFalso(inicioIso);
  const bloqueador = new BloqueadorDeTeste();
  const registro = new RegistroDeTeste();
  const sessoes = new RepositorioDeSessoesDeUso(banco);
  const servico = new ServicoDeUsoDeApps(
    new RepositorioDeApps(banco),
    sessoes,
    relogio,
    bloqueador,
    registro,
  );
  const consulta = new ConsultaDeUsoPorSessoes(sessoes, relogio);
  return { banco, relogio, bloqueador, registro, sessoes, servico, consulta };
}
