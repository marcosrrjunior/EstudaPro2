# Supabase — preparação do EstudaPro Leitor

Projeto: `fwkuqsptvxrmwondjgfc`, EstudaPro, região `us-east-1`, PostgreSQL 17.11. API: https://fwkuqsptvxrmwondjgfc.supabase.co. Verificação final desta etapa: 30/10/2026.

## Implementado

A migração remota `20261029122519_reader_foundation` criou seis tabelas: `reader_members`, `reader_subjects`, `reader_documents`, `reader_annotations`, `reader_flashcards` e `reader_sessions`. O arquivo local, inicialmente gerado com a CLI Supabase 2.122.0, foi alinhado ao identificador efetivamente retornado pelo serviço remoto para evitar aplicação duplicada.

Todas as tabelas têm RLS. O cliente autenticado pode consultar apenas os próprios registros e somente quando estiver habilitado em `reader_members`. Apenas administração confiável pode habilitar membros ou vincular a identidade antiga. A criação de uma conta no Auth não concede acesso ao leitor privado.

As tabelas de conteúdo têm chaves estrangeiras compostas por proprietário e registro. Um documento não pode apontar para disciplina de outra conta; uma anotação não pode apontar para PDF de outra conta. Os flashcards guardam um snapshot independente: excluir a fonte preserva pergunta, resposta e referência histórica. Sessões confirmadas também sobrevivem à exclusão do PDF.

Bucket `reader-pdfs`: privado, PDFs até 20 MiB, tipo permitido `application/pdf`, caminhos `user_id/document_id.pdf`. A política de leitura exige proprietário, membro habilitado e metadado correspondente. **Uploads, alterações e exclusões pelo cliente ainda não estão liberados.** As operações de escrita precisam da próxima camada de validação, controle de revisão e idempotência. Não se trata de um backend funcional completo do leitor.

A rota `/leitor/conectar` continua protegida pelo login atual do Sites. Ela permite validar e-mail/senha de um usuário Supabase Auth, conferir sua identidade no servidor com `getUser()` e consultar sua autorização sob RLS. Não liga contas automaticamente, não habilita membros e não transfere dados. Sessões ficam em memória (`persistSession:false`, `autoRefreshToken:false`, `detectSessionInUrl:false`); a senha é limpa ao concluir a tentativa. A ação Desconectar encerra somente essa sessão.

O cliente usa `@supabase/supabase-js` 2.118.0, com versão fixada e lockfile atualizado. `lib/reader-supabase-config.ts` contém somente URL e chave **publishable**, própria para clientes públicos. Nenhuma chave administrativa ou senha de banco está no código. A chave pública sozinha não autoriza acesso aos registros.

## Verificação realizada

- Inspeção inicial: projeto ativo, sem tabelas de aplicação, migrations, buckets ou usuários Auth preexistentes.
- Migração aplicada com sucesso e confirmada na lista remota.
- `supabase/tests/reader_isolation.sql`: teste transacional real com duas contas habilitadas e uma não habilitada; visibilidade por proprietário, isolamento de metadados de Storage, bloqueio anônimo, bloqueio de gravação direta/autohabilitação, revogação, vínculos entre contas, tamanho máximo e preservação de flashcards/histórico. Tudo revertido com `ROLLBACK`, sem upload de PDFs reais.
- Após o teste: zero usuários Auth, membros, documentos, anotações, flashcards e objetos. Bucket confirmado privado e limitado a PDF/20 MiB.
- Advisor de segurança: nenhum alerta. Advisor de desempenho: quatro observações informativas de índices ainda não usados em um banco vazio. Índices foram mantidos para as consultas e vínculos previstos. Referência: https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index.
- Testes HTTP do Worker verificam que `/leitor/conectar` redireciona visitantes sem identidade e renderiza a tela apenas para a identidade autenticada de teste.
- API real do Supabase com chave publishable: configuração de Auth respondeu HTTP 200, com login por e-mail ativo e confirmação de e-mail exigida. Consulta anônima a `reader_documents` respondeu HTTP 401, como esperado.
- TypeScript, build de produção e 71 testes unitários aprovados. A suíte completa do Worker/D1/R2 passou, incluindo as novas verificações da rota de conexão. Não foi executado login real nem teste visual autenticado dessa tela.

O teste transacional de Storage validou políticas sobre registros temporários, não transferência binária ou download autenticado real. Login com senha real, expiração, recuperação de acesso e uso em WebView ainda exigem validação com a conta do usuário e o aplicativo Android.

## Próximas etapas

1. Criar o usuário do aplicativo em Authentication → Users no painel Supabase. A conta administrativa do painel e a senha do banco são distintas desse usuário. A senha deve ser definida pelo próprio usuário, sem compartilhamento no chat.
2. Validar esse login em `/leitor/conectar`. A tela mostra o UUID autenticado; ele não é uma chave secreta.
3. Verificar e autorizar explicitamente o vínculo desse UUID com o proprietário atual do Sites antes de habilitar a conta ou migrar arquivos. Não vincular contas apenas por coincidência de e-mail.
4. Implementar operações autenticadas de escrita, revisão/idempotência, validação dos bytes de PDF e anotações, upload/download, rollback de uploads incompletos e testes de duas contas.
5. Preparar migração auditável de D1/R2: preservar IDs, hashes, geometria, snapshots, metadados, tempos e referências; comparar contagens/checksums e validar restauração antes de alterar o fluxo do site. Não houve migração nesta etapa.
6. Conectar a entrada React ao transporte Supabase e gerar o bundle estático para Capacitor, com armazenamento de sessão adequado ao Android. Depois configurar JDK/SDK, compilar e testar no tablet. **Ainda não há APK.**

## Referências

- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/storage/buckets/fundamentals
- https://supabase.com/docs/reference/javascript/auth-getuser
- https://supabase.com/changelog/cbc-tls-ciphers-deprecated

As alterações recentes de PostgreSQL foram verificadas: esta estrutura não usa os índices `ltree`/`btree_gist` afetados nem criptografia legada `pgcrypto`. A mudança anunciada de cifras TLS não foi contornada; o cliente deve usar TLS moderno, com teste futuro no tablet.
