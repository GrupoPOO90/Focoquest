# FocoQuest — regras e prompts para construir sozinho

Este arquivo tem tudo para construir o app inteiro no seu PC com o Claude Code, colando um prompt por vez no terminal. A versão que sair daqui serve de base e de consulta para a equipe.

Duas prioridades guiam tudo:

- **Backend simples e didático.** É ele que a disciplina avalia e que a equipe precisa entender e explicar. Pouca biblioteca, pouca camada, nada de TypeScript avançado, e a POO aparecendo de forma clara (classes, encapsulamento, herança, interfaces, polimorfismo e alguns padrões).
- **Frontend livre.** Não é avaliado: a IA faz do jeito que funcionar melhor, sem as regras do backend, e ele só entra no fim.

São 3 partes: **Preparação**, **Regras** (viram o `CLAUDE.md` do repositório) e **Prompts**.

---

## Preparação (uma vez)

1. No terminal do Ubuntu (WSL), confira `node -v` (24.x; se não tiver, instale com o nvm) e `git --version`.
2. Entre na pasta do projeto e prepare o repositório:

   ```bash
   cd ~/"POO - app"
   git init
   mkdir -p docs
   ```

3. Coloque nesta pasta `docs/` os dois arquivos: este, como `docs/PROMPTS.md`, e a especificação, como `docs/ESPECIFICACAO.md`.
4. Abra o Claude Code na pasta: `claude`.

### Como rodar os prompts

- Cole **um prompt por vez**, o bloco inteiro. Espere terminar e confira se os testes passaram e se ele fez o commit.
- Entre um prompt e outro, digite `/clear`. Cada prompt manda reler as regras e a especificação, então não precisa da conversa anterior.
- Se um prompt for grande demais, peça "faça só as etapas 1 a 3 agora" e depois "continue da etapa 4".
- Erro que você não entende: prompt **A2**. Fechou o terminal no meio: prompt **A1**.
- **Leia o backend antes de seguir.** Se um trecho estiver difícil de entender, peça "simplifique este arquivo mantendo o comportamento e os testes". O frontend não precisa ser lido.
- O app abre no navegador do Windows normalmente: `http://localhost:5173`.

### Ordem

| Prompt | O que constrói | Módulo de referência |
| --- | --- | --- |
| P0 | Cria o `CLAUDE.md` com as regras | — |
| P1 | Estrutura do projeto e CI | Base |
| P2 | Código comum: relógio, datas, erros, eventos, interfaces entre módulos | Base |
| P3 | Banco: tabelas e dados iniciais | Base |
| P4 | Servidor: Express, erros, modo demo, virada do dia, `main.ts` | Base |
| P5 | Uso de apps | M1 Lucas |
| P6 | Perfis de bloqueio e pausa temporária | M2 Rafael |
| P7 | Pausa consciente | M2 Rafael |
| P8 | Metas diárias por app | M3 Vitória |
| P9 | Tempo de foco | M3 Vitória |
| P10 | Streak | M3 Vitória |
| P11 | Estatísticas | M1 Lucas |
| P12 | Alarmes de horário de pico | M1 Lucas |
| P13 | Personagem e recompensas | M4 RPG |
| P14 | Loja e inventário | M4 RPG |
| P15 | Missões e dificuldade adaptativa | M5 RPG |
| P16 | Conquistas | M5 RPG |
| P17 | Teste do fluxo completo da demo | Todos |
| P18 | Dados de demonstração realistas | Todos |
| F1–F3 | Frontend inteiro, feito livremente pela IA | — |
| P19 | Revisão final e guia do código para a equipe | Todos |
| P20–P22 | Opcionais: login, perfil, streak com amigos | — |
| A1–A3 | Apoio: retomar, corrigir erro, revisar | — |

Do P1 ao P18 é só backend e testes: dá para testar tudo sem tela nenhuma. As estatísticas vêm antes do RPG porque as missões leem o histórico de uso.

---

## Regras

O P0 copia tudo entre as duas linhas de marcação abaixo para o arquivo `CLAUDE.md`, que o Claude Code lê sozinho em toda conversa.

<!-- REGRAS INICIO -->
# FocoQuest — instruções para a IA de programação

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
<!-- REGRAS FIM -->

---

## Prompts do backend

Copie o bloco inteiro e cole no Claude Code. `/clear` entre um e outro.

### P0 — Regras do projeto

```text
Crie o arquivo CLAUDE.md na raiz do repositório com exatamente o conteúdo de docs/PROMPTS.md que fica entre a linha "<!-- REGRAS INICIO -->" e a linha "<!-- REGRAS FIM -->", sem incluir essas duas linhas e sem mudar nada no texto.

Depois crie docs/DECISOES.md com o título "# Decisões tomadas durante a implementação" e uma tabela vazia com as colunas Data, Prompt, Decisão e Motivo.

Crie um .gitignore para Node (node_modules, dist, coverage, .env, data/, *.db) e faça o commit "chore(P0): regras e documentação do projeto".
```

### P1 — Estrutura do projeto

```text
Leia CLAUDE.md.

Tarefa P1: criar a estrutura do projeto, ainda sem regras de negócio.

1. backend/: package.json com express e better-sqlite3; dev: typescript, tsx, vitest, supertest, @types/express, @types/better-sqlite3, @types/supertest, eslint e prettier. tsconfig.json simples com strict ligado. Scripts: dev (tsx watch src/main.ts), test (vitest run), test:watch, lint.
2. Crie as pastas de backend/src e backend/tests da seção Estrutura do CLAUDE.md, com um teste de fumaça que só confere 1 + 1.
3. frontend/: por enquanto só uma pasta com um README de uma linha dizendo que será criado nos prompts F1 a F3.
4. package.json da raiz, sem workspaces: scripts dev e dev:demo (por enquanto só o backend; o frontend entra no F1), test (roda os testes do backend) e db:reset (placeholder até o P3). Use concurrently para rodar back e front juntos no futuro.
5. .github/workflows/ci.yml: Node 24, npm ci em backend/, lint e test em push e pull_request.
6. README curto: o que é, como instalar e rodar, links para docs/ESPECIFICACAO.md e docs/PROMPTS.md.

Aceite: npm install dentro de backend/ e npm test na raiz passam.
```

