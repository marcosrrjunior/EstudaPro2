# EstudaPro — decisões da versão 0.1

## Correção do espaço vazio na área principal

O CSS completo do visualizador PDF.js continha uma classe global `.sidebar` com `position: relative`, que sobrescrevia o menu fixo do EstudaPro quando o módulo era carregado. O menu passava a ocupar espaço no fluxo da página e empurrava toda a área principal para baixo. A importação do visualizador completo foi substituída somente pelos estilos da camada de texto, com licença preservada e seletores restritos a `.pdf-reader .pdf-page .textLayer`, incluindo rotações. Não há estilos globais do PDF.js aplicados ao shell da plataforma.

## Atualização de 17/10/2026 — leitor privado de PDF

O módulo `#pdf` adiciona armazenamento de materiais com R2 (`BUCKET`), metadados relacionais em `pdf_documents` e leitura com PDF.js 6.4.299 no cliente. A nova migration é aditiva e não altera registros existentes. Triggers impedem associar PDFs a disciplinas de outro proprietário. Nenhum conteúdo é enviado a um visualizador externo; worker, fontes, CMaps, perfis de cor e WASM acompanham o próprio Site.

As rotas exigem a identidade Sites/ChatGPT, verificam o proprietário antes de ler ou alterar um documento e não expõem a chave do objeto nas listagens. Uploads usam corpo binário, limite efetivo de 20 MB, assinatura `%PDF-`, hash SHA-256 e identificador de envio para repetição segura. Cada tentativa escreve um objeto com chave própria, evitando sobrescrever arquivos em requisições concorrentes. Falhas de inserção descartam o objeto da tentativa que perdeu a disputa. A conta admite até 200 PDFs.

Downloads autenticados suportam intervalos simples de bytes, pedidos HEAD, cache privado desativado, `nosniff` e disposição de arquivo com nome codificado. O progresso usa número de revisão para impedir sobrescrita silenciosa entre abas. O total de páginas é reportado pelo leitor; trata-se de posição de navegação, não de evidência de conclusão, estudo ou aprendizagem. Nenhuma abertura de PDF modifica as sessões ou horas do dashboard.

O leitor renderiza uma página por vez, limita pixels do canvas e oferece uma camada de seleção de texto, além de texto extraível em uma seção acessível. O modo de foco prende o foco no leitor e permite sair por Escape. PDFs criptografados podem solicitar senha somente em memória durante aquela abertura. Não há interpretação de ações JavaScript do documento, camada de formulários ou XFA habilitado, OCR, edição ou marcações nesta versão.

Excluir um PDF remove o objeto antes dos metadados, permitindo repetir a exclusão se o banco falhar após apagar o arquivo. A exclusão completa da conta inclui os objetos privados; se R2 estiver indisponível, a operação retorna erro em vez de descartar somente os metadados. O backup JSON contém metadados de PDFs, e os bytes originais são obtidos por download individual.

Testes cobrem limites e isolamento em SQLite real, renderização de um PDF de duas páginas com texto e rotação usando a mesma versão do PDF.js em Node, e o ciclo HTTP completo em Worker/Miniflare com R2. Não foi executado navegador: `control-browser` continua indisponível nesta sessão. O comportamento visual, seleção de texto e compatibilidade por navegador não recebem certificação com base apenas nesses testes.

Referências da implementação: https://mozilla.github.io/pdf.js/examples/ e https://mozilla.github.io/pdf.js/api/ .

## Atualização de 15/10/2026 — fluxo mínimo da Fase 1

O acesso anteriormente público foi alterado explicitamente, a pedido do usuário, para modo `custom` com somente o proprietário, sem visitantes ou grupos. A publicação utiliza a operação privada do Sites.

Uma orientação baseada nos registros salvos acompanha concurso → disciplinas vinculadas → disponibilidade confirmada → plano persistido → primeira sessão concluída. Não basta existir uma disciplina no catálogo: é necessário seu vínculo com o concurso. A tela permite registrar uma sessão manual a partir da tarefa do plano, preserva esse vínculo na edição e exibe a conclusão somente após o salvamento. Formulários nunca alimentam indicadores antes de serem enviados e confirmados no servidor.

