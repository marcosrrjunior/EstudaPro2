# Cronômetro de leitura de PDF

## Uso

Ao abrir um PDF pela primeira vez, a contagem começa quando o documento termina de carregar. O contador no cabeçalho abre as configurações e a confirmação de registro. O botão ao lado pausa ou retoma manualmente.

- Inatividade padrão: 5 minutos; opções de 2, 5, 10 minutos ou desativada.
- Rolagem, controles de página/zoom, teclado de navegação e contato/arraste no documento renovam a atividade. Apenas mover o cursor sem pressionar não renova.
- O prazo de tolerância é contado; o período posterior ao prazo não é. A primeira interação após a pausa inicia outro trecho, sem preencher a lacuna.
- Ocultar a aba pausa a contagem. Ao voltar, interagir com o documento retoma. Pausa manual e abertura das configurações exigem Retomar.
- Rascunhos por usuário e PDF são guardados neste navegador a cada 5 segundos e na saída/ocultação. Reabrir recupera o acumulado, pausado, sem contar o período fechado. Fechamento abrupto pode perder os últimos 5 segundos; armazenamento indisponível mostra aviso.
- Registrar estudo exige confirmar concurso, disciplina e tempo líquido (reduzível em minutos e segundos). Só então o tempo entra no histórico existente da conta e fica disponível em outros dispositivos.
- O cronômetro termina em 12 horas líquidas. Registrar ou descartar o rascunho permite iniciar uma nova leitura.

## Integridade e desempenho

A contagem usa um relógio monotônico com origem ajustada ao horário do servidor. Os cálculos limitam atrasos de execução ao prazo de inatividade. A precisão de suspensão/bloqueio de tela depende dos eventos de visibilidade e do relógio disponibilizados pelo navegador; o valor é uma estimativa de leitura, não uma medição de atenção. Nenhuma permissão de sensores é solicitada.

Web Locks permite somente um leitor contabilizando por conta neste navegador/origem. Uma segunda aba continua lendo PDFs, mas aguarda o encerramento do outro leitor para obter o cronômetro. Sem essa API, a contagem fica indisponível com explicação. Rascunhos não são sincronizados entre dispositivos.

Sessões existentes em execução ou pausadas bloqueiam outra contagem. O estado do servidor é atualizado a cada 30 segundos enquanto a aba está visível. Ao salvar, as restrições transacionais do banco impedem sobreposição inclusive entre dispositivos. A verificação considera todo o intervalo início/fim, incluindo lacunas de pausa; um conflito preserva o rascunho para conferência, sem somá-lo duas vezes.

O identificador do rascunho também identifica o registro confirmado. Reenvio idêntico retorna o mesmo estudo e não duplica auditoria; payload diferente com o mesmo identificador é rejeitado. Autenticação da rota, propriedade do PDF, vínculos de concurso/disciplina/assunto, duração e datas são validados no servidor. Dados reais existentes permanecem intactos; não há migração nem novas dependências.

O componente do cronômetro atualiza a própria interface uma vez por segundo, sem redesenhar as páginas do PDF. Eventos de caneta não provocam gravação ou renderização React a cada amostra. Observadores passivos não impedem os gestos existentes. O orçamento de canvases, a virtualização, as anotações e os flashcards permanecem no fluxo atual.

## Arquivos

- `components/estudapro/pdf-reading-timer.tsx`: contagem, recuperação, exclusão mútua, controles e confirmação.
- `lib/pdf-reading-timer.ts`: cálculo puro do tempo e restauração segura.
- `lib/pdf-reading-service.ts`, `lib/service.ts`: registro autenticado e idempotente.
- `components/estudapro/pdf-reader.tsx`, `pdf-workspace.css`: integração compacta e adaptação de largura.
- `components/estudapro/context.tsx`, `app.tsx`: identidade da conta para separar rascunhos locais.
- `tests/pdf-reading-timer.test.ts`, `tests/core.test.ts`: relógio, persistência, isolamento, validação, reenvio e sobreposição.
- `scripts/test-runtime.mjs`: exercício da nova ação nas rotas compiladas com D1/R2 isolados.

## Validação e pendências

Comandos: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node scripts/test.mjs`, build oficial Sites e `node scripts/test-runtime.mjs`.

Prévia local: a tela de login foi verificada; o fluxo autenticado não foi exercitado visualmente nesta sessão. Antes da etapa Android, conferir no Galaxy Tab S6 Lite: S Pen e rolagem por dedo, pausa de 2 minutos, bloqueio/desbloqueio, duas abas, recarga com rascunho e confirmação de tempo. Isso não substitui teste físico do WebView. Nenhum APK foi gerado nesta alteração.
