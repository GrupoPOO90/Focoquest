# Arquitetura do backend do FocoQuest

Guia para a equipe estudar o código e explicar na apresentação. Tudo aqui é sobre o `backend/`, a parte avaliada. O `frontend/` só conversa com o backend pelas rotas `/api`.

## A ideia em uma frase

Cada **módulo** (M1 a M5) é uma pasta com as próprias classes. Os módulos não se conhecem: eles conversam só por **interfaces** (`comum/interfaces.ts`) e por **eventos** (`comum/eventos.ts`). Quem junta tudo é o `main.ts`.

## As quatro camadas de cada módulo

Dentro de cada pasta, todo arquivo tem um destes papéis:

| Papel | Exemplo | O que faz | Pode usar |
| --- | --- | --- | --- |
| **Rotas** | `m1-uso/rotas.ts` | Lê a requisição HTTP, confere a entrada com `if` e chama o serviço | o serviço |
| **Serviço** | `ServicoDeUsoDeApps.ts` | Coordena um caso de uso: carrega objetos, chama as regras, salva, publica eventos | regras, repositórios, relógio, eventos, interfaces |
| **Classe de regra** | `SessaoDeUso.ts`, `PerfilDeBloqueio.ts` | Guarda o estado e **confere as regras de negócio (RN)** | só TypeScript puro e `comum/` |
| **Repositório** | `RepositorioDeSessoesDeUso.ts` | Escreve o SQL e converte linha do banco ↔ objeto | o banco |

Regra de ouro: **as RN ficam nas classes de regra.** Quando uma regra é violada, a classe lança `new ErroDeDominio('CODIGO', 'mensagem')`, e o `app.ts` transforma o código no status HTTP certo (tabela em `comum/erros.ts`).

## Uma requisição do começo ao fim: abrir um app bloqueado

Cenário: segunda-feira, 09:00. O perfil **Estudo** (08:00–12:00) está ativo e o usuário toca no Instagram.

1. **Frontend** → `POST /api/apps/instagram/abrir`.
2. **`app.ts`** recebe a requisição, coloca `req.usuarioId = 1` (sem login, D16) e passa para as rotas.
3. **`m1-uso/rotas.ts`** chama `servico.abrir(req.usuarioId, 'instagram')`.
4. **`ServicoDeUsoDeApps.abrir`** (M1) busca o app e pergunta ao `Bloqueador` se ele pode abrir. O M1 só conhece a **interface** `Bloqueador`; não sabe quem responde.
5. Quem responde é o objeto montado no `main.ts`:
   - **`BloqueioComLiberacao`** (M2) confere primeiro se o usuário ignorou uma pausa há menos de 5 min (RN08). Não ignorou, então repassa a pergunta.
   - **`BloqueadorComposto`** (M2, Composite) pergunta a cada regra da lista e junta as respostas:
     - `BloqueioPorAgenda` (M2) pergunta ao `PerfilDeBloqueio` "Estudo" se ele cobre o Instagram agora. Sim: `{ bloqueado: true, motivo: 'AGENDA', ate: 12:00 }`.
     - `BloqueioPorLimite` (M3) confere a meta diária: ainda não estourou.
     - `BloqueioPorFoco` (M3) confere se há um Pomodoro em andamento: não há.
   - O composto escolhe o motivo de maior prioridade (FOCO > AGENDA > META) e devolve `AGENDA`.
6. De volta ao **`ServicoDeUsoDeApps`**: como está bloqueado, ele chama `tentativas.registrar(...)`. É a interface `RegistroDeTentativas`, implementada pelo `ServicoDePausaConsciente` (M2), que grava uma `TentativaBloqueada` e devolve o id.
7. O serviço lança `ErroDeDominio('APP_BLOQUEADO', ..., { motivo, tentativaId })`.
8. O tratador de erros do **`app.ts`** vê o código `APP_BLOQUEADO`, procura o status em `comum/erros.ts` (**423**) e responde `{ erro, mensagem, motivo: 'AGENDA', tentativaId }`.
9. O **frontend** mostra a pausa consciente. Depois de 10 s, o usuário toca "Abrir mesmo assim" → `POST /api/tentativas/:id/ignorar`:
   - `TentativaBloqueada.ignorar` pergunta à `PoliticaDeDesbloqueio` (Strategy) se já passaram 10 s. Se não, lança `PAUSA_INCOMPLETA` (422).
   - Se sim, o `ServicoDePausaConsciente` publica o evento **`PausaIgnorada`**, e o barramento entrega na hora a quem assinou (Observer):
     - o **`ServicoDeFoco`** (M3) interrompe o Pomodoro, se houver um em andamento (RN12);
     - o **`SistemaDeRecompensa`** (M4) tira 10 HP (RN16);
     - o **`ServicoDeMissoes`** (M5) faz a missão "não ignorar pausa" falhar;
     - o **`ServicoDeConquistas`** (M5) confere se alguma conquista foi alcançada.
