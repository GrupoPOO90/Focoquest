# Projeto Final de POO — Especificação e Plano de Produção

Nov 11, 2026 · @Lucas

Atualizada em 27 nov. 2026: fase Android Expo/Kotlin adicionada após o MVP web.

[image: Capa do FocoQuest: celular com timer de foco e personagem em pixel art]

*Ilustração de capa: o celular simulado com o timer de foco, o personagem no estágio Guerreiro e um app bloqueado.*

## Visão geral

**FocoQuest** (nome provisório, D05) é um aplicativo Android feito com React Native e Expo, ligado a uma API TypeScript. O usuário bloqueia apps instalados por horário, por meta diária ou durante um bloco de foco, acompanha o uso e evolui um personagem de RPG com XP, HP, missões e loja. A versão web existente continua disponível como demonstração do domínio. O produto é focado em Android; a implementação de iOS fica para uma fase futura.

**A decisão D01 foi ampliada na fase subsequente.** O celular web simulado permanece como demonstração, enquanto o app Android Expo usa um módulo local em Kotlin para consultar apps instalados, ler estatísticas de uso com `UsageStatsManager` e detectar o app em primeiro plano por um `AccessibilityService`. Quando uma regra do backend bloquear o app, o serviço apresenta uma sobreposição nativa com a pausa consciente. O código de domínio e a API continuam sendo a fonte das regras. O serviço acessa apenas o pacote do app em primeiro plano; não lê o conteúdo da tela, texto digitado ou senhas.

| Critério da disciplina | Como o projeto atende |
| --- | --- |
| Regras de negócio que justificam testes | Bloqueio agendado com pausa, metas com aviso em 80%, streaks, XP com limite diário, HP, missões com dificuldade adaptativa, loja, alarmes por padrão de uso |
| Backend projetado com POO | Entidades encapsuladas, interface `Bloqueador` com várias implementações, Strategy, Template Method, Observer, Repository |
| Frontend interativo | App Android Expo, configuração de bloqueios nativos, timer de foco, pausa consciente, RPG e estatísticas; celular web para demonstração |
| Testes automatizados | Domínio puro em TypeScript e relógio injetável: testes sem banco e sem esperar 25 minutos |
| Atividade semanal no GitHub | Cada pessoa com módulo próprio, PRs frequentes, CI rodando os testes a cada push |
| Demo + tour pelo código | Modo demo com relógio acelerado; cada membro apresenta o próprio módulo |

O que mudou com a decisão final da equipe:

- **RPG** ganhou HP, loja de itens, limite diário de XP, missões diárias e semanais com dificuldade adaptativa e conquistas. Ignorar a pausa consciente agora custa 10 HP, não XP.
- **Bloqueio** ganhou a pausa temporária do bloqueio agendado e alarmes para os horários em que um app é mais aberto.
- **Streak** passou a contar dias cumprindo as metas diárias por app, não minutos de foco.
- **Login, cadastro e perfil** viraram opcionais, assim como a streak com amigos. Tarefas saíram de vez.
- **Nomes da lista da equipe:** "Perfil" na lista de classes vira `PerfilDeBloqueio` (Trabalho, Estudo, Sono) e o perfil da pessoa fica em `Usuario`; "Estatísticas" é calculada por serviço; a "Tela bloqueio" é a de configurar bloqueios, e a tela de respiração se chama aqui pausa consciente.

## Escopo

O MVP tem 16 recursos e precisa estar integrado até 26/11 (congelamento). Para 19 dias é bastante: se o checkpoint de 20/11 mostrar atraso, os primeiros a cair são os opcionais e depois dificuldade adaptativa, loja e alarmes, nessa ordem (D14). Responsáveis com "proposta" não estavam na lista da equipe e dependem da D15.

| Recurso | Nível | Responsável | Observação |
| --- | --- | --- | --- |
| Bloqueio agendado (Trabalho, Estudo, Sono) | MVP | Rafael | Apps + dias da semana + faixa de horário |
| Pausar o bloqueio agendado por um tempo | MVP | Rafael | 5, 15 ou 30 min (D20) |
| Pausa consciente de 10 s | MVP | Rafael | Ignorar custa 10 HP |
| Metas diárias por app | MVP | Vitória | Aviso em 80%, bloqueio em 100% |
| Streaks com bônus | MVP | Vitória | Dias seguidos cumprindo as metas |
| Tempo de foco (Pomodoro na tela principal) | MVP | Vitória (proposta) | Apps de distração bloqueados durante o foco |
| Alarmes nos horários de pico de um app | MVP | Lucas | Sugeridos a partir dos últimos 7 dias de uso |
| Celular simulado e registro de uso | MVP | Lucas (proposta) | Base de quase todos os outros recursos |
| Estatísticas semanais com comparação | MVP | Lucas (proposta) | Gráfico de barras por dia |
| Modo demo com relógio acelerado | MVP | Lucas (proposta) | Sem ele, a demo de um Pomodoro leva 25 min (D10) |
| XP, nível, estágios e HP do personagem | MVP | Maciel ou Vinicius | Núcleo do RPG |
| Limite diário de XP | MVP | Maciel ou Vinicius | 300 XP por dia (D19) |
| Loja de itens | MVP | Maciel ou Vinicius | Moedas, cosméticos e poção (D21) |
| Missões diárias e semanais | MVP | Maciel ou Vinicius | Pagam XP e moedas |
| Dificuldade adaptativa | MVP | Maciel ou Vinicius | Alvo das missões segue a média do usuário |
| Conquistas | MVP | Maciel ou Vinicius | Ouvem os mesmos eventos do RPG |
| Login e cadastro | Opcional | Lucas (proposta) | O MVP usa um usuário criado no seed (D16) |
| Perfil (avatar, apelido, som, senha) | Opcional | A definir (D15) | Avatar escolhido de uma lista, sem upload |
| Streak com amigos | Opcional | Vitória (proposta) | Depende de login |
| Tarefas | Fora | — | Cortadas pela equipe |
| Bloqueio de apps reais no Android | Fase subsequente 6 | Plataforma Android | Módulo Expo local em Kotlin, Acesso de uso e serviço de Acessibilidade |
| Integração nativa com iOS | Fase futura | — | Fora deste produto Android; depende de APIs e autorização Screen Time da Apple |

## Regras de negócio

São 20 regras agrupadas por módulo, cada uma com um exemplo que vira teste automatizado; os números são propostas a confirmar (D06 e D17 a D23). Toda regra que depende de horário lê a hora de um `Relogio` injetado, nunca de `new Date()` direto.