Repetições do mesmo registro manual ou geração de plano com o mesmo identificador não criam novos registros. O mesmo identificador com outros dados é rejeitado. Datas impossíveis são rejeitadas antes de gerar um plano. Uma falha de leitura após salvar recebe aviso explícito e botão para atualizar, sem dizer que o salvamento falhou. Respostas atrasadas de leituras anteriores não substituem um estado mais recente. Respostas das APIs, inclusive erros, usam `private, no-store`.

Foram revisados os layouts de cinco etapas para celular, tablet e desktop, o foco do diálogo, o fechamento por Escape e a navegação por Tab do menu móvel. Barras de progresso anunciam um valor dentro dos limites ARIA. Não houve teste visual em navegador por indisponibilidade de `control-browser`; os testes de integração usam Miniflare com o Worker compilado, sem um navegador ou servidor de preview.

A conexão Supabase foi oferecida e recusada nesta solicitação. O usuário determinou continuar com os recursos disponíveis. Portanto, a persistência ativa continua D1 e a autenticação continua Sites/ChatGPT. Supabase permanece um requisito tecnológico pendente, não uma integração concluída. Nenhuma credencial de Supabase foi solicitada ou embutida no código.

## Escopo entregue

Fundação: identidade autenticada, base relacional privada, configuração inicial, CRUD de concursos, catálogo de disciplinas, pesos e limites por concurso, assuntos com árvore de até cinco níveis e vínculos compartilhados.

Produto principal: sessões manuais e cronômetro no servidor, pausas, revisão e confirmação do tempo líquido, planejamento persistido por blocos, registros de questões (inclusive total = 1), simulados com regra própria, revisões configuráveis e dashboard exclusivamente com registros concluídos.

Análise inicial: prioridades explicáveis, cobertura com evidências, replanejamento sob comando, metas pessoais, histórico de alterações, assistente determinístico, relatórios filtrados, CSV/XLSX, backup completo JSON e impressão para PDF.

Importação disponível: CSV com prévia humana e confirmação. Não há dados de demonstração, serviço de IA externo, credenciais no cliente nem armazenamento de registros em localStorage. O armazenamento do navegador contém somente a preferência visual.

## Adaptação tecnológica

O deploy nativo do Sites usa Cloudflare Workers. O frontend mantém React, TypeScript, rotas App Router e Tailwind com shadcn/ui; o starter fornece Vinext, a implementação da API Next.js sobre Vite, preservando `sites()` no build. Gráficos usam Recharts e ícones Lucide.

A identidade é fornecida pela autenticação ChatGPT/Sites. O banco D1 é relacional, baseado em SQLite, gerenciado pelo Sites; Drizzle fornece a descrição e geração de migrations. As operações usam SQL parametrizado e batches transacionais. PostgreSQL/Supabase e Prisma não foram provisionados, pois exigiriam um serviço externo e outra integração de identidade. D1 não implementa RLS de PostgreSQL: o equivalente nesta aplicação é autorização no servidor para toda operação, consultas por `user_id`, validação de vínculos e triggers de propriedade. O browser nunca acessa o banco diretamente.

Esta implementação está preparada para Workers, não foi implantada ou validada na Vercel. A migração para Next.js nativo/Vercel exige substituir o adaptador D1, a autenticação e o build. Vinext está em beta; o build e a execução do Worker são verificados nesta versão.

## Organização

- `db/schema.ts`: 22 entidades normalizadas e índices.
- `drizzle/`: migrations versionadas, metadata e invariantes adicionais.
- `lib/types.ts`: contratos de frontend e domínio.
- `lib/validation.ts`: limites e schemas Zod.
- `lib/repository.ts`: acesso parametrizado, propriedade, leitura consistente e auditoria.
- `lib/service.ts`: comandos CRUD e transações de regras de negócio.
- `lib/domain.ts`: cálculos puros, distribuição, revisão, cobertura e prioridades.
- `lib/export.ts` e `lib/xlsx.ts`: projeções coerentes e OOXML.
- `app/api/`: rotas autenticadas, sem cache de dados pessoais.
- `components/estudapro/`: shell, formulários e módulos separados.
- `tests/core.test.ts`: testes de domínio e serviço com SQLite real.
- `scripts/test-runtime.mjs`: teste do Worker compilado e D1 em Miniflare, sem servidor de preview.