10. O frontend chama `POST /api/apps/instagram/abrir` de novo. Agora o `BloqueioComLiberacao` vê a liberação de 5 min e responde "não bloqueado", e uma `SessaoDeUso` é aberta.

Nenhum módulo importou classe de outro: o M1 falou com o M2 pela interface `Bloqueador`, e o M2 falou com M3, M4 e M5 pelo evento `PausaIgnorada`.

## Os módulos

### `comum/` (base de todos)

- `relogio.ts`: `RelogioSistema` (hora real), `RelogioFalso` (testes) e `RelogioAcelerado` (demo). É o **único** lugar que lê a hora real.
- `datas.ts`: dia e hora locais em São Paulo (`diaLocal`, `inicioDoDia`, `somarDias`, `segundaDaSemana`…). O dia vira às 00:00 local.
- `erros.ts`: `ErroDeDominio` e a tabela código → status HTTP.
- `eventos.ts`: as 5 classes de evento e o `BarramentoDeEventos` (Observer).
- `interfaces.ts`: os contratos entre módulos (`Relogio`, `Bloqueador`, `RegistroDeTentativas`, `ConsultaDeUso`, `ConsultaDeHistorico`, `LeituraDoPersonagem`).
- `banco.ts`: abre o SQLite e aplica as migrations.
- `inicioDaDemo.ts`: lê `DEMO_INICIO`, o instante em que a demo começa.
- `rotasDemo.ts`: rotas para ver e adiantar o relógio da demo.

### M1 — Uso, estatísticas e alarmes (Lucas)

Registra quais apps o usuário abre e por quanto tempo, monta as estatísticas e sugere alarmes nos horários de pico.

- `Aplicativo.ts`: um app do catálogo; `ehEssencial()` diz se nunca pode ser bloqueado (RN07).
- `SessaoDeUso.ts`: um período com um app aberto; fecha uma vez só e divide os minutos entre os dias (RN02).
- `ServicoDeUsoDeApps.ts`: abre e fecha apps, perguntando antes ao `Bloqueador`.
- `ConsultaDeUsoPorSessoes.ts`: implementa `ConsultaDeUso` (minutos de um app num dia), que o M3 usa nas metas.
- `AgendadorDiario.ts`: percebe a virada do dia e publica `DiaVirou`.
- `SemanaDeFoco.ts`: soma o foco dos 7 dias e calcula a variação contra a semana anterior (RN03).
- `ServicoDeEstatisticas.ts`: monta as respostas de `/estatisticas/semana` e `/estatisticas/apps`.
- `HistoricoPorConsultas.ts`: implementa `ConsultaDeHistorico`, que o M5 usa na dificuldade das missões e nas conquistas.
- `DetectorDeHorarioDePico.ts`: acha o app aberto na mesma faixa de 1 h em 4 dos últimos 7 dias (RN04).
- `Alarme.ts` e `ServicoDeAlarmes.ts`: o alarme, que toca uma vez por dia, e o serviço que sugere, cria, edita e dispara alarmes.
- `RepositorioDeApps.ts`, `RepositorioDeSessoesDeUso.ts`, `RepositorioDeHistorico.ts`, `RepositorioDeAlarmes.ts`: o SQL do módulo.
- `rotas.ts`: `/apps`, `/usos`, `/estatisticas`, `/alarmes`.

### M2 — Bloqueio agendado e pausa consciente (Rafael)

Decide quando um app está bloqueado e cuida da pausa consciente de 10 s.