### P2 — Código comum

```text
Leia CLAUDE.md.

Tarefa P2: o código comum que todos os módulos usam, em backend/src/comum/. Nenhuma regra de módulo ainda.

1. relogio.ts: a interface Relogio vem de interfaces.ts; aqui ficam três classes que a implementam:
   - RelogioSistema: a hora real.
   - RelogioFalso: para testes; começa numa data ISO e tem avancarMinutos, avancarSegundos e definir.
   - RelogioAcelerado: para a demo; anda junto com a hora real, mas tem avancarMinutos para os botões da demo.
2. datas.ts: poucas funções, simples e bem comentadas, no fuso America/Sao_Paulo usando Intl.DateTimeFormat (sem biblioteca): diaLocal(instante) → 'YYYY-MM-DD'; horaLocal(instante) → 'HH:MM'; diaDaSemana(instante) (0 = domingo); inicioDoDia(dia) → Date; somarDias(dia, n) → dia; segundaDaSemana(dia) → dia; minutosPorDia(inicio, fim) → lista de { dia, minutos }, dividindo uma sessão que cruza a meia-noite.
3. erros.ts: classe ErroDeDominio (codigo, mensagem) e uma tabela simples codigo → status HTTP com todos os códigos citados na especificação (400, 404, 409, 422 e 423; o padrão é 400).
4. eventos.ts: as cinco classes de evento da tabela do CLAUDE.md e a classe BarramentoDeEventos (assinar e publicar, síncrono, na ordem das assinaturas). Se uma função assinante lançar erro, registre com console.error e continue entregando para as outras.
5. interfaces.ts: exatamente as interfaces da seção "Interfaces entre módulos" do CLAUDE.md.
6. Testes: datas.ts (meia-noite local; sessão de 23:50 a 00:20 vira 10 + 20 minutos; dia da semana; segunda da semana a partir de um domingo), RelogioFalso e BarramentoDeEventos (ordem de entrega e erro isolado).

Aceite: npm test passa.
```

### P3 — Banco

```text
Leia CLAUDE.md e a seção Modelo de dados (SQL) de docs/ESPECIFICACAO.md.

Tarefa P3: banco de dados.

1. backend/src/comum/banco.ts: função abrirBanco(caminho) que abre o SQLite com better-sqlite3 (padrão data/focoquest.db; ':memory:' nos testes), liga foreign_keys e aplica as migrations de src/migrations em ordem numérica, cada uma uma vez só, registrando numa tabela _migrations.
2. Crie as migrations copiando o SQL da especificação, sem mudar nomes de tabelas e colunas: 001_base.sql, 010_bloqueio.sql, 020_metas.sql, 030_personagem.sql e 040_missoes.sql. Na 030, siga a simplificação 4 do CLAUDE.md: tabela personagens no lugar de lancamentos_personagem, mantendo itens e inventario. Se achar um erro no SQL da especificação, corrija o mínimo e registre em docs/DECISOES.md.
3. src/seed.ts com uma função por módulo (seedM1 … seedM5), chamadas em ordem. Agora preencha só a seedM1: o usuário de demonstração (id 1, apelido "foquinha", email demo@focoquest.dev, senha em texto fixo "demo1234" guardada como "sem-login" no campo senha_hash enquanto o login for opcional, meta de foco 50) e o catálogo de apps da D13 (Instagram, TikTok, YouTube, X e Jogo como DISTRACAO; Notion, Kindle e Anki como PRODUTIVIDADE; Telefone e Mensagens como ESSENCIAL). As outras funções ficam vazias com um comentário dizendo qual prompt vai preenchê-las.
4. Script db:reset (na raiz e no backend): apaga o arquivo do banco, abre (o que aplica as migrations) e roda o seed.
5. tests/apoio/banco.ts: criarBancoDeTeste() → banco ':memory:' já com as migrations e a seedM1.
6. Testes: migrations não são aplicadas duas vezes; o banco não aceita duas sessões de uso abertas para o mesmo usuário nem duas sessões de foco ativas; categoria inválida é recusada.

Aceite: npm run db:reset cria data/focoquest.db; testes passando.
```

### P4 — Servidor base

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a seção API REST.

Tarefa P4: servidor HTTP e o main.ts, ainda sem regras de módulo.

1. src/app.ts: função criarApp(rotas) que cria o Express com JSON, coloca o usuário fixo (req.usuarioId = 1, com um comentário dizendo que o login opcional troca isso), monta cada roteador em /api e trata erros: ErroDeDominio vira o status da tabela de erros.ts e o corpo { erro, mensagem }; qualquer outro erro vira 500 com mensagem genérica. Rota inexistente → 404 em JSON.
2. Rotas da demo (arquivo src/comum/rotasDemo.ts), só quando DEMO=true: GET /api/demo/relogio (hora atual) e POST /api/demo/relogio/avancar { minutos }.
3. AgendadorDiario em src/m1-uso/: guarda o último dia local visto; o método verificar() compara com o dia atual do relógio e publica um DiaVirou para cada dia que passou, em ordem. O main.ts chama verificar() a cada 30 segundos e logo depois de cada avanço do relógio de demo.
4. src/main.ts: lê PORT (3333), DB_PATH e DEMO; abre o banco; escolhe RelogioSistema ou RelogioAcelerado; cria o barramento e o agendador; e tem uma seção comentada por módulo (M1 Lucas, M2 Rafael, M3 Vitória, M4 RPG, M5 RPG) onde os próximos prompts vão criar repositórios, serviços e rotas. Deixe um comentário explicando que este é o único arquivo que cria objetos concretos.
5. Testes com supertest: ErroDeDominio vira o status certo; rota inexistente → 404 JSON; as rotas de demo só existem com DEMO=true; o AgendadorDiario publica um DiaVirou por dia, inclusive ao pular 3 dias de uma vez.

