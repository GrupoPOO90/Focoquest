// M1 — RN07, D13: um app do catálogo fixo; apps ESSENCIAL nunca são bloqueados.

export type Categoria = 'DISTRACAO' | 'PRODUTIVIDADE' | 'ESSENCIAL';

export class Aplicativo {
  // O catálogo não muda depois de criado, por isso os campos são readonly.
  readonly id: string;
  readonly nome: string;
  readonly icone: string;
  readonly categoria: Categoria;
  readonly pacoteAndroid: string | null;

  constructor(
    id: string,
    nome: string,
    icone: string,
    categoria: Categoria,
    pacoteAndroid: string | null = null,
  ) {
    this.id = id;
    this.nome = nome;
    this.icone = icone;
    this.categoria = categoria;
    this.pacoteAndroid = pacoteAndroid;
  }

  // RN07: Telefone e Mensagens precisam abrir sempre.
  ehEssencial(): boolean {
    return this.categoria === 'ESSENCIAL';
  }
}