- `JanelaHorario.ts`: faixa de horário `[início, fim)` que pode cruzar a meia-noite (23:00–07:00).
- `PerfilDeBloqueio.ts`: perfil agendado (Trabalho, Estudo, Sono), com dias, apps e até 3 pausas por dia (RN05, RN06).
- `BloqueioPorAgenda.ts`: um `Bloqueador` que bloqueia pelos perfis.
- `BloqueadorComposto.ts`: junta vários bloqueadores numa decisão só (Composite) e nunca bloqueia apps essenciais (RN07).
- `BloqueioComLiberacao.ts`: um `Bloqueador` que envolve o composto e libera o app por 5 min depois de uma pausa ignorada (RN08).
- `TentativaBloqueada.ts`: a tentativa de abrir um app bloqueado; só pode ser ignorada uma vez.
- `PoliticaDeDesbloqueio.ts`: a interface da regra de desbloqueio e a `PausaConsciente` (10 s), um exemplo de Strategy.
- `ServicoDePerfis.ts` e `ServicoDePausaConsciente.ts`: os casos de uso; o segundo publica `PausaIgnorada`.
- `RepositorioDePerfis.ts`, `RepositorioDeTentativas.ts`: o SQL.
- `rotas.ts`: `/perfis-bloqueio` e `/tentativas`.

### M3 — Metas, streak e tempo de foco (Vitória)

Metas diárias por app, a sequência de dias cumpridos e as sessões Pomodoro.

- `LimiteDiario.ts`: a meta diária de um app; aviso em 80% e bloqueio em 100% (RN09).
- `BloqueioPorLimite.ts`: um `Bloqueador` que bloqueia o app com a meta estourada.
- `ServicoDeMetas.ts`: define e remove metas e entrega os avisos de 80%.
- `Streak.ts`: conta os dias seguidos a partir da lista de dias cumpridos (RN10).
- `ServicoDeStreak.ts`: na virada do dia, confere se o dia foi cumprido e publica `DiaCumprido`.
- `ModoDeFoco.ts`: `ModoDeFoco` abstrato e as filhas `Pomodoro25` e `Pomodoro50` (herança).
- `SessaoDeFoco.ts`: a máquina de estados FOCO → PAUSA → CONCLUIDA (ou INTERROMPIDA) (RN11).
- `BloqueioPorFoco.ts`: um `Bloqueador` que bloqueia os apps de distração durante o FOCO.
- `ServicoDeFoco.ts`: inicia, conclui e interrompe sessões, publica `FocoConcluido` e interrompe a sessão quando chega `PausaIgnorada` (RN12).
- `RepositorioDeLimites.ts`, `RepositorioDeDiasCumpridos.ts`, `RepositorioDeFoco.ts`: o SQL.
- `rotas.ts`: `/limites`, `/foco`, `/streak`.

### M4 — Personagem e loja (equipe RPG: Maciel ou Vinicius, D15)

O personagem ganha XP e moedas com bons hábitos e perde HP com os maus.

- `Personagem.ts`: XP, nível, HP, moedas e o estado Exausto, com limite de 300 XP por dia (RN14–RN16).
- `RegrasDeRecompensa.ts`: a interface `RegraDeRecompensa` e uma classe por regra: `XpPorMinuto`, `BonusDeBloco`, `PerdaDeHp`, `BonusDeStreak` e `RecompensaDeMissao`.
- `SistemaDeRecompensa.ts`: assina os eventos e passa cada um por todas as regras (Observer).
- `Item.ts`: `Item` abstrato e as filhas `ItemCosmetico` e `Pocao` (herança e polimorfismo).
- `Inventario.ts`: o que o usuário tem, com um cosmético equipado por espaço (RN17).
- `ServicoDeLoja.ts`: comprar, equipar e usar poção, gravando personagem e inventário numa transação.
- `ServicoDePersonagem.ts`: implementa `LeituraDoPersonagem` (o nível, usado pelo M5).
- `RepositorioDePersonagens.ts`, `RepositorioDeItens.ts`, `RepositorioDeInventario.ts`: o SQL.
- `rotas.ts`: `/personagem`, `/loja`, `/inventario`.

### M5 — Missões e conquistas (equipe RPG: Maciel ou Vinicius, D15)