Aceite: npm run dev sobe a API; com npm run dev:demo, curl localhost:3333/api/demo/relogio responde.
```

### P5 — Uso de apps (M1 Lucas)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, as regras RN02 e RN07 e as rotas /apps e /usos.

Tarefa P5 (M1): registro de uso dos apps. Só backend.

1. Classes de regra (src/m1-uso/): Aplicativo (id, nome, icone, categoria; método ehEssencial) e SessaoDeUso (inicio, fim; fechar(instante) só uma vez; minutosNoDia(dia) usando datas.ts, contando até "agora" se ainda estiver aberta).
2. RepositorioDeApps e RepositorioDeSessoesDeUso, com SQL simples.
3. ServicoDeUsoDeApps, recebendo pelo construtor os repositórios, o relógio, um Bloqueador e um RegistroDeTentativas:
   - listar(usuarioId): cada app com bloqueado, motivo, aviso, minutosRestantes e se é o app aberto agora.
   - abrir(usuarioId, appId): pergunta ao Bloqueador; se bloqueado, registra a tentativa e lança ErroDeDominio APP_BLOQUEADO (423) levando motivo e tentativaId; senão fecha a sessão aberta (RN02) e abre outra.
   - fechar(sessaoId).
4. Uma classe ConsultaDeUsoPorSessoes que implementa ConsultaDeUso somando os minutos do app no dia local.
5. rotas.ts com GET /apps, POST /apps/:appId/abrir e POST /usos/:id/fechar. O corpo do 423 inclui motivo e tentativaId: ajuste o tratamento de erros do app.ts para repassar dados extras de um ErroDeDominio, de forma simples.
6. main.ts: enquanto o M2 não existe, use um bloqueador provisório que nunca bloqueia e um registro de tentativas provisório que devolve números crescentes, ambos como classes pequenas em src/m1-uso/provisorios.ts, com um comentário dizendo que o P6 e o P7 vão trocá-los.
7. Testes: RN02 (abrir B fecha A; sessão de 23:50 a 00:20 dá 10 + 20 minutos; a consulta conta a sessão aberta) e a rota de abrir devolvendo 423 com motivo e tentativaId quando um bloqueador de teste bloquear.

Aceite: com npm run dev, abrir e fechar apps por curl grava sessões no banco.
```

### P6 — Perfis de bloqueio e pausa temporária (M2 Rafael)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, as regras RN05, RN06 e RN07, a decisão D20 e as rotas /perfis-bloqueio.

Tarefa P6 (M2): bloqueio agendado com pausa temporária. Só backend.

1. Classes de regra (src/m2-bloqueio/):
   - JanelaHorario: inicio e fim em 'HH:MM'; contem(instante) no intervalo [início, fim). Quando fim < início, a janela cruza a meia-noite, e a parte da madrugada pertence ao dia em que a janela começou.
   - PerfilDeBloqueio: nome, apps, diasDaSemana, janela, ativo e lista de pausas. cobre(appId, instante): ativo, app na lista, dia de início na lista, dentro da janela e fora de uma pausa. pausar(minutos, agora): só 5, 15 ou 30 (DURACAO_INVALIDA); no máximo 3 por dia por perfil (LIMITE_DE_PAUSAS); só se o perfil estiver bloqueando agora (PERFIL_INATIVO_AGORA).
   - BloqueioPorAgenda implementa Bloqueador: motivo AGENDA e "ate" no fim da janela.
   - BloqueadorComposto implementa Bloqueador e guarda uma lista de Bloqueador (padrão Composite): bloqueia se algum bloquear; o motivo segue a prioridade FOCO > AGENDA > META; apps essenciais nunca são bloqueados; repassa aviso e minutosRestantes mesmo quando não bloqueia. Comente no código por que ele também é um Bloqueador.
2. RepositorioDePerfis (perfis, apps do perfil e pausas_bloqueio).
3. ServicoDePerfis: listar, criar, editar, ativar/desativar, remover e pausar.
4. rotas.ts com as rotas /perfis-bloqueio da especificação, incluindo POST /perfis-bloqueio/:id/pausar.
5. main.ts: troque o bloqueador provisório por um BloqueadorComposto com [BloqueioPorAgenda]. Os próximos prompts acrescentam bloqueadores nessa lista.
6. seedM2: perfis Trabalho (seg–sex 14:00–18:00), Estudo (seg–sex 08:00–12:00) e Sono (todos os dias 23:00–07:00, inativo), com os apps de distração.
7. Testes:
   - RN05: 23:00–07:00 contém 02:00 e não 12:00; 07:00 já está fora; perfil de segunda bloqueia terça às 02:00; perfil só de segunda não bloqueia segunda às 02:00 (essa madrugada pertence a domingo); perfil inativo nunca bloqueia.
   - RN06: a pausa libera e volta a bloquear no minuto exato; a 4ª pausa do dia é recusada; o contador zera no dia seguinte; duração inválida é recusada.
   - RN07: prioridade com bloqueadores de teste; app essencial nunca bloqueado.

Aceite: com o seed, abrir o Instagram num horário de Estudo devolve 423 com motivo AGENDA.
```

### P7 — Pausa consciente (M2 Rafael)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN08 e a rota /tentativas/:id/ignorar.

Tarefa P7 (M2): pausa consciente ao abrir um app bloqueado. Só backend.

1. Classes de regra:
   - TentativaBloqueada: app, motivo, ocorridaEm, ignoradaEm e liberadoAte. ignorar(agora, politica) lança TENTATIVA_JA_USADA se já foi ignorada e PAUSA_INCOMPLETA se a política não permitir; senão marca liberadoAte = agora + 5 minutos.
   - Interface PoliticaDeDesbloqueio (podeDesbloquear(tentativa, agora)) e a classe PausaConsciente que a implementa, permitindo só a partir de 10 segundos depois da tentativa (padrão Strategy: comente que outra política, como digitar uma frase, poderia entrar no lugar).
2. RepositorioDeTentativas.
3. ServicoDePausaConsciente implementa RegistroDeTentativas (o M1 usa) e tem ignorar(usuarioId, tentativaId), que publica PausaIgnorada; e consultar(tentativaId), com app, motivo e segundos que faltam.
4. BloqueioComLiberacao: um Bloqueador que envolve o composto e, se o app tiver uma liberação ainda válida, responde "não bloqueado" sem perguntar aos outros. No main.ts, o M1 passa a receber esse bloqueador.
5. Rotas POST /tentativas/:id/ignorar e GET /tentativas/:id.
6. main.ts: troque o registro de tentativas provisório pelo serviço real e apague src/m1-uso/provisorios.ts se não for mais usado.
7. Testes RN08: com 9 s → PAUSA_INCOMPLETA; com 10 s → libera por 5 min e publica PausaIgnorada uma única vez; ignorar de novo → TENTATIVA_JA_USADA; a liberação acaba aos 5 minutos; pela API: abrir → 423 → ignorar → abrir 200.

Aceite: o fluxo do teste de API funciona também por curl com npm run dev.
```

