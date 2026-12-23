# Refinamento visual do leitor — 07/11/2026

Modo leitura inicial com ferramentas recolhidas. Botão de caneta alterna leitura e anotação. Barra flutuante com cores e espessuras contextuais, busca compacta com contador e trecho recolhível, painel lateral com cartões e indicador discreto de página. Estilos limitados ao leitor; PDF permanece opaco.

A busca destaca as correspondências na camada de texto das páginas já montadas e acompanha a ocorrência ativa. Não persiste destaques da busca nem cria canvases adicionais. Mantidos os limites existentes de virtualização, autenticação, persistência e ferramentas.

Validação: TypeScript, 75 testes unitários e compilação web aprovados. Revisão em navegador com o componente real e PDF sintético isolado: busca em duas páginas, navegação, fechamento, alternância leitura/anotação e larguras 1024 e 320 px. Dados de teste não foram enviados à conta e a página temporária foi removida antes do empacotamento. Sem validação física da S Pen ou APK.
