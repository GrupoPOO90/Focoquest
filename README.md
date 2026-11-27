# FocoQuest

Projeto final de POO (TypeScript + SQL): um sistema web que simula um celular, com bloqueio de apps por horário e por meta diária, pausa consciente, tempo de foco, streaks, estatísticas, alarmes de horário de pico e um RPG (XP, nível, HP, moedas, loja, missões e conquistas).

## Como instalar

Requer Node 24.

```bash
npm install                   # raiz (concurrently)
npm install --prefix backend  # backend
npm install --prefix frontend # frontend
```

## Apresentação

```bash
npm run demo
```

Recria o banco com 14 dias de histórico e sobe a API (porta 3333) e o celular simulado em <http://localhost:5173>, com o relógio de demo começando às **08:50 de hoje**, não importa a hora real. Às 08:50 o perfil Estudo já bloqueia o Instagram e a missão diária de foco pede 25 min, como no roteiro.

Para escolher outro início, use `DEMO_INICIO`:

```bash
DEMO_INICIO=09:30 npm run demo              # 09:30 de hoje
DEMO_INICIO=2026-11-30T08:50 npm run demo   # data e hora fixas
```

O roteiro precisa de um dia útil: se `DEMO_INICIO` cair num sábado ou domingo, o terminal avisa, porque o perfil Estudo só bloqueia de segunda a sexta.

`npm run demo` é o mesmo que rodar `npm run db:reset` e depois `npm run dev:demo`. Para continuar uma demo sem perder os dados, rode só `npm run dev:demo`. A barra de demo, acima do celular, adianta o relógio em +5 min, +1 h ou +1 dia.

## Outros comandos

```bash
npm run dev        # API + frontend com o relógio real
npm run dev:demo   # API + frontend com o relógio de demo (sem recriar o banco)
npm run db:reset   # só recria o banco (o histórico vai até DEMO_INICIO)
```

## Testes

```bash
npm test                                   # todos os testes do backend
npm --prefix backend run test:cobertura    # com relatório de cobertura (backend/coverage/)
npm --prefix backend run lint              # ESLint e checagem de tipos
```

Cada `describe` começa pelo ID da regra (`RN11 — SessaoDeFoco`), então a saída do `npm test` é uma lista das regras de negócio testadas.

## Documentação

- [Especificação](docs/ESPECIFICACAO.md): regras de negócio, rotas, telas e decisões.
- [Prompts](docs/PROMPTS.md): a sequência de tarefas da implementação.
- [Arquitetura](docs/ARQUITETURA.md): como o backend funciona, onde está cada conceito de POO e por onde começar a ler.
- [Decisões](docs/DECISOES.md): escolhas feitas durante a implementação.