### P8 — Metas diárias por app (M3 Vitória)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN09 e as rotas /limites.

Tarefa P8 (M3): metas diárias de tempo por app. Só backend.

1. Classe LimiteDiario (src/m3-metas/): appId e minutos (maior que zero); status(minutosUsados) → 'OK' abaixo de 80%, 'AVISO' de 80% até antes de 100%, 'ESTOURADO' a partir de 100%; minutosRestantes(minutosUsados).
2. BloqueioPorLimite implementa Bloqueador usando a ConsultaDeUso (do M1, pela interface): ESTOURADO → bloqueado, motivo META, até a próxima meia-noite local; AVISO → não bloqueado, com aviso e minutosRestantes.
3. RepositorioDeLimites e ServicoDeMetas: listar (com uso de hoje e status), definir, remover, e avisosPendentes(usuarioId), que devolve os apps que passaram de 80% hoje e ainda não foram avisados, avisando cada app uma vez por dia (guarde isso num Map em memória por dia; não precisa de tabela).
4. Rotas GET /limites, PUT e DELETE /limites/:appId e GET /limites/avisos.
5. main.ts: acrescente BloqueioPorLimite na lista do composto.
6. seedM3: metas de Instagram 30, YouTube 30 e TikTok 20 minutos.
7. Testes RN09: com meta de 30, os usos de 23, 24, 29 e 30 minutos; a meta volta a zero à meia-noite; o aviso sai uma vez por dia por app; app sem meta nunca bloqueia por META.

Aceite: depois de 30 minutos de YouTube no mesmo dia, abrir o YouTube devolve 423 com motivo META.
```

### P9 — Tempo de foco (M3 Vitória)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, as regras RN11 e RN12, as rotas /foco e o exemplo da seção Testes automatizados.

Tarefa P9 (M3): sessões de foco Pomodoro. Só backend.

1. Classes de regra:
   - ModoDeFoco abstrata (codigo, nome, minutosDeFoco, minutosDePausa), com as filhas Pomodoro25 (25/5) e Pomodoro50 (50/10), e uma função criarModo(codigo).
   - SessaoDeFoco com estado 'FOCO' | 'PAUSA' | 'CONCLUIDA' | 'INTERROMPIDA'. concluirBloco(agora) só depois dos minutos de foco (senão FOCO_EM_ANDAMENTO) e vai para PAUSA; encerrarPausa(agora) vai para CONCLUIDA; interromper(agora) só em FOCO; qualquer outra mudança lança TRANSICAO_INVALIDA. Uma sessão = um bloco de foco + uma pausa.
   - BloqueioPorFoco implementa Bloqueador: só apps de DISTRACAO, só durante FOCO, motivo FOCO, até o fim previsto do bloco.
2. RepositorioDeFoco e ServicoDeFoco: iniciar (SESSAO_ATIVA se já houver uma), atual, concluirBloco (publica FocoConcluido com os minutos), encerrarPausa e interromper. O serviço assina PausaIgnorada: se houver sessão em FOCO, interrompe (RN12).
3. Rotas /foco da especificação. Na resposta, inclua inicio e fimPrevisto, para o frontend calcular o timer.
4. main.ts: acrescente BloqueioPorFoco no composto e faça a assinatura do evento.
5. Testes RN11 e RN12: mudanças de estado válidas e inválidas; concluir aos 24 minutos → FOCO_EM_ANDAMENTO; aos 25 → PAUSA e FocoConcluido com 25; segunda sessão → SESSAO_ATIVA; PausaIgnorada durante FOCO interrompe e durante PAUSA não; BloqueioPorFoco não bloqueia apps de PRODUTIVIDADE nem fora do FOCO.

Aceite: com o relógio de demo, iniciar um 25/5, avançar 25 minutos e concluir funciona; durante o bloco o Instagram fica bloqueado com motivo FOCO.
```

### P10 — Streak (M3 Vitória)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN10, a decisão D17 e a rota /streak.

Tarefa P10 (M3): streak de dias cumprindo as metas. Só backend.

1. Dia cumprido (D17): o usuário tinha pelo menos uma meta e nenhum app com meta ficou ESTOURADO no dia. Use a ConsultaDeUso e as metas.
2. Classe Streak: recebe a lista de dias cumpridos e o dia de hoje; atual() conta os dias seguidos terminando ontem, mais hoje se já estiver na lista; melhor() devolve a maior sequência. Hoje, ainda em andamento, nunca quebra a streak.
3. ServicoDeStreak assina DiaVirou: avalia o diaEncerrado, grava em dias_cumpridos se cumprido e publica DiaCumprido com a streak atual. O bônus em XP é responsabilidade do M4 (P13), que vai ouvir esse evento.
4. Rota GET /streak: atual, melhor e situação de hoje ('EM_ANDAMENTO', ou 'EM_RISCO' se algum app estiver em AVISO).
5. seedM3: dias cumpridos nos 3 dias anteriores ao dia em que o seed roda.
6. Testes RN10: cumpriu seg, ter e qua; quinta às 10h → 3; dia com meta estourada zera; usuário sem metas não cumpre; DiaVirou de dois dias seguidos avalia os dois; o DiaCumprido leva a streak certa.

Aceite: com o relógio de demo, avançar um dia sem estourar meta aumenta a streak.
```

### P11 — Estatísticas (M1 Lucas)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN03 e as rotas /estatisticas.

Tarefa P11 (M1): estatísticas e a ConsultaDeHistorico. Só backend.

1. ServicoDeEstatisticas:
   - semana(usuarioId, semanasAtras): minutos de foco em cada um dos 7 dias (segunda a domingo, fuso local), contando só sessões que concluíram o bloco; dia sem dado = 0; total da semana; variação percentual contra a semana anterior (sem base → null).
   - apps(usuarioId, 'hoje' | 'semana'): minutos por app, do maior para o menor.
   Busque as linhas do período com SQL simples e some por dia em TypeScript, usando datas.ts.
2. HistoricoPorConsultas implementa ConsultaDeHistorico (para o P15): média de minutos de foco por dia nos últimos N dias, total de minutos de foco e quantidade de pausas ignoradas num período.
3. Rotas GET /estatisticas/semana e /estatisticas/apps.
4. Testes RN03: semana com foco em 2 dias → 7 posições, 5 com zero; variação sem semana anterior → null; um exemplo de +18%; sessão interrompida não conta; a semana começa na segunda local.

Aceite: depois de concluir um foco pelo relógio de demo, ele aparece no dia certo de GET /api/estatisticas/semana.
```

