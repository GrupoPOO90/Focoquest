# FocoQuest — instruções para a IA de programação

## Seleção de alvos dos bloqueios

Todos os tipos de bloqueio devem usar o mesmo seletor de aplicativos, sites e palavras-chave, nas versões web e mobile. Ao acrescentar um tipo, integre os três tipos de alvo ao fluxo, à persistência e à aplicação do bloqueio. Preserve as regras já configuradas.

Projeto final de POO (TypeScript + SQL). Sistema web que simula um celular: bloqueio de apps por horário e por meta diária, pausa consciente, tempo de foco, streaks, estatísticas, alarmes de horário de pico e um RPG (XP, nível, HP, moedas, loja, missões, conquistas).

Esta é a **implementação de referência** que o Lucas está fazendo sozinho para uma equipe de 5 estudantes do 2º ano consultar e explicar numa apresentação. **O backend é avaliado e precisa ser simples de ler e de explicar.** O frontend não é avaliado.

**Fonte da verdade:** `docs/ESPECIFICACAO.md` (regras RN01–RN20, rotas, telas, decisões D01–D23), com as **simplificações** da seção abaixo, que valem sobre a especificação. Onde a especificação deixar uma decisão em aberto, use a coluna Recomendação da tabela de decisões. Se ainda faltar algo, escolha a opção mais simples, siga em frente e registre em `docs/DECISOES.md` (data, prompt, decisão, motivo). Só pare para perguntar quando a escolha mudar uma regra de negócio.

## Ambiente

- Ubuntu no WSL, terminal bash. Node 24 LTS.
- O navegador do Windows acessa `localhost` normalmente.

## Simplificações em relação à especificação

1. **Sem monorepo.** Duas pastas independentes, `backend/` e `frontend/`, cada uma com seu `package.json`. Na raiz, um `package.json` mínimo só com scripts que chamam os dois. Sem pacote `shared/`: o frontend declara os próprios tipos.
2. **Pastas por módulo, não por camada.** Cada módulo tem uma pasta com tudo dele (veja Estrutura).
3. **Só repositórios SQL.** Sem interface genérica `Repositorio<T>` e sem versões em memória. Os testes de serviço usam SQLite em memória (`:memory:`), que é rápido e real.
4. **Personagem numa tabela própria**, em vez do livro-razão `lancamentos_personagem`. A migration `030_personagem.sql` cria esta tabela no lugar dela (mantém `itens` e `inventario` da especificação):

   ```sql
   CREATE TABLE personagens (
     usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
     xp_total   INTEGER NOT NULL DEFAULT 0,
     xp_hoje    INTEGER NOT NULL DEFAULT 0,
     dia_do_xp  TEXT,                       -- dia local ('YYYY-MM-DD') a que xp_hoje se refere
     hp         INTEGER NOT NULL DEFAULT 100 CHECK (hp BETWEEN 0 AND 100),
     moedas     INTEGER NOT NULL DEFAULT 0 CHECK (moedas >= 0),
     exausto    INTEGER NOT NULL DEFAULT 0
   );
   ```

   O fluxo é o mais simples possível: o repositório carrega um `Personagem`, o serviço chama métodos dele (`ganharXp`, `perderHp`…) e o repositório salva.
5. **Validação de entrada com `if`s simples** nas rotas, sem `zod`. Só `bcryptjs` e `jsonwebtoken` se o login opcional for feito.
6. **Backend síncrono.** `better-sqlite3` é síncrono: nada de `async/await` no backend, a não ser onde o Express exigir.
7. **Ferramentas mínimas.** ESLint com a configuração recomendada e Prettier, sem regras personalizadas.

## Estrutura

```text
package.json                 só scripts: dev, dev:demo, test, db:reset (usa concurrently)
backend/
  src/
    comum/                   relogio.ts, datas.ts, erros.ts, eventos.ts, interfaces.ts, banco.ts
    m1-uso/                  apps, sessões de uso, estatísticas, alarmes       (Lucas)
    m2-bloqueio/             perfis, pausa temporária, pausa consciente        (Rafael)
    m3-metas/                metas diárias, tempo de foco, streak              (Vitória)
    m4-personagem/           personagem, recompensas, loja                     (RPG)
    m5-missoes/              missões, dificuldade, conquistas                  (RPG)
    migrations/              001_base.sql … 040_missoes.sql
    seed.ts                  dados iniciais e de demonstração
    app.ts                   cria o Express e liga as rotas
    main.ts                  monta tudo: banco, relógio, eventos, serviços
  tests/                     uma pasta por módulo + apoio/
frontend/                    React + Vite (livre)
docs/                        ESPECIFICACAO.md, PROMPTS.md, DECISOES.md, ARQUITETURA.md
```