| ID | Regra | Exemplo que vira teste | Módulo |
| --- | --- | --- | --- |
| RN01 | Conta (opcional): e-mail único e senha com 8+ caracteres guardada só como hash. Sem login, o sistema usa o usuário do seed (D16) | E-mail repetido → `EMAIL_EM_USO` | M1 |
| RN02 | Uso de apps: só uma sessão de uso aberta por usuário; abrir outro app fecha a anterior. O dia vira às 00:00 de America/Sao\_Paulo e uma sessão que cruza a meia-noite é dividida | Uso de 23:50 a 00:20 → 10 min num dia, 20 no outro | M1 |
| RN03 | Estatísticas semanais: foco por dia nos 7 dias (dia sem dado = 0), uso por app e variação % contra a semana anterior (sem base → "—") | Semana com 2 dias de foco → 7 posições, 5 com zero | M1 |
| RN04 | Alarmes de horário de pico: um app vira candidato quando é aberto na mesma faixa de 1 h em pelo menos 4 dos últimos 7 dias. O sistema sugere um alarme 5 min antes da faixa, que o usuário aceita, ajusta ou recusa; no máximo 1 alarme por app, tocando uma vez por dia (D23) | Instagram aberto entre 21h e 22h em 5 dos 7 dias → sugestão às 20:55 | M1 |
| RN05 | Perfil de bloqueio: nome, apps, dias da semana e faixa \[início, fim) em HH:MM; pode cruzar a meia-noite e pertence ao dia em que começa | "Sono" seg 23:00–07:00 bloqueia às 02:00 de terça | M2 |
| RN06 | Pausa do bloqueio agendado: um perfil ativo pode ser pausado por 5, 15 ou 30 min, no máximo 3 vezes por dia; a pausa não libera bloqueio de foco nem de meta (D20) | 4ª pausa do dia → `LIMITE_DE_PAUSAS` | M2 |
| RN07 | Decisão de bloqueio: o app está bloqueado se qualquer bloqueador disser sim; o motivo segue a prioridade foco > agenda > meta. Apps `ESSENCIAL` nunca são bloqueados | App em perfil ativo e com meta estourada → motivo `AGENDA` | M2 |
| RN08 | Pausa consciente: abrir um app bloqueado devolve uma tentativa, e "abrir mesmo assim" só é aceito 10 s depois. Ignorar a pausa libera o app por 5 min e publica `PausaIgnorada` | Pedido 9 s após a tentativa → recusado | M2 |
| RN09 | Meta diária por app: uso ≥ 80% do limite gera aviso (uma vez por app por dia); ≥ 100% bloqueia até 00:00 | Limite 30 min: 24 min → `AVISO`; 30 min → `ESTOURADO` | M3 |
| RN10 | Streak: dia cumprido = nenhuma meta estourada no dia (D17). Hoje, ainda aberto, não quebra a streak. Ao fechar um dia cumprido: +5 × streak XP, no máximo 50 | Cumpriu seg, ter e qua; quinta às 10h → streak 3 | M3 |
| RN11 | Tempo de foco: sessões 25/5 ou 50/10, uma ativa por usuário. Estados `FOCO` → `PAUSA` → `CONCLUIDA`, ou `INTERROMPIDA` a partir de `FOCO`. Durante `FOCO`, apps `DISTRACAO` ficam bloqueados e o bloco só conta se for completo | Encerrar aos 24 min de um 25/5 → `INTERROMPIDA` | M3 |
| RN12 | Ignorar a pausa consciente durante `FOCO` interrompe a sessão | Pausa ignorada no minuto 10 → sessão `INTERROMPIDA` | M3 |
| RN13 | Streak com amigos (opcional): dois amigos têm uma streak conjunta que conta só os dias em que os dois cumpriram | Um dos dois falha na terça → streak conjunta zera | M3 |
| RN14 | XP: +1 por minuto de foco concluído, +10 por bloco concluído, mais bônus de streak e de missões. Limite de 300 XP por dia; o excedente é descartado (D19) | Com 290 XP no dia, um bloco de +35 rende só +10 | M4 |
| RN15 | Nível: subir de n para n+1 custa 100 × n XP (nível 5 com 1.000 XP total, 10 com 4.500). Estágios: Aprendiz (1–4), Guerreiro (5–9), Mestre (10+) | 999 XP → nível 4; 1.000 XP → nível 5, Guerreiro | M4 |
| RN16 | HP: máximo 100. Pausa consciente ignorada: −10 HP. Recupera +5 por bloco de foco concluído e +10 por dia cumprido. Com 0 HP o personagem fica Exausto e ganha metade do XP até voltar a 30 HP (D18) | HP 5 e pausa ignorada → HP 0, estado `EXAUSTO` | M4 |
| RN17 | Moedas e loja: +5 moedas por bloco de foco concluído, mais as recompensas de missões. Compra só com saldo suficiente. Cosméticos são equipáveis, um por espaço; a poção recupera 30 HP sem passar de 100 (D21) | Saldo 40 e item de 50 → `SALDO_INSUFICIENTE` | M4 |
| RN18 | Missões: 3 diárias sorteadas às 00:00 e 2 semanais na segunda às 00:00. Cada uma tem tipo, alvo, prazo e recompensa (XP + moedas); o progresso vem dos eventos; paga uma única vez e expira sem pagar (D22) | "60 min de foco hoje" com 60 min → paga, e não paga de novo | M5 |
| RN19 | Dificuldade adaptativa: alvo = média do usuário nos últimos 7 dias × fator. Fator 1,1 se completou ≥ 70% das missões da semana anterior, 0,9 se < 40%, 1,0 no meio; sempre entre o mínimo e o máximo do tipo (D22) | Média de 50 min e 80% das missões feitas → alvo de 55 min | M5 |
| RN20 | Conquistas: cada uma é concedida uma única vez. Ex.: Primeiro foco, Streak de 7, 10 h de foco, Semana sem ignorar pausa | Concluir o 2º foco não concede "Primeiro foco" de novo | M5 |

Categorias de app: `DISTRACAO`, `PRODUTIVIDADE` e `ESSENCIAL`. O catálogo de apps fictícios e a categoria de cada um ficam em D13.

## Modelagem orientada a objetos

Os cinco módulos só se conhecem por interfaces e eventos. É isso que permite cada membro trabalhar sozinho e o que sustenta o tour pelo código. A coluna Módulo aponta o dono (seção Divisão de tarefas).

[embedded content: ligações entre módulos · interfaces e eventos]

O `GerenciadorDeBloqueio` do Rafael não sabe quais regras existem: a Vitória pluga `BloqueioPorLimite` e `BloqueioPorFoco` sem tocar no código dele, e o `BloqueadorComposto` também implementa `Bloqueador` (padrão Composite). Do mesmo jeito, o RPG reage a eventos sem que bloqueio, foco ou streak saibam que ele existe.

**Domínio e contratos**

| Classe ou interface | Tipo | Responsabilidade | Conceito de POO | Módulo |
| --- | --- | --- | --- | --- |
| `Usuario` | Entidade | Conta, apelido, avatar, meta de foco; `#senhaHash` privado | Encapsulamento | M1 |
| `Relogio` | Interface | `agora()`; `RelogioSistema`, `RelogioFalso` (testes), `RelogioAcelerado` (demo) | Polimorfismo, injeção de dependência | M1 |
| `Repositorio<T>` | Interface genérica | `buscarPorId`, `salvar`, `remover`; versões SQL e em memória | Genéricos, inversão de dependência | M1 |
| `EventoDeDominio`, `BarramentoDeEventos` | Classe abstrata, classe | Entregam `DiaVirou`, `PausaIgnorada`, `FocoConcluido`, `DiaCumprido` e `MissaoConcluida` a quem assina | Observer | M1 |
| `Aplicativo`, `SessaoDeUso` | Entidades | Catálogo; início, fim e `minutosNoDia(dia)` | — | M1 |
| `Estatisticas` | Objeto de valor | Foco por dia, uso por app, variação semanal; calculado, nunca gravado | Imutabilidade | M1 |
| `Alarme`, `DetectorDeHorarioDePico` | Entidade, classe | Alarme de um app num horário; o detector lê 7 dias de uso e sugere alarmes | Encapsulamento | M1 |
| `JanelaHorario` | Objeto de valor | `contem(instante)`, inclusive cruzando a meia-noite | Encapsulamento | M2 |
| `PerfilDeBloqueio` | Entidade | Apps, dias, janela, ativo; `cobre(app, instante)` e `pausar(minutos, agora)` | Composição | M2 |
| `Bloqueador` | Interface | `avaliar(usuarioId, app, instante)` → `DecisaoDeBloqueio` | Interface, polimorfismo | M2 |
| `BloqueioPorAgenda`, `BloqueadorComposto` | Classes | Regra do perfil agendado; junção de vários bloqueadores com a prioridade da RN07 | Polimorfismo, Composite | M2 |
| `PoliticaDeDesbloqueio` | Interface | `podeDesbloquear(tentativa, agora)`; `PausaConsciente` (10 s) | Strategy | M2 |
| `LimiteDiario` | Entidade | `status(minutosUsados)` → `OK`, `AVISO` ou `ESTOURADO` | Enum + regra encapsulada | M3 |
| `BloqueioPorLimite`, `BloqueioPorFoco` | Classes | Implementam `Bloqueador` com a meta diária e com a sessão de foco | Mesmo contrato, outro módulo | M3 |
| `SessaoDeFoco`, `ModoDeFoco` | Entidade, classe abstrata | Máquina de estados da RN11; `Pomodoro25`, `Pomodoro50` | Encapsulamento de estado, herança | M3 |
| `Streak` | Objeto de valor | Dias seguidos a partir dos dias cumpridos | Imutabilidade | M3 |
| `Personagem` | Entidade | XP, HP e moedas; `nivel`, `estagio` e `exausto` calculados; só muda por métodos | Encapsulamento | M4 |
| `RegraDeRecompensa` | Interface | Recebe um evento e devolve XP, HP e moedas; `XpPorMinuto`, `BonusDeBloco`, `PerdaDeHp`, `BonusDeStreak`, `RecompensaDeMissao` | Aberto/fechado | M4 |
| `Item`, `Loja`, `Inventario` | Classe abstrata, classes | `ItemCosmetico` (equipável) e `Pocao` (consumível); compra e uso | Herança, polimorfismo | M4 |
| `Missao` | Classe abstrata | Alvo, progresso, prazo e recompensa; `MissaoDeFoco`, `MissaoSemEstourarMeta`, `MissaoSemPausaIgnorada` | Herança, Template Method | M5 |
| `CalculadoraDeDificuldade` | Classe | Ajusta os alvos pela RN19 | Strategy (trocável) | M5 |
| `Conquista` | Classe abstrata | `verificar(contexto)`; uma subclasse por conquista | Herança | M5 |

