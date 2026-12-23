# Cores por função — EstudaPro

Proposta aprovada pelo usuário e implementada em 26/10/2026.

## Mapa visual

| Grupo | Uso | Cor clara | Texto no tema escuro |
| --- | --- | --- | --- |
| Conteúdo | PDFs, disciplinas e ações de leitura | `#255DCE` | `#8AB4FF` |
| Estudo | Iniciar/retomar estudo e cronômetro em execução | `#087866` | `#6EE0C6` |
| Prática | Flashcards, questões e revisões | `#7543C5` | `#C3A5FF` |
| Planejamento | Agenda, metas e concursos | `#996008` | `#F4C975` |
| Análise | Desempenho e relatórios | `#087187` | `#79D5E7` |
| Atenção | Exclusão e descarte | `#BC3344` | `#FF9AA7` |

Verde e turquesa foram discretamente escurecidos em relação à proposta para garantir contraste nos fundos suaves. Os pares definidos para texto normal têm contraste calculado mínimo de 4,56:1 nos fundos avaliados. Este cálculo não substitui auditoria completa de acessibilidade do aplicativo.

Navegação selecionada combina cor, fundo, indicador lateral e `aria-current`. Ferramentas do leitor combinam cor, fundo, indicador inferior, `aria-pressed` e rótulo visível. O cronômetro mantém nomes dos estados e distingue leitura ativa (verde), pausas/bloqueio/limite (âmbar) e indisponibilidade (neutro).

A tinta das anotações mantém suas cinco cores existentes (amarelo, verde, azul, rosa e roxo), independentemente da identidade das ferramentas. Borracha e histórico continuam neutros. A região de tinta tem identificação própria. A mudança não altera os dados salvos, o reconhecimento de caneta/toque, a renderização de páginas ou a contagem do tempo.

## Arquivos

- `components/estudapro/function-colors.ts`: mapeamento tipado de módulos e diálogos.
- `components/estudapro/function-colors.css`: paleta, temas, seleção, ferramentas e estados.
- `app/layout.tsx`: importação dos estilos.
- `components/estudapro/app.tsx`: cores da navegação, conteúdo e diálogos.
- `components/estudapro/primitives.tsx`: opção de cor funcional para diálogos.
- `components/estudapro/today-study.tsx` e `dashboard.tsx`: ações de estudo, planejamento, revisão e leitura.
- `components/estudapro/pdf-reader.tsx`: identificação das ferramentas e ações de flashcards.
- `components/estudapro/pdf-reading-timer.tsx`: estados visuais e descarte destrutivo.
- `components/estudapro/pdf-annotation-editor.tsx` e `flashcards.tsx`: cores das ações e diálogos de cartões.
- `docs/images/function-colors-reader.jpg`: captura da prévia isolada com PDF sintético.

## Verificação

- 67 testes existentes aprovados, incluindo isolamento de dados, anotações, borracha, desfazer/refazer, flashcards e cronômetro.
- TypeScript sem emissão, verificação de whitespace e compilação de produção.
- Componentes reais em prévia isolada: navegação, cartões de ações, leitor, seleção de ferramenta e pausa/retomada do cronômetro; temas claro e escuro.
- Leitor sem transbordamento horizontal da página em 320, 390, 600, 800, 1024 e 1280 pixels CSS. A barra de ferramentas mantém sua rolagem horizontal própria.
- Contraste calculado para os pares definidos de texto/fundo claro, texto/fundo escuro e texto branco/botões sólidos.
- A prévia usou estado vazio e PDF sintético, sem acesso a dados reais ou gravação em serviços. Os arquivos temporários foram removidos antes da compilação e não integram a publicação.

Pendências: validar a aparência no Galaxy Tab S6 Lite físico e o fluxo autenticado com a conta do usuário. A validação visual não foi uma nova auditoria de autenticação ou concorrência entre abas. Nenhum APK foi gerado nesta etapa.
