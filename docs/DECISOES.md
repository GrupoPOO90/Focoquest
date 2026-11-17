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
| 2026-11-15 | P3 | Não achei erro no SQL da especificação: as migrations são cópias fiéis, exceto a 030 (simplificação 4). | — |
| 2026-11-15 | P3 | O banco padrão fica em `backend/data/focoquest.db`, com caminho calculado a partir do próprio `banco.ts`; `DB_PATH` troca o caminho no `db:reset`. | Funciona igual rodando da raiz ou de `backend/`. |
| 2026-11-15 | P3 | `db:reset` roda `src/resetarBanco.ts`, um script separado do `seed.ts`. | Mantém o `seed.ts` só com dados, sem lógica de apagar arquivo. |
| 2026-11-15 | P3 | Os seeds recebem `agora` por parâmetro e usam `INSERT OR IGNORE`. | Relógio injetado (regra 6) e seed que pode rodar de novo sem erro. |
| 2026-11-15 | P3 | `_migrations` guarda só o nome do arquivo. | Não precisa de horário, então não depende do relógio. |
| 2026-11-15 | P3 | Ícones dos apps são iniciais de 1 ou 2 letras (IG, TT, YT…). | A especificação pede iniciais no lugar de logotipos (D13). |
| 2026-11-15 | P4 | `req.usuarioId` é declarado com `declare module 'express-serve-static-core'` em `app.ts`. | É o jeito do TypeScript acrescentar um campo ao `Request` do Express, sem precisar de `namespace`. |
| 2026-11-15 | P4 | Códigos extras: `ERRO_INTERNO` (500) e JSON mal formado → 400 `ENTRADA_INVALIDA`. | Mantém o formato `{ erro, mensagem }` em todas as respostas de erro. |
| 2026-11-15 | P4 | `GET /api/demo/relogio` devolve `{ agora, dia, hora, fator: 1 }`; `avancar` exige minutos inteiros > 0. | A especificação pede hora simulada e fator; `dia` e `hora` locais poupam conta no frontend. |
| 2026-11-15 | P4 | O `main.ts` não roda o seed ao subir. | O seed continua no `npm run db:reset`; rode-o antes do primeiro `npm run dev`. |
| 2026-11-15 | P4 | O `AgendadorDiario` guarda o último dia só na memória. | Ao reiniciar o servidor, ele começa do dia atual; os prompts seguintes podem persistir se precisarem. |
| 2026-11-15 | P5 | `ErroDeDominio` ganhou um terceiro parâmetro opcional `dados`, que o `app.ts` espalha no corpo junto de `erro` e `mensagem`. | É o jeito simples de o 423 levar `motivo` e `tentativaId`. |
| 2026-11-15 | P5 | `Aplicativo` usa campos `readonly` públicos; `SessaoDeUso` deixa o fim `private` (só `fechar` muda) com uma leitura `get fim()`. | O catálogo nunca muda, então não precisa de `private` + métodos de leitura; o que muda fica protegido. |
| 2026-11-15 | P5 | O serviço não pergunta ao Bloqueador sobre apps `ESSENCIAL` (`ehEssencial`). | RN07: essenciais nunca são bloqueados, seja qual for o bloqueador plugado. |
| 2026-11-15 | P5 | Abrir o app que já está aberto continua a mesma sessão. | Evita picotar o uso em sessões de segundos quando a tela pede o mesmo app de novo. |
| 2026-11-15 | P5 | `fechar` recebe também o `usuarioId` e só fecha sessões do próprio usuário (senão 404); fechar duas vezes → 409 `SESSAO_JA_FECHADA`. | Já deixa pronto para o login opcional. |
| 2026-11-15 | P5 | Os minutos de uso não são arredondados (ex.: 4,5 min). | Segue a decisão do P2; quem compara com a meta decide. |
| 2026-11-15 | P6 | O `BloqueadorComposto` recebe pelo construtor a lista de ids dos apps essenciais; o `main.ts` monta essa lista com o catálogo do M1. | O M2 não pode importar `Aplicativo` (regra 8) nem ler a tabela de outro módulo. |
| 2026-11-15 | P6 | O `BloqueadorComposto` tem o método `adicionar(bloqueador)`. | É a forma clássica de plugar filhos no Composite; o P8 e o P9 acrescentam as regras de meta e foco sem mexer no M2. |
| 2026-11-15 | P6 | No `main.ts`, o serviço de uso do M1 é criado depois da seção do M2. | Ele precisa do bloqueador; os repositórios do M1 continuam antes, porque o M2 usa o catálogo. |
| 2026-11-15 | P6 | Pausar exige o perfil no horário e sem outra pausa valendo (senão 409 `PERFIL_INATIVO_AGORA`); o limite de 3 conta pelo dia local de início da pausa. | Pausa em cima de pausa gastaria o limite sem efeito; "por dia" segue o dia que vira às 00:00. |
| 2026-11-15 | P6 | Novos códigos: `HORARIO_INVALIDO` e `DURACAO_INVALIDA` (400), `PERFIL_INATIVO_AGORA` (409). Um app fora do catálogo vira 400 `ENTRADA_INVALIDA`. | Duração e horário são entrada inválida; pausar fora do horário é conflito de estado. |
| 2026-11-15 | P6 | Perfil precisa de nome, ao menos 1 app e ao menos 1 dia (0–6); repetidos são removidos. | Um perfil vazio nunca bloquearia nada. |
| 2026-11-15 | P6 | `GET /perfis-bloqueio` devolve também `bloqueandoAgora`, `pausadoAte` e `pausasRestantesHoje`. | A tela Bloqueios mostra o interruptor e o botão de pausar sem fazer contas. |
| 2026-11-15 | P6 | Quando dois perfis cobrem o mesmo app, o `ate` do `BloqueioPorAgenda` é o fim mais tardio. | O app só fica livre quando todos os perfis terminarem. |
| 2026-11-15 | P6 | O `BloqueadorProvisorio` foi apagado. | O `main.ts` não usa mais e nenhum teste depende dele. |
| 2026-11-15 | P7 | `PoliticaDeDesbloqueio` tem também `segundosRestantes(tentativa, agora)`. | `GET /tentativas/:id` precisa dos segundos que faltam sem que o serviço conheça a política concreta (Strategy). |
| 2026-11-15 | P7 | `consultar` e `ignorar` recebem o `usuarioId` e só acham tentativas do próprio usuário (senão 404). | Mesmo padrão do P5 e do P6, pronto para o login opcional. |
| 2026-11-15 | P7 | `TENTATIVA_JA_USADA` → 409. | Conflito de estado: a tentativa já foi usada. |
| 2026-11-15 | P7 | A liberação de 5 min vale para o app em qualquer motivo de bloqueio (inclusive FOCO). | RN08 não distingue motivos; a RN12 cuida de interromper o foco pelo evento `PausaIgnorada`. |
| 2026-11-15 | P7 | O 423 continua sem o campo `ate`. | A especificação pede só `{ motivo, tentativaId }`; `GET /apps` já mostra a situação. |
| 2026-11-15 | P8 | `BloqueioPorLimite` entra no composto com `bloqueadorComposto.adicionar(...)` na seção do M3 do `main.ts`. | O composto já existe quando o M3 é montado; o M2 não muda. |
| 2026-11-15 | P8 | Status calculado com os minutos exatos; na resposta, `minutosUsados` arredonda para baixo e `minutosRestantes` para cima (inteiros). | Evita números como 24,0003 na tela sem contradizer o status (29,9 → 29 usados, 1 restante, AVISO). |
| 2026-11-15 | P8 | "Passou de 80%" nos avisos inclui `AVISO` e `ESTOURADO`. | Quem pulou direto para 100% (ex.: app aberto por muito tempo) também precisa do aviso. |
| 2026-11-15 | P8 | O Map de avisos guarda só o dia atual (esquece os anteriores). | Não cresce sem limite; um reinício do servidor pode repetir um aviso, o que não faz mal. |
| 2026-11-15 | P8 | `PUT /limites/:appId` com app inexistente → 404; `DELETE` de meta inexistente → 404. | O recurso (app ou meta) não existe; mesmo padrão dos perfis. |
| 2026-11-15 | P8 | Criado `tests/apoio/sistema.ts`, que liga os módulos como o `main.ts`. | Os testes de ponta a ponta deste e dos próximos prompts usam a mesma montagem. |
| 2026-11-15 | P9 | Nova migration `021_foco_inicio_da_pausa.sql` acrescenta `pausa_inicio` em `sessoes_foco`. | O fim previsto da pausa depende de quando o bloco foi concluído (pode ser depois dos 25 min); a especificação não tinha onde guardar isso. Migration nova, sem editar a 020 (regra 10). |
| 2026-11-15 | P9 | O bloco concluído conta exatamente os minutos do modo (25 ou 50), mesmo se concluído atrasado. | RN11/RN14: "+1 XP por minuto de foco concluído"; o atraso não é foco. |
| 2026-11-15 | P9 | `BloqueioPorFoco` bloqueia só enquanto o instante for anterior ao fim previsto do bloco. | "Até o fim previsto"; evita deixar o usuário preso se ele esquecer de concluir. |
| 2026-11-15 | P9 | `BloqueioPorFoco` recebe a lista de apps de distração pelo construtor; o `main.ts` monta com o catálogo do M1. | Mesmo motivo do P6: o M3 não importa `Aplicativo`. |
| 2026-11-15 | P9 | A assinatura de `PausaIgnorada` fica no `main.ts`, chamando `servicoDeFoco.aoIgnorarPausa(evento)`. | O serviço não precisa conhecer o barramento para assinar; o `main.ts` liga tudo. |
| 2026-11-15 | P9 | Novos códigos: `MODO_INVALIDO` (400) e `TRANSICAO_INVALIDA` (409). | Modo é entrada; transição inválida é conflito de estado. |
| 2026-11-15 | P9 | `SessaoDeFoco` expõe o estado por `getEstado()` e os demais campos por `dados()`. | Mantém os atributos `private` sem uma lista de getters. |
| 2026-11-15 | P10 | O `DiaVirou` não traz usuário, então o `ServicoDeStreak` avalia todos os usuários que têm metas (`usuariosComMeta`, lida da tabela do próprio M3). | Sem metas não há dia cumprido (D17), e o M3 não lê a tabela `usuarios` do M1. |
| 2026-11-15 | P10 | O dia encerrado é avaliado com as metas atuais (não há histórico de metas). | A especificação não guarda histórico; trocar a meta no meio do dia vale para o fechamento. |
| 2026-11-15 | P10 | `DiaCumprido` só é publicado quando o dia é gravado agora (`INSERT OR IGNORE` com `changes`). | Se o mesmo dia chegar duas vezes, o bônus de XP do M4 não dobra. |
| 2026-11-15 | P10 | A streak do `DiaCumprido` é contada com "hoje" = `novoDia` do evento. | Ao pular vários dias de uma vez, cada evento leva a streak daquele momento (1, 2, 3...). |
| 2026-11-15 | P10 | Situação de hoje tem também `NAO_CUMPRIDO` (algum app estourou) e `SEM_METAS`. | Com uma meta estourada, "EM_ANDAMENTO" enganaria a tela; sem metas o dia nunca conta. |
| 2026-11-15 | P10 | `seedM3` passou a receber `agora` (como a `seedM1`). | Precisa do dia do seed para gravar os 3 dias anteriores. |
| 2026-11-18 | P11 | O M1 lê `sessoes_foco` (M3) e `tentativas_bloqueadas` (M2) só com SELECT, no `RepositorioDeHistorico`. | A especificação põe a `ConsultaDeHistorico` e as estatísticas no M1 com "consultas SQL"; nenhuma classe de outro módulo é importada. |
| 2026-11-18 | P11 | O bloco de foco conta no dia local em que foi concluído (`pausa_inicio`), inteiro, e já durante a pausa. | É o mesmo instante do `FocoConcluido`; sessão interrompida tem `minutos_foco = 0` e fica de fora. |
| 2026-11-18 | P11 | Variação % arredondada para inteiro; semana anterior com 0 min → `null`. | RN03 ("sem base → —"); o frontend mostra "—". |
| 2026-11-18 | P11 | `mediaDeFocoPorDia` usa os N dias completos antes de hoje. | Hoje ainda está em andamento e puxaria a média para baixo. |
| 2026-11-18 | P11 | `/estatisticas/apps`: `semana` = de segunda até hoje; sem `periodo` = `hoje`; resposta é uma lista `{appId, nome, minutos}` (minutos para baixo). | Mais simples; segue o arredondamento já usado nas metas. |
| 2026-11-18 | P12 | Faixa = hora cheia local do início da sessão; abrir várias vezes no mesmo dia e faixa conta um dia. A faixa das 00:00 sugere 23:55. | Critério da D23 ("4 de 7 dias"), contado por dias distintos. |
| 2026-11-18 | P12 | Alarme criado depois do horário já toca no mesmo dia (na próxima consulta a `/alarmes/pendentes`). | "Uma vez por dia, a partir do horário" (D23), sem regra extra. |
| 2026-11-18 | P12 | App essencial não recebe alarme: `POST /alarmes` responde 400 `ENTRADA_INVALIDA`. | RN07: essenciais nunca são restringidos; já ficam de fora das sugestões. |
| 2026-11-18 | P12 | `Alarme` valida 'HH:MM' por conta própria, sem usar a `JanelaHorario` do M2. | Módulos não importam classes uns dos outros. |
| 2026-11-18 | P12 | `GET /alarmes/pendentes` já grava o disparo; o frontend consulta de tempos em tempos e mostra o banner. | Sem push nem agendador extra; o "uma vez por dia" fica garantido no servidor. |
| 2026-11-18 | P13 | Exausto ganha `floor(valor / 2)` em cada `ganharXp`; a metade é aplicada antes do limite de 300. | Ordem pedida no P13; arredondar para baixo evita XP fracionado. |
| 2026-11-18 | P13 | `BonusDeBloco` aplica primeiro o XP e depois o HP; as regras rodam na ordem da lista do `main.ts`. | O XP do bloco vale para o estado em que o bloco terminou (exausto ou não). |
| 2026-11-18 | P13 | O "agora" das regras é o relógio no momento do evento; o bônus de streak conta no limite do novo dia. | `DiaCumprido` é publicado na virada, já no dia seguinte. |
| 2026-11-18 | P13 | `ganharXp`, HP e moedas com valor negativo ou fracionado → `ENTRADA_INVALIDA`. | "Não existe perder XP"; perda de HP e gasto de moedas têm métodos próprios. |
| 2026-11-18 | P13 | `ServicoDePersonagem` implementa `LeituraDoPersonagem`; o personagem é criado com 100 HP na primeira leitura. | Sem seed extra; um único serviço para a rota e para o M5. |
| 2026-11-18 | P13 | `GET /personagem` devolve `limiteDiarioDeXp` e `xpHoje` = 0 quando o último ganho foi em outro dia. | O frontend mostra a barra do dia sem calcular datas. |
| 2026-11-18 | P14 | Novos códigos: `ITEM_JA_POSSUIDO` (409) e `HP_CHEIO` (422). Equipar poção ou usar cosmético → 400 `ENTRADA_INVALIDA`; equipar item que não tem → 422 `SEM_ITEM`. | Seguem a tabela de status já usada: conflito de estado = 409, regra violada = 422. |
| 2026-11-18 | P14 | Catálogo D21: chapéu de mago 30, coroa dourada 150, espada de madeira 40, espada de cristal 120, capa de viajante 50, capa estrelada 100, poção de vida 35. | 2 cosméticos por espaço, de 30 a 150; a poção custa o mesmo que 7 blocos de foco (7 × 5 moedas). |
| 2026-11-18 | P14 | `seedM4` cria o personagem do usuário de demo com 60 moedas (os outros campos com o padrão da tabela). | Pedido do P14; dá para comprar a poção na demo. |
| 2026-11-18 | P14 | Compra, equipar e poção respondem `{ hp, moedas, inventario }`; poção com quantidade 0 apaga a linha do inventário. | Uma resposta só para a tela da loja; o inventário mostra só o que o usuário tem. |
| 2026-11-18 | P14 | O `ServicoDeLoja` recebe o banco para abrir a transação (`banco.transaction`). | Personagem e inventário são gravados juntos ou nenhum dos dois. |
| 2026-11-18 | P15 | Pool diário = foco no dia, não estourar meta hoje e não ignorar pausa hoje (as 3 saem todo dia); pool semanal = foco na semana, dias sem estourar meta e sem pausa ignorada (sorteio de 2). | D22 manda manter os tipos da RN18; são 3 tipos, então as 3 diárias são uma de cada. |
| 2026-11-18 | P15 | Missões de sim/não têm alvo 1 (mínimo = máximo = 1) e pagam o meio da faixa (30 XP/15 moedas; 100/50 na semanal). | Recompensa "proporcional ao alvo" não se aplica a quem não tem alvo variável. |
| 2026-11-18 | P15 | Passo de arredondamento por tipo: 5 para minutos, 1 para dias. | Arredondar dias para múltiplo de 5 daria só 5 (ou o mínimo/máximo). |
| 2026-11-18 | P15 | Semanal "dias sem estourar meta": a `ConsultaDeHistorico` não conta dias cumpridos; sem missões na semana anterior usa o mínimo (2), com missões parte de 6 × fator (7, 6 ou 5). | Não muda o contrato do M1; o fator da RN19 continua decidindo. |
| 2026-11-18 | P15 | O prazo cobre o período inteiro (00:00 do dia / da segunda até a próxima virada), mesmo quando a missão é criada por `garantirMissoes` no meio do dia. | Simples de explicar; o `DiaCumprido` do dia conta para a missão daquele dia. |
| 2026-11-18 | P15 | Um evento conta para as missões cujo prazo contém o instante do evento (`concluidoEm`, `ocorridaEm`, 00:00 do `dia` do `DiaCumprido`). | O `DiaCumprido` chega na virada; o M5 é assinado depois do streak e só expira as vencidas depois dele. |
| 2026-11-18 | P15 | `garantirMissoes` sorteia o que faltar no período (não só quando não há ativas); na virada, o sorteio vale para os usuários que já têm missões. | Concluir as 3 diárias não pode gerar novas; `DiaVirou` não traz usuário. |
| 2026-11-18 | P15 | A média de foco usa o relógio atual mesmo quando vários `DiaVirou` saem de uma vez. | Só acontece ao pular dias na demo; a diferença é pequena. |
| 2026-11-18 | P16 | O contexto da conquista leva também o `usuarioId`. | O `DiaVirou` não traz usuário; a conquista precisa saber de quem consultar o histórico. |
| 2026-11-18 | P16 | `SemanaSemPausaIgnorada` é avaliada na virada para segunda, olhando a semana seg–dom que acabou; vale para os usuários que têm missões. | É a "semana" do calendário, igual às missões semanais; `DiaVirou` não traz usuário. |
| 2026-11-18 | P16 | Os códigos das conquistas: `PRIMEIRO_FOCO`, `STREAK_7`, `DEZ_HORAS_DE_FOCO`, `SEMANA_SEM_PAUSA_IGNORADA`, `PRIMEIRA_MISSAO`, `GUERREIRO`. | Mesmo padrão de nomes dos códigos de erro. |
| 2026-11-18 | P16 | A lista de conquistas é montada no `main.ts`, como as regras de recompensa. | Só o `main.ts` cria objetos; conquista nova = classe nova + uma linha na lista. |
| 2026-11-18 | P16/P15 | Os aceites do P15 e do P16 foram conferidos por testes de API (supertest com o sistema montado igual ao `main.ts`), sem subir o servidor de demo. | A execução do servidor ao vivo foi interrompida pelo usuário. |
| 2026-11-18 | P17 | Nenhuma regra precisou de ajuste: o roteiro da demo passou inteiro sem mudar código dos módulos. | O teste `tests/fluxo-demo.test.ts` percorre o roteiro pela API e só falhou por erros do próprio teste (formato do corpo do 423). |
| 2026-11-18 | P17 | No roteiro, o Instagram liberado pela pausa ignorada é usado por 1 minuto e fechado antes do Pomodoro. | Uma sessão de uso aberta continua contando minutos (RN02) mesmo durante o foco; deixada aberta, ela estoura a meta de 30 min do Instagram e a streak não sobe. Na apresentação, fechar o app antes de iniciar o foco. |
| 2026-11-18 | P17 | O teste de fluxo usa `montarSistema` + `rodarSeed` (seed completo) e divide um único sistema entre `it`s em ordem. | Cada passo do roteiro depende do anterior; separar em `it`s mostra no relatório qual passo falhou. |
| 2026-11-18 | P17 | `main.ts` ganhou no topo a lista da ordem das assinaturas (Foco, Streak, Recompensa, Missões, Conquistas) e o motivo. | A ordem faz parte das regras, porque o barramento é síncrono e entrega na ordem das assinaturas. |
| 2026-11-18 | P18 | **RN03 alterada (aprovada pelo Lucas):** a "semana" das estatísticas são os 7 dias locais terminando hoje, comparados com os 7 dias anteriores; `semanasAtras=1` são os 7 dias antes desses. `periodo=semana` em `/estatisticas/apps` também usa os 7 dias até hoje. | Com seg–dom, a semana atual fica quase vazia no começo da semana (a apresentação é numa segunda, 30/11) e a variação daria −100%. As missões semanais continuam de segunda a segunda. |
| 2026-11-18 | P18 | O histórico fica em `src/seedHistorico.ts`: `seedM1Historico` (uso de apps), `seedM3Historico` (blocos de foco) e `seedHistorico` (pausas ignoradas, dias cumpridos, conquistas e missões semanais), chamada por último no `rodarSeed`. `seedM1` continua só com o catálogo. | O `seedM1` é usado por todos os testes (`criarBancoDeTeste`); com o histórico dentro dele, todos os testes mudariam. |
| 2026-11-18 | P18 | Semente fixa com o gerador Park–Miller (`estado × 16807 mod 2³¹−1`). | É curto, cabe em poucas linhas e não perde precisão em `number`. |
| 2026-11-18 | P18 | A semana anterior tem 17 blocos de 25 min e a atual 20 (+18%); o sorteio só decide em que dia cai cada bloco (2–4 por dia útil, 0–2 no fim de semana). | Com totais fixos, a variação sai 18% em qualquer dia da semana em que o seed rodar; o teste confere os 7 dias. |
| 2026-11-18 | P18 | Anki, Notion e YouTube mudam de hora a cada dia (rodízio de 3 horários); o Instagram fica sempre na faixa das 21h. | Assim só o Instagram vira sugestão de alarme (RN04), como no roteiro. |
| 2026-11-18 | P18 | O uso de YouTube e de Instagram no histórico fica fora dos perfis Estudo e Trabalho; a única exceção é a pausa ignorada no Estudo, às 11:30. | Os dados de demonstração não contradizem as regras de bloqueio. |
| 2026-11-18 | P18 | O personagem é gravado direto com 820 XP, 90 HP e 60 moedas, sem recalcular a partir do histórico. | O prompt e os esboços pedem esses valores; recalcular pelas regras de recompensa daria outro número. |
| 2026-11-18 | P18 | As conquistas obtidas são PRIMEIRO_FOCO (no 1º bloco) e DEZ_HORAS_DE_FOCO (no bloco que passa de 600 min), com a data calculada pelo histórico. | São as duas que o histórico de fato alcança; Streak7 não sai porque a maior sequência é de 6 dias. |
| 2026-11-18 | P18 | Missões semanais do seed: MINUTOS_FOCO com alvo 600 e DIAS_SEM_ESTOURAR com alvo 6, com o progresso calculado pelo histórico. O seed também cria as 3 diárias de hoje, com a de foco no mínimo (25 min). | Os alvos ficam acima do máximo possível com o histórico, para nenhuma já começar concluída. A diária de 25 min garante que o Pomodoro da demo conclua uma missão. |
| 2026-11-18 | P18 | O teste de fluxo (P17) passou a partir dos dados do seed: 820 XP e 90 HP, e a conquista que sai na demo é PRIMEIRA_MISSAO, porque PRIMEIRO_FOCO já vem do histórico. O ajudante do teste da loja passou a também recuperar HP. | O seed mudou; as regras testadas são as mesmas. |
| 2026-11-18 | P18 | Rodar `npm run db:reset` no próprio dia da apresentação. | As missões diárias do seed valem só no dia do reset; o histórico é contado a partir desse dia. |