### P12 — Alarmes de horário de pico (M1 Lucas)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN04, a decisão D23 e as rotas /alarmes.

Tarefa P12 (M1): alarmes nos horários em que um app é mais aberto. Só backend.

1. Classes de regra:
   - DetectorDeHorarioDePico: recebe os inícios de sessão dos últimos 7 dias locais (sem contar hoje) e devolve sugestões { appId, faixa ('21:00'), dias, horarioSugerido }. Um app é sugerido quando foi aberto na mesma faixa de 1 hora em pelo menos 4 dos 7 dias. Com mais de uma faixa, vale a de mais dias, e no empate a mais cedo. O horário sugerido é 5 minutos antes da faixa. Apps essenciais ficam de fora.
   - Alarme: app, horário 'HH:MM', ativo e último disparo; deveTocar(agora) é verdadeiro uma vez por dia local, a partir do horário, se estiver ativo; registrarDisparo(agora).
2. RepositorioDeAlarmes e ServicoDeAlarmes: sugestoes (sem as que já viraram alarme), criar (um por app, senão ALARME_EXISTENTE), editar, remover e pendentes(usuarioId), que devolve os alarmes que devem tocar agora e já registra o disparo.
3. Rotas da especificação e mais GET /alarmes/pendentes.
4. Testes RN04: aberto em 5 dos 7 dias às 21h → sugestão às 20:55; em 3 dos 7 → nada; hoje não conta; empate → a faixa mais cedo; essencial fica de fora; segundo alarme do mesmo app → ALARME_EXISTENTE; toca uma vez por dia e de novo no dia seguinte; desativado não toca.

Aceite: criar um alarme para daqui a 10 minutos e avançar o relógio de demo faz GET /api/alarmes/pendentes devolvê-lo uma única vez.
```

### P13 — Personagem e recompensas (M4 RPG)

```text
Leia CLAUDE.md (principalmente a simplificação 4) e, em docs/ESPECIFICACAO.md, as regras RN14, RN15 e RN16, as decisões D18 e D19 e a rota /personagem.

Tarefa P13 (M4): personagem com XP, nível, HP e moedas. Só backend.

1. Classe Personagem (src/m4-personagem/), com os campos da tabela personagens, todos private:
   - nivel(): subir do nível n para o n+1 custa 100 × n XP (nível 5 com 1.000 XP no total, nível 10 com 4.500). estagio(): 'Aprendiz' (1–4), 'Guerreiro' (5–9), 'Mestre' (10+). xpParaProximoNivel().
   - ganharXp(valor, agora): se o dia mudou, zera o xp de hoje; se estiver exausto, ganha só a metade; depois aplica o limite de 300 XP por dia; devolve quanto ganhou de fato, que pode ser 0. Não existe perder XP.
   - perderHp(valor) e recuperarHp(valor): o HP fica sempre entre 0 e 100. Ao chegar a 0 fica exausto; deixa de estar exausto ao voltar a 30 HP ou mais.
   - ganharMoedas(valor) e gastarMoedas(valor) (SALDO_INSUFICIENTE).
2. RepositorioDePersonagens: carregar(usuarioId) (cria com 100 HP se não existir) e salvar(personagem).
3. Interface RegraDeRecompensa com um método aplicar(evento, personagem, agora), e uma classe para cada regra:
   - XpPorMinuto: +1 XP por minuto de foco (FocoConcluido).
   - BonusDeBloco: +10 XP, +5 HP e +5 moedas por bloco (FocoConcluido).
   - PerdaDeHp: −10 HP (PausaIgnorada).
   - BonusDeStreak: +5 × streak XP, no máximo 50, e +10 HP (DiaCumprido).
   - RecompensaDeMissao: XP e moedas da missão (MissaoConcluida).
   Cada regra ignora os eventos que não são dela.
4. SistemaDeRecompensa: guarda a lista de regras, assina os 4 eventos e, para cada evento, carrega o personagem, aplica todas as regras e salva. Comente que uma regra nova entra só acrescentando uma classe na lista.
5. Uma classe que implementa LeituraDoPersonagem (para o P16). Rota GET /personagem (nível, estágio, xpTotal, xpHoje, limite diário, xpParaProximoNivel, hp, moedas, exausto).
6. main.ts: crie o sistema e faça as assinaturas, com um comentário avisando que as Conquistas (P16) precisam ser assinadas depois, para enxergar o nível já atualizado.
7. Testes: bloco de 25 minutos → +35 XP; com 290 XP no dia, +35 rende só 10; o limite volta no dia seguinte; nível 4 com 999 XP e 5 com 1.000; pausa ignorada → −10 HP; HP nunca passa de 100 nem fica abaixo de 0; com 0 HP fica exausto e ganha metade; deixa de estar exausto com 30 HP; bônus de streak 3 → +15 e de streak 20 → +50.