Dois contratos de leitura evitam que um módulo conheça as tabelas de outro: `ConsultaDeUso` (minutos de uso de um app num dia; o M1 implementa, o M3 usa na meta diária) e `ConsultaDeHistorico` (médias dos últimos 7 dias; o M1 implementa, o M5 usa na dificuldade adaptativa).

**Serviços de aplicação** (orquestram o domínio; recebem repositórios, relógio e barramento pelo construtor)

| Serviço | Faz | Publica ou assina | Módulo |
| --- | --- | --- | --- |
| `ServicoDeAutenticacao` | Cadastro e login (opcional) | — | M1 |

| `AgendadorDiario` | Observa o relógio e avisa a virada do dia | Publica `DiaVirou` | M1 |
| `ServicoDeUsoDeApps` | Abre e fecha apps, perguntando ao `GerenciadorDeBloqueio` | — | M1 |
| `ServicoDeEstatisticas`, `ServicoDeAlarmes` | Agrega uso e foco; sugere e dispara alarmes | — | M1 |
| `GerenciadorDeBloqueio` | Monta o `BloqueadorComposto` e responde "este app pode abrir agora?" | — | M2 |
| `ServicoDePausaConsciente` | Registra tentativas e libera depois de 10 s | Publica `PausaIgnorada` | M2 |
| `ServicoDeFoco` | Inicia, conclui e interrompe sessões | Publica `FocoConcluido`; assina `PausaIgnorada` | M3 |
| `ServicoDeStreak` | Fecha o dia e calcula a streak | Assina `DiaVirou`; publica `DiaCumprido` | M3 |
| `SistemaDeRecompensa` | Aplica as regras de recompensa ao personagem, respeitando o limite de XP | Assina `FocoConcluido`, `PausaIgnorada`, `DiaCumprido`, `MissaoConcluida` | M4 |
| `ServicoDeLoja` | Compra, equipa e usa itens | — | M4 |
| `ServicoDeMissoes` | Sorteia missões, acompanha o progresso e paga | Assina `DiaVirou`, `FocoConcluido`, `PausaIgnorada`, `DiaCumprido`; publica `MissaoConcluida` | M5 |
| `ServicoDeConquistas` | Verifica e concede conquistas | Assina todos | M5 |

## Arquitetura e stack

Monorepo com três partes: `backend` (API REST + SQLite), `frontend` (demonstração web em React/Vite) e `mobile` (app React Native/Expo focado em Android, com módulo Kotlin local). Os clientes mantêm tipos de transporte em suas pastas; as regras ficam no backend e não dependem de Express nem SQL no domínio.

| Camada | Recomendação | Alternativa | Decisão |
| --- | --- | --- | --- |
| Linguagem | TypeScript com `strict: true` em tudo | — | Fechada |
| Runtime | Node.js 22.13+ (requisito do Expo SDK usado pelo app móvel) | Node.js 24+ | Fase 6 |
| HTTP | Express | Fastify | D04 |
| Banco | SQLite (`better-sqlite3`), SQL escrito à mão nos repositórios | PostgreSQL via Docker (`pg`) | D02 |
| Senha e token | `bcryptjs` (JavaScript puro, sem compilar no Windows) + `jsonwebtoken` | — | Fechada |
| Validação de entrada | `zod` nos controllers | Validação manual | Fechada |
| Testes | Vitest + `supertest` para a API | Jest | Fechada |
| Frontend | React + Vite | TypeScript puro + Vite | D03 |
| App móvel | React Native + Expo development build | Android nativo separado | Fase 6 |
| Serviço Android | Módulo local Expo com Kotlin, `UsageStatsManager`, `AccessibilityService` | App web não pode fazer bloqueio real | Fase 6 |
| Gráficos | Recharts | Chart.js | Fechada |
| Qualidade | ESLint + Prettier | — | Fechada |
| CI | GitHub Actions: lint + testes a cada push e PR | — | Fechada |

SQL escrito à mão (sem ORM) deixa visível o "+ SQL" pedido na disciplina e mantém os repositórios como classes simples que implementam `Repositorio<T>`.

```text
focoquest/
├─ backend/
│  └─ src/                 # domínio, serviços, rotas Express, migrations e seed
├─ frontend/
│  └─ src/                 # celular web simulado para demonstração
└─ mobile/
   ├─ App.tsx              # abas Android: início, bloqueios, foco, RPG e uso
   ├─ src/api.ts           # cliente HTTP para o backend
   ├─ plugins/             # adiciona o serviço ao AndroidManifest
   └─ modules/focoquest-blocker/ # módulo Expo local com o serviço Kotlin
```

O `main.ts` é o único lugar que escolhe implementações concretas (SQL ou memória, relógio real ou acelerado). Mostrá-lo no tour explica injeção de dependência em um minuto.

O repositório já existe no GitHub (Victoriasemc1/App\_Controle\_Uso\_Celular). Não deu para conferir o que há nele; se já houver código, a equipe decide em D12 se adapta a estrutura acima ou migra o que existe.

## Modelo de dados (SQL)

São 17 tabelas em SQLite, uma delas opcional. Cada migration pertence a um módulo e usa a faixa de números dele (M1 001–009, M2 010–019, M3 020–029, M4 030–039, M5 040–049), então ninguém edita arquivo de outro membro. XP, HP, moedas, nível, streak e estatísticas são calculados a partir dos registros, nunca guardados como contador solto.

