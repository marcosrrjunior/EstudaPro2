# Revisão da interface — 25/10/2026

Revisão do leitor de PDF, cronômetro, diálogos e estilos compartilhados, preservando a identidade azul, as funções existentes e o acesso privado.

## Ajustes

| Problema encontrado | Alteração |
| --- | --- |
| Estado do cronômetro dependia do ícone ou tooltip | Rótulo visível: Em leitura, Pausado, Inativo, Em espera ou indisponibilidade; o nome acessível mantém a descrição completa. |
| Rótulos podiam deslocar os controles do cabeçalho | Largura estável do contador e grade responsiva; todos os controles continuam disponíveis. |
| Painel de ferramentas usava deslocamentos fixos | Painel ancorado abaixo da própria barra, acompanhando sua posição real. |
| Confirmação exigia converter toda a duração para segundos | Campos separados de minutos e segundos; o valor enviado continua em milissegundos e limitado ao tempo contado. |
| Janela do cronômetro extensa | Orientações detalhadas em uma seção expansível; Retomar leitura como ação principal e registro com confirmação. |
| Títulos longos e ações de formulários estreitos | Quebra segura, botão de fechar sem encolher, ações com quebra de linha e descrição do PDF limitada visualmente a duas linhas. Texto integral preservado no DOM e no tooltip. |
| Textos secundários pequenos | Melhorias em configurações, tabelas, métricas, privacidade e assistente. |
| Seleção de modo e avisos pouco legíveis no tema escuro | Cores de texto mais claras e tratamento específico para avisos. |
| Descrição das funções estava desatualizada | Configurações agora reconhecem PDFs, marcações, flashcards e cronômetro de leitura já disponíveis. |

## Conferência visual

Componentes reais executados em uma prévia local isolada com PDF sintético de duas páginas e conta de teste vazia. Nenhuma chamada a dados reais foi permitida. As APIs de UUID e exclusão entre abas foram substituídas somente nesse ambiente HTTP de teste, que não valida autenticação nem concorrência entre abas.

Cabeçalho medido em larguras de 320, 390, 600, 800, 1024 e 1280 pixels CSS: sem transbordamento horizontal ou sobreposição entre contador e ações. Nas três maiores larguras, altura de 56 pixels. Telas estreitas distribuem os controles em linhas adicionais.

Verificados: abertura do PDF de teste, barra rolável, painel de opções abaixo da barra, abertura/fechamento do cronômetro, formulário com minutos e segundos, título longo e configuração em tema escuro. Diálogo do cronômetro a 390 pixels: conteúdo horizontal igual à largura interna, sem corte lateral.

Os arquivos temporários da prévia não integram a publicação. A conferência não substitui o teste com conta autenticada, dados reais, S Pen e teclado virtual no Galaxy Tab S6 Lite.

## Arquivos alterados

- `components/estudapro/design.css`: legibilidade, diálogos, formulários, toque e tema escuro.
- `components/estudapro/pdf-workspace.css`: cabeçalho, contador e posicionamento das opções.
- `components/estudapro/pdf-reader.tsx`: contêiner de ancoragem das ferramentas.
- `components/estudapro/pdf-reading-timer.tsx`: estado visível, confirmação e orientações.
- `components/estudapro/primitives.tsx`: descrição integral disponível em tooltip.
- `components/estudapro/analytics.tsx`: descrição atual das funcionalidades.
- `docs/PDF-READING-TIMER.md`: atualização das instruções de duração.

Verificações de código: TypeScript, suíte existente de testes e compilação oficial do site. Não houve alteração de banco, autenticação, persistência de PDFs ou mecanismo de anotações.