## Isolamento e integridade

O header de identidade é confiável apenas atrás do dispatch autenticado do Sites. Cada endpoint exige ID e e-mail autenticados; ambos são fornecidos pela plataforma. O ID estável é a chave do proprietário. Não se usa e-mail como identificador. O Site permanece privado.

Todos os registros são lidos com `user_id` obtido no servidor. IDs recebidos do browser são verificados contra o proprietário. Triggers impedem vínculos entre proprietários, assunto de outra disciplina, sessões simultâneas e sobreposição de intervalos. Chaves estrangeiras preservam os registros necessários ao histórico. As operações relacionadas são executadas em `batch()`, com rollback quando há falha. A auditoria registra valores anteriores e posteriores.

O timer usa timestamps do servidor, número de revisão e ID da operação. Uma transição concorrente recebe 409 e atualiza o cliente. Repetir a mesma operação não aplica o tempo outra vez. O relógio visual usa um offset calculado do timestamp do servidor. Suspensão e refresh não interrompem nem duplicam o estado persistido. Nenhuma sessão soma horas enquanto está ativa; finalizar exige confirmação. Limite líquido de 12 horas; o usuário pode reduzir tempo excessivo contado por uma aba esquecida. Descartar não soma horas.

Intervalos manuais com início + duração líquida são tratados como contínuos para a verificação de sobreposição. A fase posterior deverá permitir editar separadamente o intervalo de parede e as pausas de sessões manuais. O Pomodoro apresenta foco e contagem regressiva de pausa; o usuário pausa e retoma explicitamente, preservando a precisão das horas. Ele não força transições automáticas de estado.

## Indicadores

- Horas: soma de `elapsed_ms` em sessões `completed`. A data local do início atribui a sessão ao dia. Sessões que atravessam meia-noite não são divididas nesta versão.
- Semana: segunda a domingo, no fuso configurado.
- Questões: acertos / total, incluindo omissões no denominador. Simulados são avaliados separadamente por regras de pontuação próprias.
- Meta: realizado / objetivo; a barra visual é limitada a 100%, mantendo o valor real.
- Cobertura: tópicos folha, ponderados. Cadastrar não representa estudo. Iniciado exige sessão finalizada positiva; estudado exige confirmação de conclusão em uma sessão; consolidado exige também duas revisões em dias diferentes, recordação sem consulta, facilidade >= 3 e método ativo ou questões. Conteúdo compartilhado aproveita a evidência, mas horas globais não são duplicadas.
- Filtros: dashboard e relatórios de sessões usam a mesma seleção de registros. A prioridade considera o histórico inteiro do concurso e anuncia que o filtro temporal não se aplica a essa fila.
- Regularidade: dias com sessões finalizadas, contando até hoje ou ontem quando hoje ainda não foi estudado.

## Prioridades e revisão

Componentes na escala 0–1: deficiência = 1 - taxa de acertos; relevância = peso / maior peso; atraso = min(1, dias da revisão mais antiga / 30); lacuna = 1 - cobertura estudada; urgência = clamp(1 - dias até prova / 180). Pesos iniciais [30,25,20,15,10], ajustáveis. Desempenho requer pelo menos dez questões. Fatores ausentes são excluídos e os pesos remanescentes, renormalizados. É uma heurística documentada, sem previsão de aprovação ou retenção estimada.

Revisão: os intervalos são configuráveis. Falha ou facilidade < 3 retorna ao primeiro intervalo. Recordação ativa com facilidade >= 3 avança um intervalo até o último. Leitura passiva retorna ao primeiro intervalo e não comprova consolidação. Registrar a revisão não duplica horas; para contabilizar tempo de estudo, registra-se uma sessão de revisão.

## Planejamento

Orçamento = menor entre meta semanal e disponibilidade diária × dias disponíveis. A alocação distribui minutos respeitando mínimos e máximos configurados. Minutos excedentes aos máximos ficam fora do ciclo, sem criar horas artificiais. Ciclos alternam blocos de até 60 minutos. O cronograma semanal agrupa blocos por disciplina e dia. O modo híbrido inclui tarefas de revisão disponíveis na distribuição. No modo sequencial, apenas a disciplina principal recebe teoria; disciplinas com sessões anteriores mantêm questões/revisões, e disciplinas ainda não iniciadas aguardam sua vez. O algoritmo considera relevância/prioridade, dificuldade e extensão cadastrada.

