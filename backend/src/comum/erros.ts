// Comum — erros de regra de negócio e o status HTTP de cada código.

// Dados extras que vão junto no corpo da resposta, ex.: { motivo: 'AGENDA', tentativaId: 7 }.
export type DadosDoErro = Record<string, string | number>;

// Lançado quando uma regra é violada, ex.: new ErroDeDominio('SALDO_INSUFICIENTE', 'Moedas insuficientes.').
export class ErroDeDominio extends Error {
  readonly codigo: string;
  readonly mensagem: string;
  readonly dados: DadosDoErro;

  constructor(codigo: string, mensagem: string, dados: DadosDoErro = {}) {
    super(mensagem);
    this.name = 'ErroDeDominio';
    this.codigo = codigo;
    this.mensagem = mensagem;
    this.dados = dados;
  }
}

// Status HTTP de cada código de erro citado na especificação (seção API REST).
const STATUS_POR_CODIGO: Record<string, number> = {
  // 400: entrada inválida
  ENTRADA_INVALIDA: 400,
  HORARIO_INVALIDO: 400,
  DURACAO_INVALIDA: 400,
  MODO_INVALIDO: 400,
  // 401: sem login ou login errado (login é opcional)
  CREDENCIAIS_INVALIDAS: 401,
  // 404: não encontrado
  NAO_ENCONTRADO: 404,
  // 409: conflito de estado
  EMAIL_EM_USO: 409,
  ALARME_EXISTENTE: 409,
  SESSAO_ATIVA: 409,
  SESSAO_JA_FECHADA: 409,
  PERFIL_INATIVO_AGORA: 409,
  TENTATIVA_JA_USADA: 409,
  TRANSICAO_INVALIDA: 409,
  ITEM_JA_POSSUIDO: 409,
  // 422: regra de negócio violada
  LIMITE_DE_PAUSAS: 422,
  PAUSA_INCOMPLETA: 422,
  FOCO_EM_ANDAMENTO: 422,
  SALDO_INSUFICIENTE: 422,
  SEM_ITEM: 422,
  HP_CHEIO: 422,
  // 423: app bloqueado
  APP_BLOQUEADO: 423,
};

// Código que não está na tabela vira 400.
export function statusHttp(codigo: string): number {
  const status = STATUS_POR_CODIGO[codigo];
  if (status === undefined) {
    return 400;
  }
  return status;
}