Aceite: concluir um foco pelo relógio de demo aumenta o XP em GET /api/personagem; ignorar uma pausa consciente diminui o HP.
```

### P14 — Loja e inventário (M4 RPG)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN17, a decisão D21 e as rotas /loja e /inventario.

Tarefa P14 (M4): loja de itens. Só backend.

1. Classes de regra:
   - Item abstrata (id, nome, preco) com as filhas ItemCosmetico (espaço 'CABECA', 'ARMA' ou 'CAPA'; pode ser equipado) e Pocao (ao ser usada recupera 30 HP, sem passar de 100). Método abstrato descricao() para mostrar o polimorfismo.
   - Inventario: quantidade de cada item; um cosmético só pode ser comprado uma vez (ITEM_JA_POSSUIDO); equipar deixa um único item por espaço; usar poção sem ter → SEM_ITEM; com HP cheio → HP_CHEIO.
2. RepositorioDeItens e RepositorioDeInventario.
3. ServicoDeLoja: catalogo, comprar (gasta as moedas do Personagem do P13; SALDO_INSUFICIENTE), equipar e usarPocao. Comprar e usar poção salvam personagem e inventário juntos numa transação do better-sqlite3.
4. Rotas /loja e /inventario da especificação.
5. seedM4: catálogo da D21 com 6 cosméticos (2 por espaço) e a poção, preços de 30 a 150 moedas; o usuário de demo começa com 60 moedas.
6. Testes RN17: saldo 40 e item de 50 → SALDO_INSUFICIENTE; a compra desconta as moedas; equipar troca o item do mesmo espaço; poção com 90 HP vai a 100; poção sem ter → SEM_ITEM; cosmético repetido recusado.

Aceite: comprar e usar uma poção pela API recupera o HP.
```

### P15 — Missões e dificuldade adaptativa (M5 RPG)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, as regras RN18 e RN19, a decisão D22 e a rota /missoes.

Tarefa P15 (M5): missões diárias e semanais. Só backend.

1. Classes de regra (src/m5-missoes/):
   - Missao abstrata, com o padrão Template Method: o método registrar(evento) é o mesmo para todas; ele chama o método abstrato progressoDe(evento), que cada filha implementa, soma ao progresso e, ao chegar no alvo, muda para CONCLUIDA uma única vez e devolve a recompensa. expirar(agora) depois do prazo muda para EXPIRADA, sem recompensa. Comente no código onde está o "molde" e onde estão os "ganchos".
   - Filhas: MissaoDeFoco (soma os minutos de FocoConcluido), MissaoSemEstourarMeta (conta os DiaCumprido) e MissaoSemPausaIgnorada (é cumprida no fim do prazo se não houve PausaIgnorada; uma PausaIgnorada a faz expirar na hora).
   - CalculadoraDeDificuldade (Strategy): alvo = média dos últimos 7 dias × fator. Fator 1,1 se 70% ou mais das missões da semana anterior foram concluídas, 0,9 se menos de 40%, 1,0 entre os dois. Arredonda para múltiplo de 5 e respeita mínimo e máximo do tipo (foco no dia: 25 a 180 minutos; foco na semana: 120 a 900; dias sem estourar meta: 2 a 7).
2. RepositorioDeMissoes.
3. ServicoDeMissoes:
   - Assina DiaVirou: expira as vencidas, sorteia 3 diárias para o novo dia e, se o novo dia for segunda, 2 semanais. O sorteio usa uma função de número aleatório recebida no construtor, para os testes serem previsíveis. Sem histórico, usa o mínimo do tipo.
   - Assina FocoConcluido, DiaCumprido e PausaIgnorada para atualizar as missões ativas.
   - Ao concluir uma missão, publica MissaoConcluida (quem paga é o SistemaDeRecompensa do P13).
   - garantirMissoes(usuarioId): sorteia se o usuário ainda não tiver missões ativas, para a demo não depender de virar o dia.
4. Recompensas: diárias de 20 a 40 XP e 10 a 20 moedas; semanais de 80 a 120 XP e 40 a 60 moedas, proporcionais ao alvo.
5. Rota GET /missoes (chama garantirMissoes antes). Use a ConsultaDeHistorico do P11.
6. Testes RN18 e RN19: 3 diárias na virada do dia e 2 semanais só na segunda; 60 min de foco concluem "60 min de foco hoje" e pagam uma vez só; foco depois de concluída não paga de novo; missão expira sem pagar; PausaIgnorada faz a MissaoSemPausaIgnorada expirar; fatores 1,1, 0,9 e 1,0; média 50 com 80% de missões feitas → alvo 55; limites mínimo e máximo.

Aceite: concluir focos pelo relógio de demo completa uma missão de foco e o XP do personagem sobe.
```

### P16 — Conquistas (M5 RPG)

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN20 e a rota /conquistas.

Tarefa P16 (M5): conquistas. Só backend.

1. Conquista abstrata (codigo, nome, descricao e o método abstrato foiAlcancada(contexto)) e uma filha para cada uma: PrimeiroFoco, Streak7, DezHorasDeFoco, SemanaSemPausaIgnorada, PrimeiraMissao e Guerreiro (chegar ao nível 5). O contexto é um objeto simples com o evento, a ConsultaDeHistorico e a LeituraDoPersonagem.
2. ServicoDeConquistas assina todos os eventos, testa só as conquistas ainda não obtidas e grava em conquistas_usuario. No main.ts, faça as assinaturas dele depois das do SistemaDeRecompensa e explique o motivo num comentário.
3. Rota GET /conquistas (todas, dizendo quais foram obtidas e quando).
4. Testes RN20: o 1º foco concede PrimeiroFoco e o 2º não concede de novo; streak 7 concede Streak7; 600 minutos de foco concedem DezHorasDeFoco; Guerreiro sai no mesmo evento que leva ao nível 5.

Aceite: concluir o primeiro foco faz PrimeiroFoco aparecer como obtida em GET /api/conquistas.
```

### P17 — Fluxo completo da demo

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, o roteiro da apresentação (seção Cronograma e apresentação).

Tarefa P17: garantir que o backend inteiro funciona junto.

1. Revise o main.ts: tudo ligado, sem nada provisório, e um comentário no topo listando a ordem das assinaturas de eventos e por que ela importa.
2. Escreva tests/fluxo-demo.test.ts, que percorre o roteiro com supertest, RelogioFalso e banco em memória com o seed: o perfil Estudo bloqueia o Instagram (423) → ignorar antes de 10 s falha → depois de 10 s libera e o HP cai 10 → iniciar um Pomodoro 25 → avançar 25 minutos → concluir o bloco → XP +35, a missão de foco avança e sai a conquista PrimeiroFoco → comprar e usar a poção → o HP volta → usar o YouTube até 24 minutos gera aviso → virar o dia → a streak sobe e as estatísticas da semana mostram o foco.
3. Corrija o que falhar no módulo onde está o problema e registre em docs/DECISOES.md qualquer ajuste de regra.