O replanejamento move tarefas pendentes atrasadas para datas com capacidade, preservando `original_date`, IDs e auditoria. É acionado pelo usuário. Dispensa de tarefa é registrada explicitamente. Tarefas futuras e concluídas são preservadas. Não há agendamento automático em segundo plano.

## Exportações e segurança

CSV escapa aspas e neutraliza prefixos de fórmulas. XLSX cria ZIP OOXML com strings inline, sem avaliar fórmulas. O backup JSON inclui as 22 tabelas do usuário, inclusive pausas e toda a auditoria. PDF usa o diálogo de impressão e inclui todas as sessões filtradas, independentemente da paginação visível.

As mutações exigem JSON, verificam origem e validam entradas no servidor. Importação é limitada e pede confirmação humana. Dados textuais são renderizados por React sem HTML bruto. Nenhuma chave secreta é usada no frontend. Exclusão exige confirmação textual e remove somente os dados do usuário autenticado. Esta base não constitui auditoria jurídica completa da LGPD ou certificação WCAG: os controles implementados são autenticação, minimização, exportação/exclusão, navegação por teclado, foco visível, semântica, labels, dialogs com foco preso e redução de movimento.

## Próximas entregas

1. Horários fixos no cronograma e replanejamento automático com limites de backlog.
2. Importação de XLSX e extração assistida de editais PDF, com prévia editável e limites de arquivo.
3. Análises de incidência por banca/dificuldade, séries de desempenho e calendários de intensidade.
4. Questões individualizadas com referência própria e CRUD de resultados de simulados por disciplina.
5. Serviço opcional de IA com controle de custos e privacidade, preservando o motor básico sem IA.
6. PWA, sincronização offline e resolução explícita de conflitos.
7. Paginação de consultas no servidor para volumes maiores e testes visuais responsivos em navegador.

## Fontes técnicas

- https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- https://github.com/cloudflare/vinext
- https://developers.cloudflare.com/d1/worker-api/d1-database/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://orm.drizzle.team/docs/get-started/d1-new

As regras de prioridade e revisão são decisões explícitas deste produto baseadas no brief do usuário, sem apresentar validação clínica ou promessa científica para a heurística.


## Leitura contínua e anotações privadas

O leitor usa uma lista virtual de páginas: estima as dimensões a partir da página inicial, mede cada página exibida e conserva a âncora da rolagem quando dimensões, zoom ou rotação mudam. Somente a janela visível e uma pequena margem são renderizadas; cada canvas tem limite de quatro milhões de pixels. A posição salva continua sendo a última página efetivamente exibida, sem contabilizar horas de estudo.

A camada de texto PDF.js fornece os intervalos selecionados. O marca-texto recolhe retângulos dos nós de texto, agrupa fragmentos contíguos da mesma linha e mantém a citação textual. Há cinco cores fixas (amarelo, verde, azul, rosa e roxo). Caixas de texto são editadas em diálogo, incluindo posição, dimensões e fonte. O pincel aceita mouse, caneta e toque para traços livres de sublinhado. Em modo pincel, o toque desenha; o modo de leitura restaura a rolagem por toque. Páginas digitalizadas não passam por OCR e podem receber pincel e caixas de texto.

A geometria é normalizada na orientação original de exibição da página, independente do zoom. A rotação da interface transforma somente a apresentação. As anotações ficam em `pdf_annotations` (migração 0003), com proprietário, PDF, página, JSON validado e revisão. As rotas de anotação autenticam e autorizam cada requisição, usam respostas sem cache, validam origem nas mutações, limitam o corpo a 64 KiB e paginam a leitura em lotes de 100. Cada PDF admite até 2.000 anotações. POST com ID estável permite repetição sem duplicar; PATCH e DELETE verificam a revisão para evitar perda de alterações concorrentes. Triggers reforçam o vínculo de proprietário. A exclusão de PDF/conta remove anotações em cascata, e o backup JSON inclui os registros.

