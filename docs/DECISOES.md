# Decisões tomadas durante a implementação

| Data | Prompt | Decisão | Motivo |
| --- | --- | --- | --- |
| 2026-11-15 | P1 | Adicionados `@eslint/js` e `typescript-eslint` (configs recomendadas) às dependências de desenvolvimento. | O ESLint sozinho não entende TypeScript; continua sem regras personalizadas. |
| 2026-11-15 | P1 | Adicionado `@types/node`. | O `tsc --noEmit` precisa dos tipos do Node (`console`, `process`). |
| 2026-11-15 | P1 | O script `lint` roda `eslint .` e `tsc --noEmit`. | Assim o CI também confere os tipos com `strict`. |
| 2026-11-15 | P1 | `allowScripts` no `backend/package.json` libera os scripts de instalação de `better-sqlite3` e `esbuild`. | O npm 11 bloqueia scripts de instalação por padrão, e esses dois pacotes não funcionam sem eles. |
| 2026-11-15 | P1 | `src/main.ts` só imprime uma mensagem por enquanto. | O script `dev` precisa de um arquivo; o servidor de verdade entra no P4. |
| 2026-11-15 | P2 | Códigos genéricos `ENTRADA_INVALIDA` (400), `NAO_ENCONTRADO` (404) e `APP_BLOQUEADO` (423) na tabela de `erros.ts`. | A especificação cita esses status sem dar nome ao código; nomes simples seguindo o padrão. |
| 2026-11-15 | P2 | Cada evento tem um campo `tipo`; o assinante recebe `Evento` e usa `instanceof` para ler os campos. | Evita generics no barramento (regra 2 de estilo). |
| 2026-11-15 | P2 | `minutosPorDia` não arredonda os minutos. | Quem soma os pedaços decide como arredondar, sem perder segundos no caminho. |
| 2026-11-15 | P2 | `RelogioAcelerado` anda na velocidade real (fator 1) e só adianta pelos botões da demo. | É o que o prompt descreve; o fator que `GET /demo/relogio` devolve fica para o P4. |
