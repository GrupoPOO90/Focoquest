// M4 — RN14, RN16: aplica as regras de recompensa ao personagem quando chega um evento (Observer).
import { DiaVirou, Evento } from '../comum/eventos.js';
import { Relogio } from '../comum/interfaces.js';
import { RegraDeRecompensa } from './RegrasDeRecompensa.js';
import { RepositorioDePersonagens } from './RepositorioDePersonagens.js';

export class SistemaDeRecompensa {
  private readonly personagens: RepositorioDePersonagens;
  private readonly relogio: Relogio;
  // Aberto/fechado: uma regra nova entra só acrescentando uma classe nesta lista (no main.ts),
  // sem mudar o SistemaDeRecompensa nem as outras regras.
  private readonly regras: RegraDeRecompensa[];

  constructor(
    personagens: RepositorioDePersonagens,
    relogio: Relogio,
    regras: RegraDeRecompensa[],
  ) {
    this.personagens = personagens;
    this.relogio = relogio;
    this.regras = regras;
  }

  // Assinante de FocoConcluido, PausaIgnorada, DiaCumprido e MissaoConcluida:
  // carrega o personagem, passa o evento por todas as regras e salva uma vez.
  receber(evento: Evento): void {
    if (evento instanceof DiaVirou) {
      return; // não é de um usuário: não rende recompensa
    }
    const personagem = this.personagens.carregar(evento.usuarioId);
    const agora = this.relogio.agora();
    for (const regra of this.regras) {
      regra.aplicar(evento, personagem, agora);
    }
    this.personagens.salvar(personagem);
  }
}