O cliente identifica salvamento pendente ou falha, oferece repetir/descartar e evita navegação interna com operações pendentes; o navegador avisa antes de fechar. Falhas não são apresentadas como sucesso. O arquivo original não é reescrito: o download atual entrega o PDF sem as anotações, conforme a interface informa.

Validação: tipos, testes SQLite e geometria/rotação/rolagem, renderização PDF.js, integração real do Worker com D1 e R2 e build de produção. A conferência visual e os gestos em navegador permanecem não verificados neste ambiente, onde o skill control-browser não está disponível.


### Linha reta, borracha e histórico

O pincel oferece modos livre e linha reta; esta última armazena somente as extremidades e usa o mesmo contrato de traço existente. A borracha atua sobre traços do pincel: o modo inteiro remove a anotação ao tocar qualquer parte dela, e o modo área calcula a interseção do traço com a cápsula varrida pelo ponteiro, incluindo a espessura desenhada. Os trechos restantes ficam em `paths` opcionais no JSON da anotação. O renderizador desenha cada parte separadamente, preservando os espaços apagados. Traços anteriores sem `paths` continuam válidos. O texto original, o marca-texto e as caixas de texto são preservados pela borracha.

Cada gesto de borracha ou marca-texto multipágina é um grupo no histórico; criação, edição e exclusão de outras anotações também participam. O histórico mantém até 50 ações em memória por abertura, com orçamento de aproximadamente dois milhões de caracteres e reinício após recarga das anotações ou descarte de uma operação com falha. Uma ação nova limpa refazer. Restaurar uma anotação excluída gera outro UUID e remapeia suas referências históricas, evitando reutilizar revisões antigas em outras abas. Undo/redo escrevem pelas mesmas rotas autenticadas, idempotentes e com revisão; não contornam conflitos nem mostram sucesso em falha. Enquanto houver salvamentos pendentes, undo/redo ficam indisponíveis. Até quatro requisições de anotação são enviadas de cada vez, sem a cota agregada de corpos de `keepalive`.

A geometria parcial é limitada a 128 fragmentos e 1.200 pontos por traço, além de 800 pontos por fragmento. O cliente rejeita uma alteração excessivamente fragmentada antes de enviar e conserva o desenho anterior. Cancelar o gesto não gera uma ação. Os atalhos Ctrl/⌘+Z, Ctrl/⌘+Shift+Z e Ctrl+Y atuam no leitor e preservam o histórico nativo de campos de texto e diálogos. A interface informa o alcance da borracha e do histórico. Validação automatizada inclui recortes rápidos, múltiplos recortes, rotação/zoom, compatibilidade dos traços existentes, agrupamento do histórico, IDs restaurados e persistência por PATCH/DELETE/POST com conflitos de revisão.

## Gestão por metas — 18/10/2026

A preferência persistida `study_mode` alterna entre horas e resultados. A migração 0004 mantém o padrão anterior de horas para contas existentes e acrescenta `study_targets` e `study_target_entries`, com proprietário e vínculos validados. Não transforma horas existentes em resultados. Na interface, o seletor aparece no dashboard, planejamento, estudo, relatórios e configurações; a configuração inicial também oferece a escolha. O modo por metas dispensa preencher duração, mantém o cronômetro opcional e substitui os indicadores principais por metas concluídas, em aberto, atrasadas e avanço médio.

Cada meta contém título, concurso, disciplina, assunto opcional, unidade (páginas, questões, assuntos, revisões, aulas ou tarefas), quantidade inteira, início, prazo e observações. O progresso é informado como total acumulado. Cada alteração registra total anterior, novo total, data e observação. Atingir o objetivo conclui a meta; corrigir o total abaixo do objetivo reabre. Quantidades podem ultrapassar a meta, mas cada percentual contribui no máximo 100% para a média. O painel atribui peso igual às metas, sem somar unidades diferentes. Metas da semana são agrupadas pelo prazo, de segunda a domingo no fuso configurado. Filtros de período selecionam o prazo da meta; o histórico correspondente inclui seus registros. O painel informa esse critério. Nenhuma meta preenche automaticamente horas, acertos, cobertura ou eventos de revisão: esses indicadores têm seus próprios registros e critérios.

