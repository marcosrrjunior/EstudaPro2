# Edição das informações do PDF

Em Meus PDFs, o botão de lápis “Editar informações” abre título e disciplina, incluindo “Sem disciplina”. São os campos de cadastro disponíveis no envio. O nome original do arquivo é exibido apenas como referência; o conteúdo binário não é substituído.

O PATCH autenticado verifica propriedade do PDF e da disciplina, origem, tamanho do corpo, validação e revisão concorrente. Apenas título, disciplina, revisão e data de atualização mudam. Em conflito, o formulário permite carregar a versão atual antes de salvar novamente.

Arquivo, posição de leitura, anotações, flashcards e sessões existentes são preservados. Flashcards já criados mantêm a disciplina e o título de origem que possuíam ao serem criados. A busca e os filtros da biblioteca refletem o novo cadastro; um aviso informa que o PDF pode sair do filtro atual.

Verificação: tipos, suíte unitária e integração no Worker compilado com D1/R2 isolados. Testes incluem troca e remoção de disciplina, recarga, propriedade, conflito, rejeição de campos extras e preservação byte a byte do arquivo e dos flashcards.