```sql
-- Conexão: PRAGMA foreign_keys = ON;  Datas em ISO 8601 (UTC), dia local calculado no domínio (RN02)

-- 001_base.sql (M1)
CREATE TABLE usuarios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  apelido       TEXT    NOT NULL,
  senha_hash    TEXT    NOT NULL,
  meta_foco_min INTEGER NOT NULL DEFAULT 50,
  avatar        TEXT    NOT NULL DEFAULT 'padrao',
  criado_em     TEXT    NOT NULL
);
CREATE TABLE aplicativos (              -- catálogo fixo (D13)
  id        TEXT PRIMARY KEY,           -- 'instagram'
  nome      TEXT NOT NULL,
  icone     TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('DISTRACAO','PRODUTIVIDADE','ESSENCIAL'))
);
CREATE TABLE sessoes_uso (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id     TEXT    NOT NULL REFERENCES aplicativos(id),
  inicio     TEXT    NOT NULL,
  fim        TEXT                       -- NULL = aberta
);
CREATE UNIQUE INDEX uma_sessao_uso_aberta ON sessoes_uso(usuario_id) WHERE fim IS NULL;  -- RN02
CREATE TABLE alarmes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id         TEXT    NOT NULL REFERENCES aplicativos(id),
  horario        TEXT    NOT NULL,      -- 'HH:MM'
  ativo          INTEGER NOT NULL DEFAULT 1,
  ultimo_disparo TEXT,
  UNIQUE (usuario_id, app_id)           -- RN04: um alarme por app
);

-- 010_bloqueio.sql (M2)
CREATE TABLE perfis_bloqueio (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome        TEXT    NOT NULL,
  inicio      TEXT    NOT NULL,         -- 'HH:MM'
  fim         TEXT    NOT NULL,         -- fim < inicio = cruza a meia-noite
  dias_semana TEXT    NOT NULL,         -- '1,2,3,4,5' (0 = domingo)
  ativo       INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE perfil_bloqueio_apps (
  perfil_id INTEGER NOT NULL REFERENCES perfis_bloqueio(id) ON DELETE CASCADE,
  app_id    TEXT    NOT NULL REFERENCES aplicativos(id),
  PRIMARY KEY (perfil_id, app_id)
);
CREATE TABLE pausas_bloqueio (          -- RN06
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  perfil_id INTEGER NOT NULL REFERENCES perfis_bloqueio(id) ON DELETE CASCADE,
  inicio    TEXT    NOT NULL,
  fim       TEXT    NOT NULL
);
CREATE TABLE tentativas_bloqueadas (    -- RN08
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id       TEXT    NOT NULL REFERENCES aplicativos(id),
  motivo       TEXT    NOT NULL CHECK (motivo IN ('FOCO','AGENDA','META')),
  ocorrida_em  TEXT    NOT NULL,
  ignorada_em  TEXT,
  liberado_ate TEXT
);

-- 020_metas.sql (M3)
CREATE TABLE limites_diarios (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id     TEXT    NOT NULL REFERENCES aplicativos(id),
  minutos    INTEGER NOT NULL CHECK (minutos > 0),
  PRIMARY KEY (usuario_id, app_id)
);
CREATE TABLE sessoes_foco (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  modo         TEXT    NOT NULL CHECK (modo IN ('POMODORO_25','POMODORO_50')),
  estado       TEXT    NOT NULL CHECK (estado IN ('FOCO','PAUSA','CONCLUIDA','INTERROMPIDA')),
  inicio       TEXT    NOT NULL,
  encerrada_em TEXT,
  minutos_foco INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX uma_sessao_foco_ativa ON sessoes_foco(usuario_id) WHERE estado IN ('FOCO','PAUSA');  -- RN11
CREATE TABLE dias_cumpridos (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dia        TEXT    NOT NULL,          -- 'YYYY-MM-DD' local
  PRIMARY KEY (usuario_id, dia)
);
CREATE TABLE amizades (                 -- opcional (RN13)
  usuario_a INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  usuario_b INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  desde     TEXT    NOT NULL,
  PRIMARY KEY (usuario_a, usuario_b),
  CHECK (usuario_a < usuario_b)
);

-- 030_personagem.sql (M4)
CREATE TABLE lancamentos_personagem (   -- XP, HP e moedas = SUM(valor) por tipo
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo        TEXT    NOT NULL CHECK (tipo IN ('XP','HP','MOEDA')),
  valor       INTEGER NOT NULL,         -- já o efetivo, depois dos limites (RN14, RN16)
  motivo      TEXT    NOT NULL,         -- 'FOCO', 'PAUSA_IGNORADA', 'STREAK', 'MISSAO', 'COMPRA', 'POCAO'
  ocorrido_em TEXT    NOT NULL
);
CREATE TABLE itens (                    -- catálogo da loja no seed (D21)
  id     TEXT    PRIMARY KEY,
  nome   TEXT    NOT NULL,
  tipo   TEXT    NOT NULL CHECK (tipo IN ('COSMETICO','POCAO')),
  espaco TEXT,                          -- 'CABECA', 'ARMA', 'CAPA'; NULL na poção
  preco  INTEGER NOT NULL CHECK (preco > 0)
);
CREATE TABLE inventario (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  item_id    TEXT    NOT NULL REFERENCES itens(id),
  quantidade INTEGER NOT NULL DEFAULT 1 CHECK (quantidade >= 0),
  equipado   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (usuario_id, item_id)
);

-- 040_missoes.sql (M5)
CREATE TABLE missoes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id        INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  periodo           TEXT    NOT NULL CHECK (periodo IN ('DIARIA','SEMANAL')),
  tipo              TEXT    NOT NULL,   -- 'MINUTOS_FOCO', 'DIAS_SEM_ESTOURAR', 'SEM_PAUSA_IGNORADA'
  alvo              INTEGER NOT NULL CHECK (alvo > 0),
  progresso         INTEGER NOT NULL DEFAULT 0,
  recompensa_xp     INTEGER NOT NULL,
  recompensa_moedas INTEGER NOT NULL,
  inicio            TEXT    NOT NULL,
  fim               TEXT    NOT NULL,
  estado            TEXT    NOT NULL CHECK (estado IN ('ATIVA','CONCLUIDA','EXPIRADA'))
);
CREATE TABLE conquistas_usuario (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  codigo     TEXT    NOT NULL,
  obtida_em  TEXT    NOT NULL,
  PRIMARY KEY (usuario_id, codigo)      -- RN20: uma vez só
);
```

Os índices únicos parciais e as restrições `UNIQUE` e `CHECK` fazem o banco garantir parte das regras (RN02, RN04, RN11, RN20) mesmo se um serviço falhar; vale citar isso na apresentação.

## API REST

São 42 rotas JSON; os tipos de entrada e saída de cada uma ficam em `shared/` e são congelados no dia 13/11. Enquanto o login for opcional (D16), as rotas usam o usuário do seed; com login, todas menos `/auth/*` exigem `Authorization: Bearer <token>`. Erros seguem um único formato: `{ "erro": "CODIGO", "mensagem": "texto para o usuário" }`.

