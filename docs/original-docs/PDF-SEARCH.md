# Busca no leitor — 03/11/2026

Lupa no cabeçalho e Ctrl/⌘+F abrem um painel recolhível. Enter ou lupa pesquisa o texto extraível do PDF, sem distinguir maiúsculas/minúsculas, mantendo acentos. Exibe contador, trecho com termo destacado e navegação anterior/próximo para a página correspondente. O termo aparece destacado no trecho recolhível e sobre a camada de texto das páginas montadas; a ocorrência ativa recebe cor e contorno próprios. Esses destaques são temporários e não alteram as anotações salvas. Escape fecha o painel.

Extração sequencial, uma página por vez, com liberação de recursos, cancelamento ao fechar/alterar termo e limite de 1.000 ocorrências. Não cria canvases, não mantém o texto de todo o documento em memória e não grava consultas nem altera anotações. Páginas ilegíveis são contabilizadas; imagens sem camada de texto precisam de OCR, ainda não implementado. Resultados dependem da ordem e separação do texto no PDF.

Arquivos: lib/pdf-search.ts; components/estudapro/pdf-search.tsx; components/estudapro/pdf-search.css; components/estudapro/pdf-reader.tsx; tests/pdf-search.test.ts; tests/core.test.ts.

Validação: 75 testes unitários aprovados (4 novos: correspondências literais, páginas com falha, cancelamento e limite); TypeScript; build web. Revisão do componente em navegador com documento simulado isolado: busca, avanço/retorno, fechamento, layouts 1024 e 320 px; sem overflow horizontal a 320 px. Sem teste físico no tablet ou busca sobre PDFs reais da conta. Nenhum dado de teste salvo na conta. Sem APK nesta alteração.

Teste adicional com PDF.js real e PDF de duas páginas: ocorrência encontrada na página correta. Regressão Worker/D1/R2 aprovada, incluindo persistência, autenticação, PDFs, anotações e flashcards.
