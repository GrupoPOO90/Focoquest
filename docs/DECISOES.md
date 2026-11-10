# Decisões tomadas durante a implementação

| Data | Prompt | Decisão | Motivo |
| --- | --- | --- | --- |
| 2026-11-15 | P1 | Adicionados `@eslint/js` e `typescript-eslint` (configs recomendadas) às dependências de desenvolvimento. | O ESLint sozinho não entende TypeScript; continua sem regras personalizadas. |
| 2026-11-15 | P1 | Adicionado `@types/node`. | O `tsc --noEmit` precisa dos tipos do Node (`console`, `process`). |
| 2026-11-15 | P1 | O script `lint` roda `eslint .` e `tsc --noEmit`. | Assim o CI também confere os tipos com `strict`. |
| 2026-11-15 | P1 | `allowScripts` no `backend/package.json` libera os scripts de instalação de `better-sqlite3` e `esbuild`. | O npm 11 bloqueia scripts de instalação por padrão, e esses dois pacotes não funcionam sem eles. |
| 2026-11-15 | P1 | `src/main.ts` só imprime uma mensagem por enquanto. | O script `dev` precisa de um arquivo; o servidor de verdade entra no P4. |
