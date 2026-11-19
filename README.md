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

## Outros comandos

```bash
npm run dev        # API + frontend com o relógio real
npm run dev:demo   # API + frontend com o relógio de demo (sem recriar o banco)
npm run db:reset   # só recria o banco (o histórico vai até DEMO_INICIO)
npm test           # testes do backend
```

## Documentação

- [Especificação](docs/ESPECIFICACAO.md): regras de negócio, rotas, telas e decisões.
- [Prompts](docs/PROMPTS.md): a sequência de tarefas da implementação.
- [Decisões](docs/DECISOES.md): escolhas feitas durante a implementação.
