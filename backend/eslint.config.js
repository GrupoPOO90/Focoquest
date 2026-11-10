// Configuração recomendada do ESLint e do typescript-eslint, sem regras personalizadas.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules', 'dist', 'coverage'] },
  js.configs.recommended,
  tseslint.configs.recommended,
);
