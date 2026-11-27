// Paleta da equipe (tema escuro do Material) e cores de estado. Todas as telas importam daqui.
export const cores = {
  fundo: '#121212', // página, fora do celular
  tela: '#1E1E2A', // fundo das telas do celular
  cartao: '#2C2C3E', // cartões, campos, barra de navegação
  destaque: '#BB86FC', // botões principais, barra de XP, aba ativa
  texto: '#E8E6F0',
  textoSuave: '#A9A6B8',
  aviso: '#FFB74D',
  bloqueio: '#CF6679',
  sucesso: '#03DAC6',
};

// Publica as cores como variáveis CSS (--fundo, --tela, ...) para o estilos.css usar.
export function aplicarTema(): void {
  const raiz = document.documentElement;
  for (const [nome, valor] of Object.entries(cores)) {
    raiz.style.setProperty(`--${nome}`, valor);
  }
}
