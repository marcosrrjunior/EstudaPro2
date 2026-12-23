# EstudaPro — revisão de design para web e tablet

Implementação: 22/10/2026. Mantido o tema claro azul e o modo escuro existente.

## Mudanças

- Navegação: Visão geral, Estudar, Planejar e Acompanhar. Assistente e configurações preservados.
- Tipografia de conteúdo e formulários ampliada, espaçamento consistente, superfícies claras, bordas discretas e controles principais com área mínima de 44 pixels CSS. A geometria do PDF e suas camadas de texto/anotação mantêm sua própria escala.
- Dashboard nos modos horas e metas: “Seu estudo de hoje” com sessão em andamento, próximo bloco ou meta, revisões pendentes até hoje e retomada de PDF. Dados derivados dos registros reais. O bloco respeita concurso e disciplina; o período dos relatórios não esconde pendências. O atalho para revisões limpa o período e mantém concurso/disciplina.
- Próximo bloco: considera o plano mais recente de cada concurso, exclui tarefas concluídas/dispensadas e prioriza a data mais antiga. Abrir o atalho permite confirmar a sessão pelo formulário existente.
- Indicadores adicionais e informações do concurso agrupados em seção expansível; gráficos e histórico preservados.
- Biblioteca: destaque para retomar material aberto com atualização mais recente, posição salva e acesso aos demais PDFs. A posição não significa conclusão e `updated_at` não é tratado como um registro exclusivo de última leitura.
- PDF: ferramentas com rótulos, atalho para sublinhado reto, desfazer/refazer e opções contextuais. Ajuda disponível no botão de orientações. Painel com anotações e flashcards ao lado em telas largas e gaveta não modal em telas de até 900 pixels CSS; pode ser fechado pelo botão ou Escape quando focado. Limites iniciais de 100 anotações e 30 cartões, com carregamento visual adicional sob demanda.
- Flashcards: pergunta e resposta separadas visualmente; inversão disponível também na edição. A inversão preserva o texto e avisa se exceder os limites de pergunta/resposta. A fonte abre a página correspondente no leitor, além do link ao PDF original. A revisão continua ocultando a resposta até a revelação.

## Integridade

Nenhuma alteração de esquema, migração de dados, autenticação, permissões, APIs ou armazenamento de PDFs. Mantidos os controles de revisão/concorrência, isolamento por usuário e proteção de navegação com anotações pendentes. A abertura pela fonte não falsifica a posição persistida: a posição desejada é separada do registro salvo.

Mantidos o motor PDF.js, renderização virtualizada, limite de canvas, limpeza de páginas e distinção entre eventos de caneta e toque. Não há promessa de rejeição automática de palma. O ajuste visual não gera APK nem resolve as pendências de autenticação e empacotamento Android documentadas na etapa anterior.

## Arquivos

| Arquivo | Finalidade |
| --- | --- |
| `app/layout.tsx` | Carregamento dos estilos compartilhados |
| `components/estudapro/design.css` | Tipografia, superfícies, responsividade e organização do leitor |
| `components/estudapro/app.tsx` | Grupos de navegação, abertura direcionada de PDF e sincronização do filtro de período |
| `components/estudapro/context.tsx` | Contrato opcional de documento/página na navegação |
| `components/estudapro/dashboard.tsx` | Prioridade às ações do dia e indicadores adicionais expansíveis |
| `components/estudapro/study-targets.tsx` | Ações do dia no modo de metas |
| `components/estudapro/today-study.tsx` | Bloco de ações do dia e consulta de PDFs autenticada |
| `lib/today-study.ts` | Seleção de pendências e material retomável |
| `components/estudapro/pdf-reader.tsx` | Biblioteca, ferramentas e painel de anotações/cartões |
| `components/estudapro/flashcards.tsx` | Editor, inversão e acesso à fonte |
| `tests/core.test.ts` | Regressões de planos, revisões, metas e retomada de PDFs |
| `docs/DESIGN-TABLET.md` | Registro da entrega |

## Verificação

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit --incremental false`.
- Testes: `node scripts/test.mjs` — 57 aprovados, incluindo os 3 novos testes de seleção de ações e PDFs. A suíte existente cobre persistência, isolamento, flashcards, histórico de anotações e eventos de entrada.
- Motor: `node scripts/test-pdf-engine.mjs` — PDF de duas páginas, texto extraído, canvas e rotação aprovados.
- Compilação: helper oficial `build-site.mjs` do Sites.
- Runtime: `node scripts/test-runtime.mjs` — executado sobre o Worker compilado, com D1/R2 isolados para testes.
- `git diff --check`.

A prévia local apresentou a tela de login. Não houve sessão autenticada para validar visualmente as telas internas no navegador. Não foram inseridos dados de demonstração na aplicação nem alterada a autenticação para contornar essa limitação.

## Conferência no Galaxy Tab S6 Lite

1. Abra a versão privada com sua conta e confira dashboard, filtros e os dois modos de estudo.
2. Em paisagem e retrato, abra um PDF real já existente, alterne anotações/flashcards e teste o modo de foco. Confira se os controles e o texto estão confortáveis com o tamanho de fonte do seu Android.
3. Use a S Pen para desenhar, sublinhar, apagar e desfazer/refazer. Navegue com os dedos no modo “Caneta · dedo navega”; confira o comportamento com a palma apoiada sem presumir rejeição automática.
4. Converta uma marcação em cartão, inverta pergunta/resposta, salve e abra a fonte pelo cartão. Reabra o PDF para verificar posição e marcações.
5. Com um PDF extenso, navegue entre páginas distantes e observe fluidez e consumo de memória. O teste físico no equipamento de 4 GB permanece pendente.
6. Após conferir o design, retome a etapa Android/Capacitor e suas pendências; esta entrega atualiza a versão web privada.
