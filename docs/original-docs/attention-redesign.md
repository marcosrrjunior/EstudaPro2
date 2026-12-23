# Reformulação orientada à atenção

Implementado com base nos documentos de design fornecidos pelo proprietário:
- Hoje como entrada: atividade real do planejamento ou meta, início em um toque e opção de cinco minutos.
- Sessões reais pelo endpoint existente, sem nova base ou substituição de dados.
- Foco com contagem regressiva, pausa/retomada, conclusão pelo formulário existente e extensão de cinco minutos.
- Densidades mínima, padrão e completa; indicadores anteriores preservados em seção expansível.
- Ideias e rascunho persistidos localmente com chave por usuário, com aviso em falha de armazenamento.
- Navegação prioriza Hoje, Semana, Edital e Revisões sem retirar os demais destinos.
- Superfícies sólidas, contraste, alvos maiores fora do PDF, foco de teclado, tipografia local Lexend/Atkinson, preferência de tema do sistema na primeira visita.
- Mantida a geometria do leitor, virtualização, ferramentas, autenticação e backend.

Limites desta entrega:
- Ideias e duração não sincronizam entre dispositivos. Sessões continuam no servidor.
- Não foi implementado modo offline com fila de operações, notificações, compartilhamento com pessoa de apoio ou reorganização automática após ausências.
- Não há alegação de conformidade integral WCAG: precisa de auditoria e testes de uso.
- Prévia autenticada indisponível no navegador de QA (tela de login). Validar no uso real: começar/pausar/retomar/finalizar, zoom 200%, tablet com S Pen e tema escuro.
- Fontes não alteram o conteúdo renderizado dos PDFs.

## Continuação: Semana e preferências
- Semana com navegação por dias, até três atividades iniciais e expansão explícita; espaço livre sem cobrança.
- Apenas o planejamento mais recente de cada concurso compõe a visão semanal. Histórico e edição completa continuam acessíveis.
- Respeito aos filtros de concurso e disciplina na sugestão da tela Hoje; assunto de sessão ativa não é substituído pelo próximo assunto.
- Configurações: três tamanhos de texto, fonte do sistema ou Lexend/Atkinson, redução manual de movimento inclusive nas transições WAAPI.
- Preferências validadas e armazenadas por conta/navegador, com atualização entre abas.
- Testes: 81 aprovados, incluindo regressões para seleção de planos e leitura de preferências inválidas.

## Continuação: edital e revisões
- Revisões separadas em pendentes até hoje, futuras e histórico, mantendo filtros e ações de edição/registro/exclusão.
- Exibição progressiva de três revisões ou assuntos por vez. Subassuntos inicialmente recolhidos; buscas continuam abrangendo o catálogo completo.
- Duração do foco guardada por conta e sessão; retomada usa a duração do planejamento quando não há ajuste local.
- Testes adicionais para datas-limite da fila de revisões, filtros e validação das durações armazenadas.
- Continua pendente validação visual autenticada; nenhuma alteração no backend ou nos dados existentes.

## Continuação: navegação e ideias
- Barra inferior em telas até 640 px: Hoje, Semana, Edital, Revisões e Mais. Mantida oculta no PDF e no modo foco, inativa enquanto um diálogo/menu está aberto.
- Espaço inferior e área segura reservados para não cobrir conteúdo; cores claras e escuras.
- Ideias: busca, exibição em grupos de três, edição, cópia e download TXT. Dados permanecem locais, por conta, sem promessa de sincronização.
- Teste visual autenticado e testes físicos no tablet continuam pendentes.

## Simplificação aprovada: voltar ao básico
- Entrada substituída por retomada do PDF, próxima atividade e três números reais. Sem gráficos ou seleção de densidade na entrada.
- Navegação principal: Início, Materiais, Revisar, Planejamento e Configurações. Cronômetro dedicado, foco anterior, revisão espaçada, edital, disciplinas, questões, painel completo, análises, relatórios e assistente preservados em Recursos avançados.
- Revisar reúne Cadernos e Flashcards, preservando destinos e links anteriores.
- Planejamento simples cria atividades como metas de uma tarefa via serviço existente; não altera o modo de gestão nem converte registros anteriores. Planos e metas existentes continuam visíveis. Controles completos recolhidos.
- Organização de disciplinas acessível a partir dos materiais e planejamento.
- Modo foco da entrada apenas recolhe a navegação; nenhuma sessão é iniciada ao acioná-lo.
- Sem migrações, exclusões de dados ou alterações nas ferramentas de anotação do leitor.
- Limite: revisão visual autenticada e teste físico no tablet continuam pendentes.

