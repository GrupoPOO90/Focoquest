// M2 — RN08: registra tentativas de abrir apps bloqueados e libera depois da pausa consciente.
import { ErroDeDominio } from '../comum/erros.js';
import { BarramentoDeEventos, PausaIgnorada } from '../comum/eventos.js';
import { MotivoDeBloqueio, RegistroDeTentativas, Relogio } from '../comum/interfaces.js';
import { PoliticaDeDesbloqueio } from './PoliticaDeDesbloqueio.js';
import { RepositorioDeTentativas } from './RepositorioDeTentativas.js';
import { TentativaBloqueada } from './TentativaBloqueada.js';

// O que a tela de pausa consciente mostra (GET /tentativas/:id).
export interface SituacaoDaTentativa {
  id: number;
  appId: string;
  motivo: MotivoDeBloqueio;
  ocorridaEm: Date;
  segundosRestantes: number;
  liberadoAte: Date | null;
}

// Implementa RegistroDeTentativas: o M1 chama registrar quando um app bloqueado é aberto.
export class ServicoDePausaConsciente implements RegistroDeTentativas {
  private readonly tentativas: RepositorioDeTentativas;
  private readonly relogio: Relogio;
  private readonly barramento: BarramentoDeEventos;
  private readonly politica: PoliticaDeDesbloqueio;

  constructor(
    tentativas: RepositorioDeTentativas,
    relogio: Relogio,
    barramento: BarramentoDeEventos,
    politica: PoliticaDeDesbloqueio,
  ) {
    this.tentativas = tentativas;
    this.relogio = relogio;
    this.barramento = barramento;
    this.politica = politica;
  }

  registrar(usuarioId: number, appId: string, motivo: MotivoDeBloqueio): number {
    return this.tentativas.inserir(usuarioId, appId, motivo, this.relogio.agora());
  }

  // RN08: "abrir mesmo assim". Libera o app por 5 minutos e avisa os outros módulos
  // (o foco é interrompido no M3 e o personagem perde HP no M4).
  ignorar(usuarioId: number, tentativaId: number): { liberadoAte: Date } {
    const tentativa = this.buscarDoUsuario(usuarioId, tentativaId);
    const agora = this.relogio.agora();
    const liberadoAte = tentativa.ignorar(agora, this.politica);
    this.tentativas.salvar(tentativa);
    this.barramento.publicar(new PausaIgnorada(usuarioId, tentativa.appId, tentativa.id, agora));
    return { liberadoAte };
  }

  consultar(usuarioId: number, tentativaId: number): SituacaoDaTentativa {
    const tentativa = this.buscarDoUsuario(usuarioId, tentativaId);
    return {
      id: tentativa.id,
      appId: tentativa.appId,
      motivo: tentativa.motivo,
      ocorridaEm: tentativa.ocorridaEm,
      segundosRestantes: this.politica.segundosRestantes(tentativa, this.relogio.agora()),
      liberadoAte: tentativa.getLiberadoAte(),
    };
  }

  private buscarDoUsuario(usuarioId: number, tentativaId: number): TentativaBloqueada {
    const tentativa = this.tentativas.buscarPorId(tentativaId);
    if (tentativa === null || tentativa.usuarioId !== usuarioId) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Tentativa não encontrada.');
    }
    return tentativa;
  }
}
