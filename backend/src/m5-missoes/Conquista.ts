// M5 — RN20: conquista concedida uma única vez. Cada conquista é uma classe filha.
import { Evento } from '../comum/eventos.js';
import { ConsultaDeHistorico, LeituraDoPersonagem } from '../comum/interfaces.js';

// Tudo o que uma conquista pode consultar para decidir se foi alcançada.
export interface ContextoDaConquista {
  usuarioId: number;
  evento: Evento;
  historico: ConsultaDeHistorico; // M1
  personagem: LeituraDoPersonagem; // M4
}

export abstract class Conquista {
  readonly codigo: string;
  readonly nome: string;
  readonly descricao: string;

  constructor(codigo: string, nome: string, descricao: string) {
    this.codigo = codigo;
    this.nome = nome;
    this.descricao = descricao;
  }

  // Cada filha decide, do seu jeito, se o evento do contexto completa a conquista.
  abstract foiAlcancada(contexto: ContextoDaConquista): boolean;
}