## Áreas integradas
- Planejamento reúne Semana, Concursos e editais, Disciplinas e assuntos.
- Revisar reúne Cadernos, Flashcards e Revisões programadas.
- Desempenho reúne análises, relatórios, assistente e resumo geral.
- Início reúne retomada de material e um único painel de estudo com cronômetro e foco. Os destinos antigos study/focus abrem esse painel, sem criar outra sessão.
- Itens integrados removidos da lista de Recursos avançados; seleção do menu e identificação da área seguem o grupo, inclusive em links antigos e navegação móvel.
- Mapeamentos de rotas cobertos por teste; 84 testes existentes e novos aprovados. Sem alteração de armazenamento, autenticação ou dados.


## Escopo essencial — PDFs, Flashcards e Cadernos
- As entradas principal e /leitor compartilham a mesma navegação com três áreas. Links antigos voltam à biblioteca de PDFs.
- Removidos da interface: planejamento, edital, concursos, metas, sessões, desempenho, relatórios, assistente e configurações avançadas. Sem exclusão de dados históricos ou alterações nas permissões.
- Disciplinas permanecem como categorias simples dos materiais; criação sem concurso.
- Cronômetro do PDF conserva pausa por inatividade e salvamento local, sem registro de sessões de estudo. Seu tempo não sincroniza entre dispositivos.
- Leitura, busca, marcações, flashcards e cadernos mantêm os serviços autenticados existentes.


## Biblioteca de PDFs em pastas
- Pastas pessoais, Todos os documentos e Sem pasta, com navegação por caminho e contagens. Pastas em um nível nesta etapa.
- Criar, renomear, excluir somente a pasta e mover documentos; envio na pasta aberta. Se a organização após o envio falhar, o PDF permanece em Sem pasta com aviso.
- Pastas e vínculos persistidos em D1, isolados por conta. Arquivos continuam no R2 com os mesmos identificadores, marcações e referências.
- Migração 0009 adiciona tabelas e proteção de proprietário. Excluir pasta remove somente os vínculos; não exclui PDFs.
- Testes com SQLite e Worker cobrem isolamento, origem, persistência, conflitos, movimentação e preservação dos dados.


## Layout da biblioteca
- Pastas em cartões compactos; PDFs em lista com título, disciplina, tamanho e última posição de leitura.
- Busca e disciplina reunidas na biblioteca; aparência disponível no cabeçalho.
- Ações secundárias nos menus de cada pasta/documento, fechando ao escolher ação, clicar fora ou pressionar Escape.
- Alvos de toque de 44 px, títulos longos com quebra de linha, lista adaptada a tablet/celular e foco de teclado visível.
- Alteração de apresentação; persistência, arquivos e serviços existentes preservados.


## Adaptação para computador
- A partir de 1180 px: pastas na lateral e documentos na área principal, com largura de trabalho ampliada e colunas estáveis.
- Layout compacto anterior mantido em telas menores; alvos de toque preservados.
- Ordenação por nome ou atualização recente; tecla / foca a busca fora de formulários, diálogos e do leitor aberto.
- Realce ao passar o mouse e maior largura para os cadernos no desktop.


## Direção Bauhaus
- Azul, vermelho e amarelo identificam PDFs, flashcards e cadernos. Tipografia sem serifa forte, cantos retos, linhas estruturais e sombras sólidas.
- Navegação integralmente colorida, cartões e formulários com fundos sólidos, áreas de leitura neutras.
- Tema aplicado à biblioteca, flashcards, cadernos, controles do leitor e entrada. Modo escuro e redução de movimento preservados.
- Nenhuma mudança nos dados, autenticação ou serviços.