Aceite: npm test verde, com o teste de fluxo.
```

### P18 — Dados de demonstração

```text
Leia CLAUDE.md e o roteiro da apresentação em docs/ESPECIFICACAO.md.

Tarefa P18: dados de demonstração realistas para a apresentação.

1. Gere, a partir do dia em que o seed roda e sempre igual (use uma semente fixa), 14 dias de histórico para o usuário de demo:
   - Uso de apps: Instagram quase todo dia entre 21h e 22h (para aparecer a sugestão de alarme), YouTube à tarde, Notion e Anki de manhã, e algumas sessões passando da meia-noite.
   - Foco: 2 a 4 blocos por dia útil, menos no fim de semana, com a semana atual uns 18% acima da anterior, e 2 sessões interrompidas.
   - Metas estouradas em 2 dos 14 dias, com a streak atual em 3.
   - 3 pausas ignoradas no período, nenhuma nos últimos 7 dias.
   - Personagem no nível 4 com cerca de 820 XP, 90 HP e 60 moedas.
   - Missões da semana em andamento e 2 conquistas obtidas.
2. Cada parte na função de seed do seu módulo; o que envolve mais de um módulo numa função seedHistorico, chamada no fim.
3. Teste que roda o seed num banco em memória e confere: 7 posições na semana com variação positiva, sugestão de alarme do Instagram às 20:55, streak 3 e nível 4.

Aceite: npm run db:reset seguido das rotas GET mostra dados coerentes com os esboços da especificação.
```

---

## Prompts do frontend (não avaliado)

Aqui a IA tem liberdade total. Os prompts dizem **o que** a tela mostra; o **como** fica com ela.

### F1 — Base do frontend e telas do celular

```text
Leia CLAUDE.md (a seção Frontend) e, em docs/ESPECIFICACAO.md, a seção Frontend: telas e fluxos, com a paleta e as descrições dos esboços. O backend já está pronto: leia os arquivos rotas.ts de cada módulo para saber exatamente o que cada rota recebe e devolve.

Tarefa F1: criar o frontend em frontend/ com React + Vite + TypeScript e as primeiras telas. Você tem liberdade técnica total: as regras de estilo do backend não valem aqui.