Criação possui ID idempotente. Atualização, progresso e exclusão usam revisão e compare-and-set. Registro de progresso possui UUID de operação idempotente; SQL dependente usa `changes()` imediatamente após a escrita anterior na mesma transação para impedir histórico/auditoria de uma atualização rejeitada. Datas de progresso não podem anteceder o início ou o último registro, nem ficar no futuro. Escopo e unidade são preservados na edição. Conflitos HTTP 409 atualizam a leitura e exigem conferir o total atual no diálogo. Triggers reforçam a propriedade. Cada usuário admite até 1.000 metas; listagens da interface são apresentadas em lotes. O backup JSON inclui metas e eventos; CSV/XLSX exportam o planejamento por resultados. Exclusão da meta remove eventos em cascata; exclusão da conta inclui ambos.

Validação inclui fluxo completo com SQLite, isolamento, quantidades e datas inválidas, repetição sem duplicação, concorrência entre abas, conclusão/reabertura, média entre unidades distintas, filtros e exportação. O teste do Worker compilado cobre as mesmas APIs com D1 e confirma preservação dos registros de tempo. A validação visual em navegador permanece indisponível neste ambiente.


## Flashcards de marcações — 21/10/2026

O leitor permite criar cartões a partir de anotações salvas. Marca-texto e caixa de texto preenchem a resposta; a pergunta e a resposta são editáveis. Traços de pincel exigem digitação, pois não contêm texto extraível. Não há geração por IA nem OCR. A ação aparece na lista e na edição de anotações; alterações pendentes precisam ser salvas primeiro.

A migração 0005 acrescenta `flashcards`, com proprietário, pergunta, resposta e snapshot do trecho, título, página, tipo e revisão da anotação de origem. O servidor obtém os metadados exclusivamente da fonte pertencente ao usuário, verifica a revisão e reforça os vínculos com triggers. Excluir PDF ou anotação anula as referências vivas sem remover os cartões; IDs de origem e texto permanecem. Exclusão da conta remove os cartões. Há limite de 1.000 cartões por usuário, pergunta de até 1.000 caracteres e resposta de até 6.000. Criação com ID estável é idempotente; edição, exclusão e revisão usam compare-and-set com auditoria. Revisões têm UUID de operação para impedir contagem duplicada em retries.

A área Flashcards oferece busca, filtros de material e estado de revisão, edição, exclusão, exportação CSV e rodada de revisão. Pergunta aparece primeiro; a resposta e o trecho original só são revelados por ação explícita. “Lembrei” e “Não lembrei” registram autoavaliação, número de revisões e data, sem criar horas, progresso de metas ou eventos de repetição espaçada. O período global seleciona a criação do cartão; disciplina e concurso seguem o vínculo da disciplina. Exportação respeita esses filtros globais e o backup inclui todos os cartões. Os cartões são apresentados em lotes de 30, com grades responsivas e diálogos acessíveis existentes.

Validação: 49 testes de domínio/SQLite, tipos e integração das rotas compiladas com Worker/D1/R2, incluindo isolamento, fontes desatualizadas, idempotência, conflitos, preservação após exclusão da fonte e remoção da conta. A validação visual interativa em navegador permanece indisponível neste ambiente.

## Preparação Android e tablet — 21/10/2026

Auditoria, limites e instruções: [ANDROID.md](ANDROID.md). Resultados executados: [ANDROID-VALIDATION.md](ANDROID-VALIDATION.md). Inventário: [ANDROID-FILES.md](ANDROID-FILES.md).

O padrão de entrada no pincel/borracha/caixa passou a separar caneta e mouse (anotação) de toque (navegação manual); o modo anterior de desenho por toque segue selecionável. Isso atualiza a descrição histórica da entrada por dedo acima. Não há promessa de rejeição de palma. Virtualização permanece, agora com orçamento agregado de pixels, fila de dois renders e liberação explícita de canvas. Nenhum esquema ou contrato de persistência foi alterado.

Capacitor 8.5.3 e a estrutura `android/` foram adicionados. O frontend nativo autenticado e sua sincronização não foram implementados, e não há APK compilado. A versão web continua usando o dispatch Sites, D1 e R2; a exportação estática direta não preserva essa arquitetura.
