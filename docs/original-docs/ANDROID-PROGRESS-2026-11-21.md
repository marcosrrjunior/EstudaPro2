# EstudaPro Leitor — etapa Android de 21/11/2026

## Resultado real

Foi criada uma entrada React/Vite independente do Worker em mobile/index.html.
O comando `pnpm mobile:build` gera mobile-dist para Capacitor. Esta entrada
contém **apenas a preparação de autenticação**, não o leitor funcional.
Ela reutiliza ReaderConnection com modo nativo, sem links internos para rotas
do servidor. Não usa server.url, credenciais administrativas, identidade
fabricada ou exportação estática do site inteiro.

O login usa Supabase Auth por e-mail/senha e getUser para validar a identidade.
A autorização consulta reader_members sob RLS. Não concede acesso por e-mail
nem habilita membros automaticamente. A sessão fica somente em memória,
com renovação enquanto o aplicativo está visível. Fechar/matar o processo
exige novo login. Persistência protegida da sessão fica para a próxima etapa.
O listener de logout limpa a identidade exibida; não faz chamadas assíncronas
dentro de onAuthStateChange.

O pacote inclui CSP com destino de conexão restrito ao projeto Supabase,
layout adaptável, campos de 48 px e áreas seguras. Não inclui dados fictícios.
O leitor web e todas as suas ferramentas continuam no site original.

## Auditoria do ambiente e da integração

- Java 21 e dependências Capacitor 8.5.3 disponíveis.
- Android SDK, API 36, Build Tools e ADB não encontrados/configurados.
- O índice de downloads Android respondeu HTTP 200. Não se afirma que o SDK
  seja impossível de instalar; a integração de dados continua sendo o bloqueio
  funcional, mesmo com as ferramentas instaladas.
- Supabase get_project retornou ACTIVE_HEALTHY.
- Duas consultas SQL somente de leitura terminaram em timeout; nenhuma mudança
  foi aplicada. Não foi possível confirmar o vínculo ou os membros habilitados.
- A migração local existente concede leitura; upload e demais gravações
  continuam dependendo de API validada. A estrutura local não comprova o estado
  atual da produção.
- Nenhum PDF foi transferido de D1/R2 para Supabase. Nenhuma conta foi vinculada.

## Arquivos

- mobile/index.html, mobile/main.tsx, mobile/mobile.css, mobile/vite.config.ts:
  entrada autônoma e build isolado.
- scripts/build-mobile.mjs: compilação e registro explícito do estágio.
- components/estudapro/reader-connection.tsx: variante de preparação nativa;
  a entrada web mantém o comportamento padrão.
- package.json: comando mobile:build.
- scripts/android-doctor.mjs, capacitor.config.ts: diagnóstico/documentação
  alinhados ao estágio real.
- docs/ANDROID-READER.md e este relatório.

## Verificação e limite

O build mobile e TypeScript passaram. O comando android:build encerrou com
código 1 pelo diagnóstico, antes do Gradle. Nenhum APK foi compilado, instalado
ou testado. Não houve login real no bundle nem teste de S Pen nesta etapa.
O teste de login informado anteriormente pelo usuário não valida esta WebView.

## Próximo marco obrigatório

1. Restabelecer as consultas administrativas ao Supabase e conferir o vínculo
   do UUID já informado pelo usuário com a identidade autenticada do site.
2. Implementar/testar API de gravação: validação do PDF, upload transacional,
   revisões, idempotência, exclusão, marcações, flashcards e tempo. Testar duas
   contas e falhas de rede.
3. Adaptar o leitor compartilhado a esse transporte; definir e validar a
   transferência dos dados, mantendo IDs, geometria, hashes e referências.
4. Integrar sessão protegida, botão Voltar, downloads e ciclo de vida Android.
5. Instalar SDK, compilar e testar no tablet. Não retirar o bloqueio do doctor
   apenas porque mobile-dist/index.html passou a existir.

## Compilação e instalação futuras

Com Node 22+, pnpm do package.json e dependências do lockfile:
```sh
pnpm mobile:build
pnpm android:doctor
pnpm android:build
```

O último comando só deve prosseguir após a implementação das pendências
funcionais. Configure Android Studio/JDK 21, ANDROID_HOME, plataforma 36,
Build Tools e Platform Tools. Após uma compilação bem-sucedida, conecte
o tablet com depuração USB e autorize o computador:
```sh
adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Essa é uma instrução futura, não um arquivo disponível agora. Release assinada,
chave fora do repositório e revisão de distribuição pública ficam para depois.

Referências oficiais:
- https://capacitorjs.com/docs/getting-started/environment-setup
- https://capacitorjs.com/docs/config
- https://supabase.com/docs/reference/javascript/auth-onauthstatechange
- https://supabase.com/docs/reference/javascript/auth-getuser

Verificação final: 75 testes unitários aprovados; build web e suíte de integração
Worker/D1/R2 aprovados. A tela inicial do bundle mobile foi aberta e inspecionada
em navegador, sem fornecer credenciais. Isso não valida login real, WebView,
rotação no dispositivo nem armazenamento nativo.
