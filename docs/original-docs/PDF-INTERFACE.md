# Leitor de PDF — interface baseada na referência enviada

22/10/2026. Referência visual: imagem 1000004691.jpg fornecida pelo usuário.

## Experiência

- Abertura em modo de foco, ocupando a área da aplicação; botão de retorno aos PDFs e opção de sair do foco. Não usa nem simula a barra do sistema Android.
- Cabeçalho claro com título do material e atalhos de anotações, flashcards, foco e mais opções.
- Barra escura em uma única linha com seleção, texto, caneta, marca-texto, borracha, sublinhado, cinco cores, espessuras de 2/4/6 px, desfazer/refazer, entrada por dedo/caneta, opções e ajuda. A barra rola horizontalmente quando necessário. Ícones têm nomes acessíveis e dicas; alvos de toque de 44 px.
- Espessuras restantes, modo da caneta e configuração da borracha continuam no painel “Opções da ferramenta”. Clicar fora fecha o painel; Escape dentro dele fecha e devolve foco ao botão.
- Menu “Mais opções” reúne registro de estudo, download do PDF original e texto extraído da página. Escape dentro do menu o fecha; clique fora também.
- Navegação por página e zoom na faixa inferior. Documento ocupa o espaço entre as faixas; estado de salvamento continua visível.
- Painel de anotações e flashcards preservado. Conversão e inversão de pergunta/resposta mantidas.
- Caneta anota e dedo navega por padrão. O botão de mão alterna o modo; a ajuda informa que não há garantia de rejeição de palma.

## Arquivos

- `components/estudapro/pdf-reader.tsx`: reorganização dos controles, menus e abertura em foco.
- `components/estudapro/pdf-workspace.css`: aparência e disposição responsiva do leitor.
- `app/layout.tsx`: carregamento do estilo específico do leitor.
- `docs/PDF-INTERFACE.md`: registro desta alteração.

Não houve alterações nas APIs, esquema de dados, autenticação, persistência, geometria das marcações, virtualização ou orçamento de memória dos canvases. A paleta existente foi preservada para manter compatibilidade com as marcações salvas.

## Validação e limites

57 testes de regressão aprovados, incluindo entrada por caneta/toque, limites de memória, persistência de marcações e flashcards. Verificação de TypeScript, diff e compilação de produção realizadas.

A validação visual autenticada e o teste físico no Galaxy Tab S6 Lite permanecem pendentes; a prévia local disponível anteriormente exigiu login. Não foram criados dados fictícios na conta nem alterada a autenticação para permitir a inspeção.
