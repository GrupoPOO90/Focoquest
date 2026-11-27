# FocoQuest

Aplicativo Android de foco, controle de uso e gamificação, feito com React Native e Expo. A API Express/SQLite aplica as regras de perfil, limite diário, pausa consciente e Pomodoro. O front-end web continua como demonstração do domínio.

## Requisitos

- Node.js 22.13 ou superior.
- Android Studio com Android SDK e um emulador configurado, ou um aparelho Android com depuração USB.
- Para testar em aparelho físico, computador e telefone na mesma rede local.

## Instalação

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
npm install --prefix mobile
cd mobile
npx expo install expo-dev-client
cd ..
```

## Executar no Android

1. Inicie a API e o site de demonstração: `npm run dev`.
2. Copie `mobile/.env.example` para `mobile/.env`. No emulador Android, `http://10.0.2.2:3333/api` aponta para o computador. Em aparelho físico, troque `10.0.2.2` pelo IPv4 do computador na rede local.
3. Com um emulador iniciado ou aparelho conectado, execute `npm run mobile:android`. Isso gera o projeto Android nativo, compila o development build Expo e instala o FocoQuest.
4. No app, abra **Bloqueios**. Conceda **Acesso de uso** e ative **FocoQuest — bloqueio de apps** em Acessibilidade nas Configurações do Android.
5. Vincule os apps instalados ao catálogo e classifique-os. Os apps de distração podem ser incluídos nos perfis; as metas e o foco usam as mesmas regras da API.

O bloqueio nativo requer o development build gerado com `npm run mobile:android`; o Expo Go não contém o módulo local de Acessibilidade. O serviço deixa apps acessíveis se a API estiver fora do ar. Em produção, configure uma API HTTPS e não use HTTP claro.

## Demonstração web

```bash
npm run demo
```

A demo recria o banco com 14 dias de histórico e sobe a API na porta 3333 e o celular web em <http://localhost:5173>. Use `DEMO_INICIO=09:30 npm run demo` para escolher outra hora inicial.

## Outros comandos

```bash
npm run dev        # API + demonstração web com relógio real
npm run dev:demo   # API + demonstração web com relógio acelerado
npm run mobile     # Expo server em modo development client
npm run mobile:android
npm run db:reset
```

## Testes e análise estática

```bash
npm test
npm --prefix backend run lint
npm --prefix frontend run build
npm --prefix mobile run typecheck
```

## Documentação

- [Especificação](docs/ESPECIFICACAO.md): regras, escopo Android, fase subsequente e arquitetura.
- [Arquitetura](docs/ARQUITETURA.md): módulos da API e conceitos de POO.
- [Decisões](docs/DECISOES.md): escolhas do projeto.
