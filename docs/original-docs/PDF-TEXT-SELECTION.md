# Seleção de texto — 22/11/2026

## Uso

- Mouse: arraste em qualquer direção ou use duplo clique para selecionar uma palavra.
- Toque: pressione uma palavra por aproximadamente 450 ms para iniciar.
  Movimento maior que 10 px antes desse prazo cancela a pressão e permite rolagem nativa.
- S Pen: na ferramenta Ler/selecionar ou Marca-texto, arraste para selecionar.
  Ferramentas de tinta, texto e borracha continuam com seu tratamento anterior.
- Arraste as alças para ajustar. A área de toque de cada alça tem 44 × 44 px.
  Setas esquerda/direita permitem ajuste por caractere dentro do fragmento atual.
- Confirme em **Marcar seleção**. O marca-texto não é mais salvo automaticamente
  ao soltar o mouse, permitindo corrigir o trecho antes de gravar.
- Zoom, rotação, troca de ferramenta e saída limpam a seleção transitória.

## Implementação

PdfSelectionHandles mantém Range transitório; não altera APIs, permissões ou dados.
Hit-testing usa caretPositionFromPoint/caretRangeFromPoint, restrito à camada textual,
com fallback por geometria dos caracteres do span mais próximo. Os ajustes via
alças e S Pen ficam restritos à página da extremidade, evitando saltos para outros
documentos. Mouse mantém seleção nativa, inclusive reversa, múltiplas linhas e cópia.

selectedNodeRange intersecta o Range real com cada nó textual: trata endpoints
em elementos, sem incluir o conteúdo inteiro de spans parcialmente selecionados.
Caracteres compostos e emoji não são divididos nos ajustes por teclado/fallback.
Eventos selectionchange são agrupados por frame. Não são renderizadas/indexadas
novas páginas para seleção; a virtualização existente permanece.

## Validação

- 77 testes unitários aprovados, incluindo limites Unicode e palavras acentuadas.
- TypeScript aprovado.
- Navegador em fixture isolada usando os componentes/helpers reais: arraste reverso,
  alça final, recorte de nós parciais, endpoints em elementos e exclusão de texto
  externo aprovados.
- Eventos de toque simulados: pressão longa seleciona palavra; movimento e
  pointercancel impedem seleção acidental.
- Fixture reproduzível: examples/pdf-selection (não faz parte do site publicado).

## Limites

Os testes de toque simulados não substituem o teste no Tab S6 Lite/S Pen real.
Não há garantia de rejeição de palma. A ordem de leitura em PDFs com colunas
continua dependendo da camada textual; não foi implementada análise semântica
de colunas. PDFs sem texto exigem OCR. Lupa, auto-rolagem durante o ajuste
e menu contextual expandido não fazem parte desta etapa.
