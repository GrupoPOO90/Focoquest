# FocoQuest

Projeto final de POO (TypeScript + SQL): um sistema web que simula um celular, com bloqueio de apps por horário e por meta diária, pausa consciente, tempo de foco, streaks, estatísticas, alarmes de horário de pico e um RPG (XP, nível, HP, moedas, loja, missões e conquistas).

## Como instalar

Requer Node 24.

```bash
npm install                  # raiz (concurrently)
npm install --prefix backend # backend
```

## Como rodar

```bash
npm run dev        # API na porta 3333 (o frontend entra no F1)
npm run dev:demo   # igual, com o relógio acelerado da demo
npm run db:reset   # recria o banco (disponível a partir do P3)
npm test           # testes do backend
```

## Documentação

- [Especificação](docs/ESPECIFICACAO.md): regras de negócio, rotas, telas e decisões.
- [Prompts](docs/PROMPTS.md): a sequência de tarefas da implementação.
- [Decisões](docs/DECISOES.md): escolhas feitas durante a implementação.