| Rota | Faz | Respostas principais | RN | Módulo |
| --- | --- | --- | --- | --- |
| `POST /auth/cadastro` | Cria conta (opcional) | 201; 409 `EMAIL_EM_USO` | RN01 | M1 |
| `POST /auth/login` | Devolve token (opcional) | 200; 401 `CREDENCIAIS_INVALIDAS` | RN01 | M1 |
| `GET /me` | Dados da conta | 200 | — | M1 |
| `PATCH /me` | Altera apelido, avatar, meta de foco | 200; 400 | — | M1 |
| `GET /demo/relogio` | Hora simulada e fator de aceleração | 200; 404 fora do modo demo | RN02 | M1 |
| `POST /demo/relogio/avancar` | Avança N minutos | 200 | — | M1 |
| `GET /apps` | Catálogo + situação de cada app agora (inclui pacote Android quando vinculado, bloqueado, motivo, aviso e minutos restantes) | 200 | RN07 | M1 |
| `POST /apps/android/register` | Vincula um app instalado com `{nome, pacoteAndroid, categoria}` | 201; 400 pacote/categoria inválidos | Fase 6 | M1 |
| `POST /apps/:appId/abrir` | Abre o app | 200 `{sessaoUsoId, minutosRestantes, aviso}`; 423 `{motivo, tentativaId}` | RN02, RN07 | M1 |
| `POST /usos/:id/fechar` | Fecha a sessão de uso | 204 | RN02 | M1 |
| `GET /estatisticas/semana?semanasAtras=0` | Foco por dia (7 posições) + variação % | 200 | RN03 | M1 |
| `GET /estatisticas/apps?periodo=hoje` | Minutos por app (`hoje` ou `semana`) | 200 | RN03 | M1 |
| `GET /alarmes/sugestoes` | Apps e horários de pico candidatos | 200 | RN04 | M1 |
| `GET /alarmes` | Alarmes do usuário | 200 | RN04 | M1 |
| `POST /alarmes` | Cria alarme (de uma sugestão ou manual) | 201; 409 `ALARME_EXISTENTE` | RN04 | M1 |
| `PATCH /alarmes/:id` | Muda horário ou desliga | 200 | RN04 | M1 |
| `DELETE /alarmes/:id` | Remove | 204 | — | M1 |
| `GET /perfis-bloqueio` | Lista perfis | 200 | RN05 | M2 |
| `POST /perfis-bloqueio` | Cria perfil | 201; 400 horário inválido | RN05 | M2 |
| `PUT /perfis-bloqueio/:id` | Edita perfil | 200; 404 | RN05 | M2 |
| `PATCH /perfis-bloqueio/:id/ativo` | Liga ou desliga | 200 | RN05 | M2 |
| `DELETE /perfis-bloqueio/:id` | Remove | 204 | — | M2 |
| `POST /perfis-bloqueio/:id/pausar` | Pausa por `{minutos}` | 200 `{ate}`; 422 `LIMITE_DE_PAUSAS` | RN06 | M2 |
| `POST /tentativas/:id/ignorar` | Ignora a pausa consciente | 200 `{liberadoAte}`; 422 `PAUSA_INCOMPLETA` | RN08 | M2 |
| `GET /limites` | Metas e uso de hoje por app | 200 | RN09 | M3 |
| `PUT /limites/:appId` | Define a meta em minutos | 200; 400 | RN09 | M3 |
| `DELETE /limites/:appId` | Remove a meta | 204 | — | M3 |
| `POST /foco` | Inicia sessão `{modo}` | 201; 409 `SESSAO_ATIVA` | RN11 | M3 |
| `GET /foco/atual` | Sessão em andamento | 200; 204 sem sessão | RN11 | M3 |
| `POST /foco/:id/concluir-bloco` | Fecha o bloco (o servidor confere o tempo) | 200; 422 `FOCO_EM_ANDAMENTO` | RN11 | M3 |
| `POST /foco/:id/interromper` | Desiste da sessão | 200 | RN11 | M3 |
| `POST /foco/:id/encerrar-pausa` | Termina ou pula a pausa | 200 | RN11 | M3 |
| `GET /streak` | Streak atual, melhor streak, situação de hoje | 200 | RN10 | M3 |
| `GET` e `POST /amigos` | Amigos e streak conjunta (opcional) | 200; 201 | RN13 | M3 |
| `GET /personagem` | XP, nível, estágio, HP, moedas, XP ganho hoje, exausto | 200 | RN14–RN16 | M4 |
| `GET /loja/itens` | Catálogo com preços | 200 | RN17 | M4 |
| `POST /loja/comprar` | Compra `{itemId}` | 200; 422 `SALDO_INSUFICIENTE` | RN17 | M4 |
| `GET /inventario` | Itens do usuário | 200 | RN17 | M4 |
| `POST /inventario/:itemId/equipar` | Equipa um cosmético | 200; 422 | RN17 | M4 |
| `POST /inventario/:itemId/usar` | Usa uma poção | 200; 422 `SEM_ITEM` | RN16, RN17 | M4 |
| `GET /missoes` | Missões diárias e semanais com progresso | 200 | RN18, RN19 | M5 |
| `GET /conquistas` | Todas, marcando as obtidas | 200 | RN20 | M5 |

Códigos HTTP: 400 entrada inválida, 401 sem token, 404 não encontrado, 409 conflito de estado, 422 regra de negócio violada, 423 app bloqueado. As rotas `/demo/*` só existem quando o servidor sobe com `DEMO=true`.

## Frontend: telas e fluxos

O front-end web é uma moldura de celular (cerca de 390 × 844 px) centralizada na página, em tema escuro com cinco abas, usada para apresentação e simulação. O app Android de produção de escopo é o cliente `mobile/`: cinco abas consomem a API; Bloqueios vincula apps instalados, configura permissões, perfis e metas; Foco controla o Pomodoro; RPG exibe personagem, missões, loja e conquistas; Uso combina sessões da API e estatísticas nativas do Android.

| Tela | O que mostra | Ações | Responsável |
| --- | --- | --- | --- |
| Login e cadastro (opcional) | Formulários de entrar e criar conta | Cadastrar, entrar | M1 |
| Principal: celular simulado | Hora, streak, HP e XP do personagem, grade de apps com cadeado ou selo de aviso, banner de alarme quando chega um horário de pico | Abrir app, iniciar foco | M1 (grade e alarme), M3 (streak), M4 (card do personagem) |
| App aberto | Tela do app fictício com cronômetro de uso e tempo restante da meta | Fechar app | M1 |
| Pausa consciente | Motivo do bloqueio, círculo de respiração de 10 s | Voltar; "Abrir mesmo assim (−10 HP)" liberado após 10 s | M2 |
| Tempo de foco | Escolha do modo, timer circular, apps bloqueados no momento | Iniciar, desistir, pular pausa | M3 |
| Bloqueios (era "Tela bloqueio") | Perfis agendados com interruptor e botão de pausar; metas diárias por app com barra de uso | Criar e editar perfil, pausar por 5, 15 ou 30 min, definir meta | M2 (perfis), M3 (metas) |
| Estatísticas | Barras de foco nos 7 dias, variação contra a semana anterior, ranking de uso, horários de pico com sugestões de alarme | Trocar semana, aceitar ou recusar alarme | M1 |
| RPG | Personagem no estágio atual, HP, XP e nível; missões do dia e da semana; conquistas; loja e inventário | Comprar, equipar, usar poção | M4 (personagem e loja), M5 (missões e conquistas) |
| Perfil (opcional) | Avatar, apelido, som, troca de senha | Editar | A definir (D15) |
| Barra de demo | Hora simulada | +5 min, +1 h, +1 dia | M1 |

| Cor | Uso |
| --- | --- |
| `#121212` | Fundo da página, fora do celular |
| `#1E1E2A` | Fundo das telas do celular |
| `#2C2C3E` | Cartões, campos, barra de navegação |
| `#BB86FC` | Destaque: botões principais, barra de XP, aba ativa |
| `#E8E6F0` | Texto |

A paleta não tem cores de estado. Proposta para aviso, bloqueio e sucesso: `#FFB74D`, `#CF6679` e `#03DAC6` (confirmar junto com D08). As cores e espaçamentos ficam num único arquivo `tema.ts` do M1, que todos importam.

### Esboços das telas

Seis esboços originais mostram o layout pretendido com a paleta da equipe. Os números são dados de exemplo coerentes entre si e com as regras (Estudo bloqueia até 12:00, streak 3, nível 4 com 820 XP); servem de ponto de partida para cada dono de tela, não de especificação pixel a pixel.

[embedded content: esboços · Principal, Pausa consciente e Tempo de foco]

**Animação da pausa consciente.** A tela de bloqueio conta 10 s com um ciclo de respiração e só então libera o botão de abrir (RN08). A divisão em inspirar 4 s, segurar 2 s e expirar 4 s é uma sugestão para o M3.

[image: Quatro quadros da pausa consciente: inspire, segure, expire e botões liberados aos 10 s]

[embedded content: esboços · Bloqueios, Estatísticas e RPG]

Os apps aparecem com iniciais em vez de logotipos: ícones genéricos evitam problemas de marca e deixam claro que são fictícios (D13). O personagem é só um marcador de lugar até a equipe decidir o visual em D08.

**Proposta de visual do personagem (D08).** Três sprites originais em pixel art, um por estágio, com o XP total que cada estágio exige pela RN15. Podem entrar no app como estão ou servir de base para a equipe redesenhar.

[image: Personagem nos estágios Aprendiz, Guerreiro e Mestre, com o XP de cada um]

### Referências visuais

Sete referências cobrem cada tela do sistema; os links levam às páginas oficiais, onde estão as capturas de tela. Os prints não foram colados aqui porque são imagens de terceiros; cada dono de tela deve abrir as referências do seu módulo antes de desenhar.