Dentro de cada módulo, os arquivos seguem sempre os mesmos 4 papéis:

| Papel | Exemplo | Pode usar |
| --- | --- | --- |
| **Classe de regra** | `SessaoDeFoco.ts`, `PerfilDeBloqueio.ts` | só TypeScript puro e `comum/` (nada de banco nem Express) |
| **Repositório** | `RepositorioDeFoco.ts` | SQL; converte linhas do banco em objetos e vice-versa |
| **Serviço** | `ServicoDeFoco.ts` | classes de regra, repositórios, relógio, eventos, interfaces |
| **Rotas** | `rotas.ts` | o serviço; lê a requisição, valida com `if`, chama o serviço, responde JSON |

Cada arquivo começa com um comentário de uma linha dizendo o módulo e as RNs, por exemplo `// M3 — RN11, RN12: sessão de foco Pomodoro`.

## Estilo do backend (o mais importante)

O código precisa ser entendido por estudantes do 2º ano que acabaram de aprender POO. Escreva como num bom exemplo de aula:

1. **Classes com nomes claros em português sem acento** (`SessaoDeFoco`, `concluirBloco`), atributos `private` (palavra-chave `private`, não `#`) e métodos pequenos, de até uns 20 linhas.
2. **TypeScript simples:** `class`, `interface`, `abstract`, `extends`, `implements`, `private`, `readonly`, tipos básicos e uniões de strings (`'FOCO' | 'PAUSA'`). **Não use:** generics (a não ser `Array<T>` e afins já prontos), tipos condicionais ou mapeados, decorators, `namespace`, sobrecarga de funções, `Symbol`, getters/setters em excesso, `reduce` encadeado ou truques de uma linha. Prefira `for` e `if` legíveis; `map` e `filter` simples são ok.
3. **POO onde a especificação pede, e de forma visível:** encapsulamento em todas as entidades; herança em `ModoDeFoco`, `Item`, `Missao` e `Conquista`; interface + polimorfismo em `Bloqueador`; Composite no `BloqueadorComposto`; Strategy na `PoliticaDeDesbloqueio` e na `CalculadoraDeDificuldade`; Template Method na `Missao`; Observer no barramento de eventos. Não crie padrões ou abstrações além desses.
4. **Regras dentro das classes de regra.** O estado de um objeto só muda por métodos que conferem a regra e lançam `new ErroDeDominio('CODIGO', 'mensagem')` quando ela é violada. Transição de estado inválida é erro, nunca é ignorada.
5. **Comentários curtos explicando o porquê**, citando a RN: `// RN09: a partir de 80% da meta o usuário recebe um aviso`. Não comente o óbvio.
6. **Relógio injetado.** Nunca `new Date()` sem argumento nem `Date.now()` fora de `comum/relogio.ts`. Quem depende de horário recebe o `Relogio` no construtor ou o instante por parâmetro. Dia e hora locais (America/Sao_Paulo, dia vira às 00:00) só pelas funções de `comum/datas.ts`.
7. **Dependências pelo construtor.** Serviços recebem banco, relógio, barramento e o que precisarem de outros módulos pelo construtor. Só o `main.ts` cria os objetos e liga tudo.
8. **Módulos não importam classes de outros módulos.** Para conversar, usam as interfaces de `comum/interfaces.ts` ou os eventos de `comum/eventos.ts`. Exceção única: o `main.ts`.
9. **SQL escrito à mão e sempre com parâmetros** (`?`), nunca montado concatenando texto. Consultas simples; se precisar agregar por dia, traga as linhas e some em TypeScript com `datas.ts`.
10. **Migrations por faixa de módulo:** M1 001–009, M2 010–019, M3 020–029, M4 030–039, M5 040–049. Nunca edite uma migration já commitada: crie outra.
11. **Nomes de erro** em `MAIUSCULAS_COM_UNDERSCORE`, iguais aos da especificação. Mensagens em português.
12. Sem `any`.