Missões diárias e semanais que se ajustam ao usuário, e conquistas.

- `Missao.ts`: `Missao` abstrata com o Template Method (`registrar` e `expirar`).
- `TiposDeMissao.ts`: as filhas `MissaoDeFoco`, `MissaoSemEstourarMeta`, `MissaoSemPausaIgnorada` e a fábrica `criarMissao`.
- `CalculadoraDeDificuldade.ts`: a interface `CalculadoraDeDificuldade` e a `DificuldadeAdaptativa` (Strategy, RN19).
- `CatalogoDeMissoes.ts`: os modelos de missão, os limites de alvo e as recompensas.
- `ServicoDeMissoes.ts`: sorteia missões na virada do dia, acompanha o progresso pelos eventos e publica `MissaoConcluida` (RN18).
- `Conquista.ts` e `TiposDeConquista.ts`: `Conquista` abstrata e uma filha por conquista (RN20).
- `ServicoDeConquistas.ts`: a cada evento, confere só as conquistas que o usuário ainda não tem.
- `RepositorioDeMissoes.ts`, `RepositorioDeConquistas.ts`: o SQL.
- `rotas.ts`: `/missoes`, `/conquistas`.

### Arquivos da raiz de `src/`

- `main.ts`: cria todos os objetos e liga tudo (veja "Injeção de dependência" abaixo).
- `app.ts`: cria o Express, coloca o usuário fixo e trata os erros.
- `seed.ts` e `seedHistorico.ts`: dados iniciais e 14 dias de histórico de demonstração.
- `resetarBanco.ts`: o script do `npm run db:reset`.
- `migrations/`: o SQL das tabelas, uma faixa de números por módulo (M1 001–009, M2 010–019, …).

## Onde está cada conceito de POO

### Encapsulamento — `m4-personagem/Personagem.ts`

O HP é `private`. Ninguém escreve `personagem.hp = -5`: só dá para mudar pelos métodos, que conferem a regra.

```ts
// RN16: o HP nunca fica abaixo de 0; com 0 HP o personagem fica Exausto.
perderHp(valor: number): void {
  exigirPositivo(valor, 'HP');
  this.hp = Math.max(0, this.hp - valor);
  if (this.hp === 0) {
    this.exausto = true;
  }
}
```

### Herança — `m3-metas/ModoDeFoco.ts`

A classe mãe escreve o cálculo uma vez; cada filha só diz os seus números.

```ts
export abstract class ModoDeFoco {
  abstract readonly minutosDeFoco: number;
  fimDoFoco(inicio: Date): Date {
    return new Date(inicio.getTime() + this.minutosDeFoco * MS_POR_MINUTO);
  }
}

export class Pomodoro25 extends ModoDeFoco {
  readonly minutosDeFoco = 25;
  // ...
}
```

### Classe abstrata — `m4-personagem/Item.ts`

Não existe "um item qualquer": `new Item(...)` não compila. Toda filha é obrigada a implementar `descricao()` e `tipo()`.

```ts
export abstract class Item {
  abstract descricao(): string;
  abstract tipo(): TipoDeItem;
}
export class Pocao extends Item {
  descricao(): string {
    return `Recupera ${Pocao.HP_RECUPERADO} HP.`;
  }
  // ...
}
```

### Interface e polimorfismo — `comum/interfaces.ts` + `m2-bloqueio/BloqueioPorAgenda.ts`

Quatro classes diferentes implementam o mesmo contrato. Quem chama `avaliar` não sabe, nem precisa saber, qual delas está do outro lado.

```ts
export interface Bloqueador {
  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio;
}

export class BloqueioPorAgenda implements Bloqueador { /* perfis */ }
// também: BloqueioPorLimite (M3), BloqueioPorFoco (M3), BloqueioComLiberacao (M2)
```

### Composite — `m2-bloqueio/BloqueadorComposto.ts`

O composto **também é** um `Bloqueador`, mas por dentro guarda uma lista de bloqueadores e junta as respostas. Uma regra nova entra com `adicionar(...)`, sem mudar o M1.