| Referência | O que observar | Módulo | Links |
| --- | --- | --- | --- |
| Forest | Recompensa visual que cresce enquanto a pessoa fica longe do celular e murcha se ela sai antes da hora; conquistas por marcos de foco | M3, M4 | [App Store](https://apps.apple.com/au/app/forest-focus-for-productivity/id866450515) |
| one sec | Pausa com exercício de respiração antes de abrir apps escolhidos | M2 | [App Store](https://apps.apple.com/app/one-sec-delay-distracting-apps/id1532875441) · [tipos de pausa](https://tutorials.one-sec.app/en/articles/3310978) |
| Opal | Sessões agendadas (Sono, Trabalho, Estudo), limites diários por app e telas de bloqueio com frases a cada tentativa | M2, M3 | [App Store](https://apps.apple.com/us/app/1497465230) · [o que é o Opal](https://www.opal.so/help/what-is-opal) |
| Habitica | Personagem em pixel art que ganha XP com bons hábitos, perde vida com os maus e compra equipamentos com ouro: base direta para HP e loja | M4, M5 | [App Store](https://apps.apple.com/za/app/id994882113) · [galeria de telas](https://screensdesign.com/showcase/habitica-gamified-taskmanager) |
| Bem-estar digital (Android) | Painel de uso por app e timers diários; quando o limite acaba, o ícone fica cinza até a meia-noite, igual à RN09 | M1, M3 | [Ajuda do Google](https://support.google.com/android/answer/9346420) · [guia com prints](https://www.online-tech-tips.com/android-digital-wellbeing-guide/) |
| Material Design, tema escuro | A paleta da equipe é a do tema escuro do Material: `#121212` é a superfície recomendada, e `#BB86FC`, `#03DAC6` e `#CF6679` são os valores padrão desse tema | M1 (`tema.ts`), D08 | [Diretrizes](https://m2.material.io/design/color/dark-theme) |
| Dribbble | Timers circulares e telas de Pomodoro em modo escuro, para a tela de tempo de foco | M3 | [PomoFlow](https://dribbble.com/shots/21788406-PomoFlow-Time-Management-and-Productivity-Mobile-App) · [Workaid](https://dribbble.com/shots/22490809-Workaid-Zero-Clutter-Productivity-Timer) |

O Opal bloqueia apps usando APIs nativas de Tempo de Uso da Apple. Isso demonstra que o bloqueio real depende de APIs do sistema: nesta fase, o FocoQuest implementa o caminho Android com Expo e Kotlin; iOS segue fora do escopo.

## Fase subsequente 6 — aplicativo Android nativo

Esta fase foi incorporada ao escopo depois do MVP web e está em implementação no diretório `mobile/`. O alvo é Android: Expo fornece a aplicação React Native e um módulo local Expo (`mobile/modules/focoquest-blocker`) declara os serviços Android em Kotlin. A API TypeScript continua decidindo as regras, portanto perfis, limites, foco, tentativas e recompensas mantêm as regras já especificadas.

| Entrega | Implementação | Critério de aceite |
| --- | --- | --- |
| Apps instalados | Consulta das atividades lançadoras pelo `PackageManager`; associação de pacote Android a um app do catálogo | A pessoa encontra um app instalado e o vincula a uma categoria no FocoQuest |
| Permissão de tempo de uso | `UsageStatsManager` e atalho para as Configurações de Acesso de uso | A tela de uso mostra o tempo diário por pacote depois da autorização explícita |
| Bloqueio real em segundo plano | `AccessibilityService` recebe mudanças de app em primeiro plano e chama `POST /apps/:appId/abrir` | Um app bloqueado pelas regras recebe sobreposição nativa; um app permitido gera sessão de uso na API |
| Pausa consciente | Sobreposição acessível com motivo, retorno à tela inicial e liberação após 10 segundos | Ignorar a pausa chama `/tentativas/:id/ignorar`, libera por 5 minutos e registra a interrupção do foco |
| Build e autorização | Development build Expo, sem depender do Expo Go | A pessoa ativa Acesso de uso e o serviço de Acessibilidade nas Configurações do Android |

O serviço processa os eventos em fila fora da thread visual. Se a API estiver indisponível, deixa o app seguir para não prender a navegação do Android; a imposição de regras depende da conectividade com o backend. O módulo de Acessibilidade recebe apenas o pacote do app em primeiro plano e não solicita leitura do conteúdo das janelas. A lista de pacotes usa consultas a atividades `MAIN`/`LAUNCHER`, sem pedir visibilidade irrestrita de todos os pacotes. Em builds distribuídos, a API deve usar HTTPS; o tráfego HTTP claro do projeto serve apenas ao desenvolvimento local.

O iOS não faz parte desta fase. Uma versão para iOS exigirá a API Screen Time da Apple e os respectivos entitlements/autorização; não se promete paridade com o bloqueio Android.

## Testes automatizados

Meta: pelo menos 60 testes, 80% de cobertura no domínio e CI vermelho bloqueando merge. A maior parte são testes unitários do domínio, que rodam em milissegundos porque o relógio é falso e não há banco.

- **Domínio** (maioria): entidades e regras, com `RelogioFalso`.
- **Serviços**: repositórios em memória, barramento de eventos real, `RelogioFalso`.
- **API** (um ou dois por rota crítica): `supertest` com SQLite `:memory:` e as migrations aplicadas.

| Módulo | Mínimo | Casos obrigatórios |
| --- | --- | --- |
| M1 Lucas | 12 | Abrir B fecha A; sessão que cruza a meia-noite é dividida; semana com 2 dias de dados → 7 posições; variação sem base → vazia; app aberto na faixa das 21h em 4 de 7 dias vira sugestão e em 3 de 7 não; segundo alarme do mesmo app recusado; alarme toca uma vez por dia; `RelogioAcelerado` avança no fator configurado |
| M2 Rafael | 12 | Janela 23:00–07:00 contém 02:00 e não contém 12:00; 07:00 já está fora; perfil inativo nunca bloqueia; perfil de segunda bloqueia terça 02:00; pausa de 15 min libera e volta a bloquear no minuto 15; 4ª pausa recusada; pausa não libera foco nem meta; prioridade do composto; `ESSENCIAL` nunca bloqueado; ignorar com 9 s recusado e com 10 s publica `PausaIgnorada` |
| M3 Vitória | 12 | Meta em 79%, 80% e 100%; meta zera à meia-noite; streak de 3 dias; hoje ainda aberto não quebra; dia com meta estourada zera; bônus limitado a 50; transições de `SessaoDeFoco`; concluir aos 24 min recusado; `PausaIgnorada` durante o foco interrompe; `BloqueioPorFoco` só bloqueia `DISTRACAO` e só em `FOCO` |
| M4 RPG | 12 | Bloco de 25 min → +35 XP; limite de 300 XP corta o excedente; níveis em 999 e 1.000 XP; pausa ignorada → −10 HP; HP nunca abaixo de 0 nem acima de 100; com 0 HP fica Exausto e ganha metade do XP; sai do Exausto com 30 HP; compra sem saldo recusada; poção recupera 30 HP sem passar de 100; dois cosméticos no mesmo espaço não ficam equipados juntos |
| M5 RPG | 12 | Sorteio de 3 diárias à meia-noite e 2 semanais na segunda; progresso por evento; missão paga uma vez só; expira sem pagar; fatores 1,1, 0,9 e 1,0 da dificuldade; alvo respeita mínimo e máximo; conquista concedida uma única vez |

Convenção: cada `describe` começa pelo ID da regra e cada `it` descreve o comportamento em português. Assim o relatório de testes vira uma lista legível das regras de negócio, que dá para mostrar na apresentação.

```ts
describe('RN11 — SessaoDeFoco', () => {
  it('não conclui o bloco antes do tempo', () => {
    const relogio = new RelogioFalso('2026-11-20T13:00:00Z');
    const sessao = SessaoDeFoco.iniciar(1, new Pomodoro25(), relogio.agora());
    relogio.avancarMinutos(24);
    expect(() => sessao.concluirBloco(relogio.agora())).toThrow(FocoEmAndamentoErro);
  });
});
```

## Cronograma e apresentação

São 19 dias em quatro fases, cada uma fechada por um marco que todos precisam bater. O marco que mais importa é o de 13/11: com os contratos congelados, os cinco trabalham em paralelo sem esperar ninguém.

[embedded content: cronograma · 4 fases e 4 marcos até 30/11]

Entre 14 e 26/11 os cinco módulos andam em paralelo; a equipe só para junta nos marcos.

1. **Fundação, 11 a 13/11.** Reunião de início, decisões D01–D04, D09, D12 e D15, repositório, CI, esqueleto das pastas, contratos em `shared/`, interfaces comuns e migration base. Marco 13/11: contratos v1 congelados; mudança depois só por PR aprovado por quem consome.
2. **Módulos isolados, 14 a 20/11.** Cada membro faz domínio + testes + serviço com repositório em memória + telas sobre o mock. Marco 20/11 (feriado da Consciência Negra, pode virar dia de trabalho remoto): testes verdes e telas navegáveis no mock; decidir os extras (D14).
3. **Integração, 21 a 26/11.** Repositórios SQL, rotas HTTP, troca do mock pela API real, extras escolhidos. Marco 26/11: congelamento; MVP rodando de ponta a ponta.
4. **Polimento e ensaio, 27 a 29/11.** Correções, seed da demo, README, slides, gravação de um vídeo da demo como plano B e ensaio cronometrado no dia 29.
5. **Apresentação, 30/11.**

6. **Fase subsequente — Android nativo, a partir de 01/12.** Criar o app Expo e o módulo local Kotlin; associar apps instalados ao catálogo; solicitar Acesso de uso e Acessibilidade com explicação visível; encaminhar as aberturas reais à API; cobrir bloqueios com a pausa consciente; validar o fluxo em um development build Android. Esta fase já está registrada no escopo e sua implementação está no diretório `mobile/`. Uma adaptação para iOS fica para outra fase.

Atividade semanal no GitHub: cada membro faz commits em pelo menos 3 dias por semana e abre ao menos 2 PRs por semana, sempre na própria branch.

**Roteiro da apresentação** (duração a confirmar em D11; plano para cerca de 15 min, cada dono fala do próprio módulo)

1. Problema e proposta, 1 min.
2. Demo, 6 min, com o usuário do seed e o relógio de demo: tela principal com streak, HP e nível → tentar abrir o Instagram durante o perfil "Estudo" → pausa consciente de 10 s → ignorar e ver o HP cair → iniciar um Pomodoro 25 e avançar 25 min → XP sobe e uma missão é concluída → comprar uma poção na loja → estatísticas da semana com a sugestão de alarme.
3. Tour pelo código, 6 min, cada pessoa no próprio módulo:
   1. Rafael: interface `Bloqueador`, `BloqueadorComposto` e a pausa consciente como Strategy.
   2. Vitória: `BloqueioPorLimite` e `BloqueioPorFoco` plugados no mesmo contrato, estados da `SessaoDeFoco`, streak.
   3. Lucas: `Repositorio<T>` com duas implementações, injeção de dependência no `main.ts`, detector de horário de pico.
   4. RPG, personagem e loja: `Personagem` encapsulado, regras de recompensa, hierarquia de `Item`.
   5. RPG, missões: `Missao` com Template Method, dificuldade adaptativa, eventos e Observer.
4. Testes, 2 min: `npm test` ao vivo, relatório por regra e o CI no GitHub.

## Decisões pendentes

São 23 decisões. Sete vencem amanhã (12/11) porque travam o esqueleto do projeto, e as regras do RPG precisam fechar até 13/11, junto com os contratos. A coluna Recomendação é o padrão a seguir se a equipe não discutir a tempo.

| ID | Decisão | Opções | Recomendação | Prazo | Status |
| --- | --- | --- | --- | --- | --- |
| D01 | Bloqueio real ou simulado | Celular simulado no navegador; Android nativo com Expo/Kotlin; extensão do Chrome | Mantém o simulador web e adiciona bloqueio nativo Android na fase subsequente 6; API decide as regras | Nov 12, 2026 | Atualizada na fase 6 |
| D02 | Banco de dados | SQLite; PostgreSQL | SQLite: nada para instalar além do `npm install` | Nov 12, 2026 | Aberta |
| D03 | Tecnologia do frontend | React + Vite; TypeScript puro | React | Nov 12, 2026 | Aberta |
| D04 | Framework HTTP | Express; Fastify | Express | Nov 12, 2026 | Aberta |
| D05 | Nome do produto | FocoQuest; outro | Equipe escolhe | Nov 13, 2026 | Aberta |
| D06 | Valores gerais (pausa, metas, XP por minuto, níveis) | Os das RN | Manter e ajustar depois do primeiro uso real | Nov 13, 2026 | Aberta |
| D07 | Tarefas entram? | — | Cortadas pela equipe na decisão final | Nov 13, 2026 | Decidida |
| D08 | Visual do personagem e cores de estado | Sprites em pixel art; SVG simples; emoji | Os sprites da seção Frontend + as 3 cores propostas | Nov 18, 2026 | Aberta |
| D09 | Fuso e virada do dia | America/Sao\_Paulo às 00:00; UTC | America/Sao\_Paulo | Nov 12, 2026 | Aberta |
| D10 | Relógio acelerado na demo | Sim; não | Sim, com fator ajustável e botões de avançar | Nov 13, 2026 | Aberta |
| D11 | Duração da apresentação e ordem de fala | Confirmar com o professor | Perguntar ainda nesta semana | Nov 20, 2026 | Aberta |
| D12 | O que fazer com o repositório atual | Adaptar o que existe; recomeçar com a estrutura proposta | Depende do que já está lá | Nov 12, 2026 | Aberta |
| D13 | Catálogo de apps fictícios | Cerca de 10 apps com categoria e ícone genérico | Instagram, TikTok, YouTube, X e um jogo (distração); Notion, Kindle e Anki (produtividade); Telefone e Mensagens (essenciais) | Nov 13, 2026 | Aberta |
| D14 | O que cortar se houver atraso | Opcionais e recursos mais caros | Nesta ordem: streak com amigos, perfil, login, dificuldade adaptativa, loja, alarmes | Nov 20, 2026 | Aberta |
| D15 | Donos das partes sem nome e divisão do RPG | Plataforma, uso e estatísticas; tempo de foco; perfil; quem do RPG fica com M4 e com M5 | Lucas com plataforma, uso e estatísticas; Vitória com o tempo de foco; Maciel e Vinicius escolhem entre M4 e M5 | Nov 12, 2026 | Aberta |
| D16 | Login no MVP | Usuário fixo do seed; login simples | Usuário do seed; login só se sobrar tempo | Nov 13, 2026 | Aberta |
| D17 | O que conta como dia cumprido na streak | Só metas por app; metas + minutos de foco | Só metas por app, como a equipe descreveu | Nov 13, 2026 | Aberta |
| D18 | Efeito do HP zerado | Exausto (metade do XP até 30 HP); perder XP; só visual | Exausto | Nov 13, 2026 | Aberta |
| D19 | Limite diário de XP | 300 XP; outro valor; bônus contam ou não | 300 XP, contando tudo | Nov 13, 2026 | Aberta |
| D20 | Regras da pausa do bloqueio agendado | Durações, máximo por dia, custo em HP ou não | 5, 15 ou 30 min; 3 por dia; sem custo | Nov 13, 2026 | Aberta |
| D21 | Itens e preços da loja | Cosméticos, poção, congelar streak | 6 cosméticos e a poção, de 30 a 150 moedas | Nov 18, 2026 | Aberta |
| D22 | Tipos de missão e fórmula da dificuldade | Os da RN18 e RN19; outros | Manter e calibrar com os dados do seed | Nov 18, 2026 | Aberta |
| D23 | Critério do alarme e como ele toca | 4 de 7 dias na mesma faixa de 1 h; outro critério | Esse critério, com banner no celular simulado | Nov 18, 2026 | Aberta |

## Divisão de tarefas

A equipe se dividiu em dois grupos: RPG (Maciel e Vinicius) e bloqueio de tela (Rafael, Lucas e Vitória). Cada pessoa é dona de uma fatia completa (domínio, testes, serviço, SQL, rotas e telas), e as fatias só se tocam por contratos congelados em 13/11. As partes que a lista da equipe não nomeou aparecem como proposta e dependem da D15.

O que mantém a dependência baixa:

- **Contratos primeiro.** Na reunião de 12/11 os cinco escrevem juntos os tipos de `shared/`, as interfaces comuns e os eventos. Depois disso, cada um só implementa o próprio lado.
- **Banco congelado cedo.** As migrations desta especificação entram todas no dia 13; mudança depois é uma nova migration na faixa do dono.
- **Repositórios em memória.** Domínio e serviços de todos rodam e são testados sem banco desde o primeiro dia.
- **Mock da API.** Cada tela funciona com dados falsos até a rota real existir.
- **Eventos em vez de chamadas diretas.** O RPG inteiro reage a eventos; bloqueio, foco e streak não sabem que ele existe.
- **Pastas com dono** (arquivo `CODEOWNERS`): quase nenhum conflito de merge.

| Módulo | Dono | Entrega | Consome de outros módulos | Dublê enquanto espera |
| --- | --- | --- | --- | --- |
| M1 Plataforma, uso e estatísticas | Lucas (alarmes); o resto é proposta da D15 | Base do projeto, celular simulado, registro de uso, estatísticas semanais, alarmes de horário de pico, modo demo, login opcional | `GerenciadorDeBloqueio` (M2) | `BloqueadorFalso` |
| M2 Bloqueio agendado e pausa consciente | Rafael | Perfis Trabalho, Estudo e Sono, pausa temporária, `BloqueadorComposto`, pausa consciente | Nada; recebe os bloqueadores do M3 pelo `main.ts` | — |
| M3 Metas, streaks e foco | Vitória (metas e streaks); tempo de foco é proposta da D15 | Metas por app, streaks, streak com amigos (opcional), tempo de foco | `ConsultaDeUso` e `DiaVirou` (M1), `PausaIgnorada` (M2) | `ConsultaDeUsoFalsa`, eventos publicados no teste |
| M4 RPG: personagem e loja | Maciel ou Vinicius (D15) | XP com limite diário, nível, HP, moedas, loja e inventário, tela RPG | Eventos de M2, M3 e M5 | Eventos publicados no teste |
| M5 RPG: missões e conquistas | Maciel ou Vinicius (D15) | Missões diárias e semanais, dificuldade adaptativa, conquistas | Eventos de M1, M2 e M3; `ConsultaDeHistorico` (M1) | Eventos publicados no teste, `ConsultaDeHistoricoFalsa` |

Revisão de PRs com resposta em até 24 h: Rafael revisa Lucas, Lucas revisa Vitória, Vitória revisa Rafael, e Maciel e Vinicius revisam um ao outro. Uma vez por semana, cada grupo revisa um PR do outro.

**Todos juntos, até 13/11**

- [ ] Fechar as decisões que vencem em 12/11, principalmente a D15
- [ ] Tipos de entrada e saída de todas as rotas em `shared/`
- [ ] Interfaces `Bloqueador`, `DecisaoDeBloqueio`, `ConsultaDeUso`, `ConsultaDeHistorico`, `PoliticaDeDesbloqueio`, `Relogio`, `Repositorio<T>`
- [ ] Eventos `DiaVirou`, `PausaIgnorada`, `FocoConcluido`, `DiaCumprido` e `MissaoConcluida`, com seus campos

**M1 Lucas: plataforma, uso e estatísticas**

- [ ] Monorepo com TypeScript strict, ESLint, Prettier e Vitest; GitHub Actions; `main` protegida exigindo CI verde e 1 revisão
- [ ] `RelogioSistema`, `RelogioFalso`, `RelogioAcelerado`, `BarramentoDeEventos`, `AgendadorDiario`
- [ ] Conexão SQLite, executor de migrations e as migrations desta especificação (até 13/11)
- [ ] App Express com middleware de erro; frontend com moldura do celular, abas, `tema.ts` e `ApiClient` com mock (até 13/11)
- [ ] `Aplicativo`, `SessaoDeUso` e `ServicoDeUsoDeApps` + testes (RN02); `ConsultaDeUso` para o M3
- [ ] `ServicoDeEstatisticas` com consultas SQL agregadas + testes (RN03); `ConsultaDeHistorico` para o M5
- [ ] `DetectorDeHorarioDePico`, `Alarme` e `ServicoDeAlarmes` + testes (RN04)
- [ ] Telas Principal (grade de apps e banner de alarme), App aberto e Estatísticas; barra de demo
- [ ] `main.ts` ligando todos os módulos, usuário de demo no seed, README; login se a D16 permitir

**M2 Rafael: bloqueio agendado e pausa consciente**

- [ ] `JanelaHorario` com virada da meia-noite + testes (RN05)
- [ ] `PerfilDeBloqueio` com pausa temporária + testes (RN05, RN06)
- [ ] `BloqueioPorAgenda`, `BloqueadorComposto` e `GerenciadorDeBloqueio` + testes de prioridade (RN07)
- [ ] `PausaConsciente` e `ServicoDePausaConsciente`, publicando `PausaIgnorada` + testes (RN08)
- [ ] Repositórios; rotas `/perfis-bloqueio` e `/tentativas` + mock
- [ ] Tela Bloqueios (perfis com botão de pausar) e tela de pausa consciente com respiração
- [ ] Seed: perfis Trabalho, Estudo e Sono do usuário de demo

**M3 Vitória: metas, streaks e foco**

- [ ] `LimiteDiario` e `BloqueioPorLimite` + testes (RN09)
- [ ] `ServicoDeStreak`: assina `DiaVirou`, grava o dia cumprido, publica `DiaCumprido` + testes (RN10)
- [ ] `SessaoDeFoco`, `ModoDeFoco`, `ServicoDeFoco` e `BloqueioPorFoco` + testes (RN11, RN12)
- [ ] Repositórios; rotas `/limites`, `/foco` e `/streak` + mock
- [ ] Tela de tempo de foco, metas na tela Bloqueios e streak na tela Principal
- [ ] Opcional: amizades e streak conjunta (RN13)
- [ ] Seed: metas do usuário de demo e dias cumpridos para a streak

**M4 RPG: personagem e loja (Maciel ou Vinicius)**

- [ ] `Personagem` com XP, nível, estágio, HP, moedas e estado Exausto + testes (RN14 a RN16)
- [ ] As `RegraDeRecompensa` e o `SistemaDeRecompensa` assinando os eventos, com limite diário de XP
- [ ] `Item`, `ItemCosmetico`, `Pocao`, `Loja` e `Inventario` + testes (RN17)
- [ ] Repositórios; rotas `/personagem`, `/loja` e `/inventario` + mock
- [ ] Tela RPG (personagem, HP, loja e inventário) e o card do personagem usado na tela Principal
- [ ] Sprites dos estágios (D08) e catálogo da loja no seed (D21)

**M5 RPG: missões e conquistas (Maciel ou Vinicius)**

- [ ] `Missao` e subclasses, com progresso por evento e pagamento único + testes (RN18)
- [ ] `CalculadoraDeDificuldade` usando `ConsultaDeHistorico` + testes (RN19)
- [ ] `ServicoDeMissoes`: sorteio no `DiaVirou`, publica `MissaoConcluida`
- [ ] `Conquista`, subclasses e `ServicoDeConquistas` + testes (RN20)
- [ ] Repositórios; rotas `/missoes` e `/conquistas` + mock
- [ ] Missões e conquistas na tela RPG
- [ ] Montar os slides; cada dono envia o próprio trecho até 27/11

Prompts para implementar cada módulo com IA, na ordem certa: Prompts de implementação