## Interfaces entre módulos (`comum/interfaces.ts`)

```ts
interface Relogio { agora(): Date }

type MotivoDeBloqueio = 'FOCO' | 'AGENDA' | 'META';

interface DecisaoDeBloqueio {
  bloqueado: boolean;
  motivo?: MotivoDeBloqueio;
  ate?: Date;
  aviso?: boolean;            // meta passou de 80%
  minutosRestantes?: number;
}

interface Bloqueador {                 // M2 e M3 implementam; M1 usa
  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio;
}

interface RegistroDeTentativas {       // M2 implementa; M1 usa
  registrar(usuarioId: number, appId: string, motivo: MotivoDeBloqueio): number;
}

interface ConsultaDeUso {              // M1 implementa; M3 usa
  minutosNoDia(usuarioId: number, appId: string, dia: string): number;
}

interface ConsultaDeHistorico {        // M1 implementa; M5 usa
  mediaDeFocoPorDia(usuarioId: number, ultimosDias: number): number;
  totalDeMinutosDeFoco(usuarioId: number): number;
  pausasIgnoradas(usuarioId: number, de: Date, ate: Date): number;
}

interface LeituraDoPersonagem {        // M4 implementa; M5 usa
  nivel(usuarioId: number): number;
}
```

## Eventos (`comum/eventos.ts`)

`BarramentoDeEventos` com dois métodos: `assinar(tipo, funcao)` e `publicar(evento)`. Entrega na hora (síncrona), na ordem em que as assinaturas foram feitas. Cada evento é uma classe simples com campos `readonly`.

| Evento | Campos | Quem publica | Quem assina |
| --- | --- | --- | --- |
| `DiaVirou` | `diaEncerrado`, `novoDia` | M1 `AgendadorDiario` | Streak (M3), Missões (M5), Conquistas (M5) |
| `PausaIgnorada` | `usuarioId`, `appId`, `tentativaId`, `ocorridaEm` | M2 `ServicoDePausaConsciente` | Foco (M3), Recompensa (M4), Missões, Conquistas |
| `FocoConcluido` | `usuarioId`, `sessaoId`, `minutos`, `concluidoEm` | M3 `ServicoDeFoco` | Recompensa, Missões, Conquistas |
| `DiaCumprido` | `usuarioId`, `dia`, `streakAtual` | M3 `ServicoDeStreak` | Recompensa, Missões, Conquistas |
| `MissaoConcluida` | `usuarioId`, `missaoId`, `recompensaXp`, `recompensaMoedas` | M5 `ServicoDeMissoes` | Recompensa, Conquistas |

## Testes

- Vitest. Cada `describe` começa pelo ID da regra: `describe('RN11 — SessaoDeFoco', …)`; cada `it` descreve o comportamento em português: `it('não conclui o bloco antes de 25 minutos', …)`.
- Classes de regra: testadas direto, com datas fixas.
- Serviços: banco `:memory:` com as migrations (`criarBancoDeTeste()` em `tests/apoio/`), `RelogioFalso` e o barramento real.
- Rotas: só as principais, com `supertest`.
- Teste os limites exatos (80% e 100%, 10 s, 300 XP, HP 0 e 100, 00:00).
- Nunca altere um teste só para ele passar se ele está de acordo com a RN.

## Frontend (não avaliado)

As regras de estilo acima **não valem** para `frontend/`. Use o que for mais rápido e confiável (React + Vite, Recharts para gráficos). Ele só conversa com o backend pela API.

## Ao terminar cada tarefa

1. Rode `npm test` (e `npm run lint` no backend) e corrija até passar.
2. Faça **um commit** em português no imperativo, com o prefixo do prompt: `feat(P9/m3): sessões de foco Pomodoro`.
3. Responda em até 10 linhas: o que foi feito, RNs cobertas, decisões registradas e como testar.

## Comandos

```text
npm run dev          API (porta 3333) + frontend (porta 5173)
npm run dev:demo     igual, com o relógio acelerado e a barra de demo
npm run db:reset     recria o banco com migrations e dados iniciais
npm test             testes do backend
```