```ts
export class BloqueadorComposto implements Bloqueador {
  private readonly bloqueadores: Bloqueador[];

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    const decisoes: DecisaoDeBloqueio[] = [];
    for (const bloqueador of this.bloqueadores) {
      decisoes.push(bloqueador.avaliar(usuarioId, appId, instante));
    }
    const escolhida = maisPrioritaria(decisoes); // FOCO > AGENDA > META
    // ...
  }
}
```

### Strategy — `m2-bloqueio/PoliticaDeDesbloqueio.ts` e `m5-missoes/CalculadoraDeDificuldade.ts`

A regra que pode variar fica numa interface, e o objeto recebe a estratégia pronta. Para trocar "esperar 10 s" por "digitar uma frase", basta outra classe, sem mexer na `TentativaBloqueada`.

```ts
export interface PoliticaDeDesbloqueio {
  podeDesbloquear(tentativa: TentativaBloqueada, agora: Date): boolean;
}
export class PausaConsciente implements PoliticaDeDesbloqueio {
  static readonly SEGUNDOS_DE_ESPERA = 10;
  // ...
}
```

### Template Method — `m5-missoes/Missao.ts`

A mãe define o **molde** (`registrar`), que é igual para toda missão; as filhas preenchem só os **ganchos** (`progressoDe`, `falhouCom`).

```ts
registrar(evento: Evento): RecompensaDaMissao | null {
  if (this.estado !== 'ATIVA') return null;         // molde
  if (this.falhouCom(evento)) {                       // gancho
    this.estado = 'EXPIRADA';
    return null;
  }
  const avanco = this.progressoDe(evento);            // gancho
  // ... soma, e ao chegar no alvo conclui uma vez só
}
```

### Observer — `comum/eventos.ts`

Quem publica não sabe quem vai ouvir. O barramento entrega na hora, na ordem em que as assinaturas foram feitas.

```ts
publicar(evento: Evento): void {
  for (const assinatura of this.assinaturas) {
    if (assinatura.tipo === evento.tipo) {
      assinatura.funcao(evento);
    }
  }
}
```

### Injeção de dependência — `main.ts`

Nenhuma classe cria as próprias dependências: elas chegam pelo construtor, e só o `main.ts` usa `new` para ligar tudo. É por isso que os testes conseguem trocar o relógio real por um `RelogioFalso`.

```ts
const bloqueadorComposto = new BloqueadorComposto([new BloqueioPorAgenda(repositorioDePerfis)], appsEssenciais);
bloqueadorComposto.adicionar(new BloqueioPorLimite(repositorioDeLimites, consultaDeUso)); // M3 pluga a regra dele
const servicoDeUso = new ServicoDeUsoDeApps(repositorioDeApps, repositorioDeSessoesDeUso, relogio, bloqueador, servicoDePausaConsciente);
```

O comentário no topo do `main.ts` explica a **ordem das assinaturas** de eventos e por que ela importa: por exemplo, as conquistas assinam por último para enxergar o nível já atualizado pela recompensa.

## Ordem sugerida de leitura

1. `comum/interfaces.ts` e `comum/eventos.ts`: os contratos. Com eles dá para entender o que cada módulo oferece aos outros.
2. `comum/erros.ts`, `comum/relogio.ts` e `comum/datas.ts`: as ferramentas que todos usam.
3. Uma classe de regra pequena e o teste dela: `m1-uso/SessaoDeUso.ts` com `tests/m1-uso/SessaoDeUso.test.ts`.
4. O caminho da requisição deste guia: `m1-uso/rotas.ts` → `ServicoDeUsoDeApps.ts` → `m2-bloqueio/BloqueadorComposto.ts` → `BloqueioPorAgenda.ts` → `PerfilDeBloqueio.ts` → `ServicoDePausaConsciente.ts` → `app.ts`.
5. O seu módulo inteiro, na ordem classes de regra → serviço → repositório → rotas, sempre com os testes de `tests/<módulo>/` ao lado.
6. `main.ts`, para ver como tudo é montado, e `tests/fluxo-demo.test.ts`, que percorre o roteiro da apresentação de ponta a ponta.

Dica: cada `describe` dos testes começa pelo ID da regra (`RN11 — SessaoDeFoco`). Rodar `npm test` dá uma lista legível das regras de negócio, que dá para mostrar na apresentação.