1. Proxy do Vite de /api para http://localhost:3333. Atualize os scripts dev e dev:demo da raiz para subir backend e frontend juntos.
2. Visual: tema escuro com a paleta da equipe (#121212 fundo, #1E1E2A tela, #2C2C3E cartões, #BB86FC destaque, #E8E6F0 texto; #FFB74D aviso, #CF6679 bloqueio, #03DAC6 sucesso), fonte Inter. Um celular de 390 × 844 centralizado na página, com barra de status (hora; no modo demo, a hora simulada) e barra inferior com 5 abas: Principal, Foco, Bloqueios, Estatísticas e RPG.
3. Barra de demo (só se /api/demo/relogio responder): hora simulada e botões +5 min, +1 h e +1 dia. Depois de avançar, as telas recarregam os dados.
4. Tela Principal: streak, card do personagem (nível, barras de XP e HP; use um placeholder até o F3), grade de apps com a inicial do nome, selo vermelho nos bloqueados e laranja nos em aviso, botão "Iniciar foco". Toasts dos avisos de meta (/limites/avisos) e banner de alarme (/alarmes/pendentes), consultados a cada 30 s e após avançar o relógio.
5. Tela App aberto: nome, cronômetro de uso, tempo restante da meta, "Fechar app".
6. Tela de pausa consciente (ao abrir um app bloqueado): motivo em linguagem simples, círculo de respiração de 10 s (Inspire 4 s, Segure 2 s, Expire 4 s) com contagem, "Voltar" e "Abrir mesmo assim (−10 HP)" liberado só no fim da contagem.

Aceite: npm run dev:demo abre o celular no navegador e o fluxo Principal → app bloqueado → respiração → abrir funciona com o backend real.
```

### F2 — Foco, Bloqueios e Estatísticas

```text
Leia CLAUDE.md (seção Frontend), a seção Frontend: telas e fluxos de docs/ESPECIFICACAO.md e os arquivos rotas.ts dos módulos m1, m2 e m3.

Tarefa F2: telas Foco, Bloqueios e Estatísticas, no mesmo estilo do F1.

1. Foco: escolha entre 25/5 e 50/10, timer circular calculado a partir de inicio e fimPrevisto vindos da API (para funcionar com o relógio de demo), estado Foco ou Pausa, "+35 XP ao concluir", apps bloqueados no momento, "Desistir (sem XP)" com confirmação; ao zerar, conclui o bloco e mostra a pausa com "Pular pausa".
2. Bloqueios: seção Perfis (cartões com nome, dias e horário, interruptor, selo "Ativo agora" ou "Pausado até…", botão Pausar 5/15/30 min com "2 de 3 pausas hoje", editor de perfil com seleção de apps, dias e horários) e seção Metas (barra de uso colorida por status, "24/30 min", definir com 15/30/60 min ou valor livre, remover).
3. Estatísticas: Semana/Hoje, total com a variação colorida, barras dos 7 dias com Recharts e linha tracejada da meta, setas para semanas anteriores, ranking de apps, e a seção "Horários de pico" com as sugestões de alarme (criar, ajustar horário, agora não) e os alarmes criados.

Aceite: com npm run db:reset e npm run dev:demo, as três telas mostram os dados do seed e as ações funcionam.
```

### F3 — Tela RPG

```text
Leia CLAUDE.md (seção Frontend), a seção Frontend: telas e fluxos de docs/ESPECIFICACAO.md e os arquivos rotas.ts dos módulos m4 e m5.

Tarefa F3: tela RPG, no mesmo estilo.

1. Personagem: se frontend/public/personagem/ tiver imagens, use-as; senão, desenhe três sprites originais em pixel art com SVG (Aprendiz com cajado, Guerreiro com elmo, espada e escudo, Mestre com capuz e cajado de orbe), em roxo da paleta com contorno escuro. Cosméticos equipados aparecem em camadas por espaço. Nível, estágio, barra de XP, "XP hoje: 120/300", barra de HP, moedas e selo "Exausto".
2. Missões: diárias e semanais com barra de progresso, recompensa e tempo restante; concluídas marcadas e esmaecidas.
3. Conquistas: grade de selos, obtidos em destaque, descrição ao tocar.
4. Loja e Inventário: cartões com ícone em SVG simples, preço, comprar (desabilitado sem saldo, dizendo o motivo), equipar e usar poção.
5. Troque o placeholder do card do personagem na tela Principal pelo sprite real.
6. Toasts de "Missão concluída: +30 XP" e "Conquista: …" quando aparecer algo novo.

Aceite: a demo inteira do roteiro da apresentação funciona no navegador.
```

---

## Fechamento

### P19 — Revisão final e guia do código para a equipe

```text
Leia CLAUDE.md, docs/ESPECIFICACAO.md e docs/DECISOES.md.

Tarefa P19: revisão final do backend e material para a equipe estudar.

1. Rode os testes com cobertura e liste por módulo: número de testes, cobertura das classes de regra e as regras de RN02 a RN20 que não têm nenhum describe com o seu ID. Escreva os testes que faltam.
2. Revise o backend contra a seção "Estilo do backend" do CLAUDE.md e simplifique o que estiver difícil de ler: métodos longos, TypeScript avançado, abstrações que a especificação não pede, nomes confusos, comentários faltando nas regras. Não mude comportamento: os testes precisam continuar passando.
3. Crie docs/ARQUITETURA.md, escrito para estudantes do 2º ano:
   - como uma requisição atravessa o sistema, com um exemplo do começo ao fim (abrir um app bloqueado);
   - um parágrafo por módulo (M1 a M5) com o dono e a lista de arquivos e o que cada um faz;
   - onde está cada conceito de POO, com arquivo e um trecho curto: encapsulamento, herança, classe abstrata, interface e polimorfismo, Composite, Strategy, Template Method, Observer e injeção de dependência no main.ts;
   - ordem sugerida de leitura do código.
4. Atualize o README: como instalar, rodar, rodar a demo (db:reset e dev:demo) e rodar os testes.

Aceite: relatório final em até 15 linhas com os números do item 1 e o que foi simplificado no item 2.
```

---

## Opcionais

Só depois do P19, se sobrar tempo.

### P20 — Login e cadastro

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN01, a decisão D16 e as rotas /auth e /me.

Tarefa P20 (M1, opcional): conta de usuário.

1. Instale bcryptjs e jsonwebtoken no backend.
2. Classe Senha com construtor privado e o método estático criar(texto), que exige 8 ou mais caracteres e gera o hash. Usuario guarda o hash como atributo private e tem verificarSenha(texto).
3. ServicoDeAutenticacao: cadastrar (EMAIL_EM_USO; apelido de 3 a 20 caracteres) e entrar (CREDENCIAIS_INVALIDAS, a mesma mensagem para e-mail inexistente e senha errada; token JWT de 24 h com JWT_SECRET de um arquivo .env e um .env.example no repositório).
4. Troque o usuário fixo do app.ts por um que lê o token, mantendo o usuário fixo quando AUTH=off, para a demo continuar funcionando.
5. Ajuste o seedM1 para gravar o hash real de "demo1234".
6. Frontend: telas de entrar e criar conta.
7. Testes RN01: senha de 7 caracteres recusada; o hash é diferente do texto; e-mail repetido; os dois erros de login iguais; rota sem token → 401 com AUTH=on.

Aceite: com AUTH=on, dá para criar conta, entrar e ver um personagem novo no nível 1.
```

### P21 — Perfil

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, as rotas GET e PATCH /me.

Tarefa P21 (opcional): perfil do usuário.

1. GET /me e PATCH /me validando apelido (3 a 20), avatar (um de 8 nomes fixos) e meta de foco (25 a 240 minutos). O som (ligado ou desligado) entra numa coluna nova, com uma migration na faixa do M1.
2. Troca de senha (PATCH /me/senha, pedindo a atual), só se o P20 tiver sido feito.
3. Frontend: tela Perfil, aberta por um ícone na tela RPG, com 8 avatares desenhados em SVG.
4. Testes das validações do PATCH /me.

Aceite: o apelido novo aparece na tela RPG e a meta de foco aparece como linha no gráfico de Estatísticas.
```

### P22 — Streak com amigos

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a regra RN13 e a tabela amizades. Depende do P20.

Tarefa P22 (M3, opcional): streak com amigos.

1. Amizade por e-mail, sem pedido de aceite: não pode consigo mesmo nem repetida; grava com usuario_a < usuario_b.
2. Streak conjunta: dias seguidos em que os dois tiveram dia cumprido; hoje não quebra. Reaproveite a classe Streak do P10.
3. Rotas GET e POST /amigos; no frontend, uma seção Amigos na tela RPG.
4. Seed: um segundo usuário amigo do usuário de demo.
5. Testes RN13: um dos dois falha na terça → zera; amizade repetida recusada.

Aceite: a streak conjunta aparece igual para os dois usuários.
```

---

## Prompts de apoio

### A1 — Retomar de onde parou

```text
Leia CLAUDE.md e docs/PROMPTS.md. Rode git log --oneline -15 e git status.

Diga em até 5 linhas: qual foi o último prompt concluído com commit, se há trabalho sem commit e de qual prompt ele parece ser, e se os testes estão passando agora. Não altere nada.
```

### A2 — Corrigir um teste ou erro

```text
Leia CLAUDE.md e, em docs/ESPECIFICACAO.md, a RN citada no teste ou na parte do código envolvida.

[cole aqui a mensagem de erro ou a saída do npm test]

Antes de mudar qualquer código, diga em 3 linhas se o erro está no código ou no teste, comparando com a RN. Depois corrija do jeito mais simples, rode os testes e faça um commit "fix(<módulo>): …".
```

### A3 — Revisar e simplificar o último prompt

```text
Leia CLAUDE.md e docs/ESPECIFICACAO.md. Revise o último commit (git show HEAD).

Aponte, com arquivo e linha, em ordem de gravidade:
1. Regra de negócio diferente da especificação (cite a RN).
2. Código difícil de entender para um estudante do 2º ano ou fora da seção "Estilo do backend".
3. Regras sem teste ou testes que não conferem o limite exato.

Depois pergunte se deve corrigir. Se eu disser que sim, corrija sem mudar o comportamento e faça um commit "refactor(<módulo>): …".
```
