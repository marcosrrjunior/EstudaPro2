# EstudaPro Leitor — primeira etapa

> Atualização de 21/11/2026: entrada mobile de preparação de login compilada; JDK 21 disponível. API completa, SDK e APK continuam pendentes. Consulte [relatório atual](ANDROID-PROGRESS-2026-11-21.md). As verificações abaixo são históricas.

> Continuação em 30/10/2026: a base privada do Supabase e a tela `/leitor/conectar` foram preparadas. Veja `SUPABASE-READER.md`. O transporte completo do leitor e o APK continuam pendentes.

Escopo definido em 28/10/2026: aplicativo Android somente do leitor, integrado à conta existente, com a leitura dentro do aplicativo. O usuário não escolheu biblioteca local nem uma aba do navegador como solução final.

## Entrega desta etapa

- Entrada web autenticada `/leitor`, com componente `ReaderApp` independente do painel geral.
- Biblioteca com upload, edição de título/disciplina e continuidade de leitura, usando as APIs existentes.
- Mesmo motor PDF.js e componentes de marcações, caneta/toque, borracha, desfazer/refazer, cores favoritas, seleção e conversão em flashcards. A inversão pergunta/resposta é preservada.
- Flashcards e histórico restrito às sessões confirmadas de PDFs, com filtros de concurso e disciplina.
- Tema, redução de transparências, saída da conta com retorno ao leitor e aviso de perda de conexão.
- Nome nativo ajustado para EstudaPro Leitor e comando `pnpm android:build` preparado para diagnóstico, sincronização e `assembleDebug` em sequência. O comando para antes da compilação quando faltam os requisitos.

Esta entrega é uma separação funcional do leitor para viabilizar a futura entrada Android. `/leitor` ainda é uma página web renderizada por Vinext/Worker. Não é um bundle Capacitor autônomo, não foi convertida em exportação estática e não é um APK. O leitor continua usando as APIs de mesma origem. A navegação restrita é uma decisão de interface, não substitui autorização no servidor. Nenhuma tabela, identidade ou PDF de produção foi migrado.

## Bloqueios verificados

1. **Identidade nativa:** Sites injeta a identidade do visitante no servidor após seu login. A documentação disponível nesta integração não fornece um fluxo de sessão nativa/PKCE para uma WebView local. O token de acesso de serviço não fornece identidade do usuário e não pode ser colocado no APK. A autenticação web continua intacta. Não foram criados cabeçalhos de identidade falsos, novo provedor de login, CORS genérico ou um gateway público.
2. **Transporte e bundle:** após definir a identidade suportada, criar a entrada React estática, centralizar transporte autenticado, incluir worker/CMaps/fontes/WASM do PDF.js e adaptar upload, downloads e exportações. Não usar `dist/client` diretamente nem `server.url` de live reload como integração final.
3. **Ferramentas:** o diagnóstico encontra Java 17, mas não encontra Android SDK, ADB, API 36 e Build Tools configurados. O projeto Capacitor 8 requer o ambiente compatível, incluindo JDK 21. Sem tablet/emulador disponível para testes.

O próximo marco necessário é obter um contrato de autenticação nativa suportado pela hospedagem. Se não houver suporte, será necessário planejar separadamente uma infraestrutura de identidade/API compatível, com vínculo explícito aos proprietários e migração validada dos dados. Essa migração não foi executada nem presumida como autorizada. Apenas instalar Android Studio não resolve o bloqueio de identidade.

## Como compilar futuramente

Somente depois de implementar e testar identidade, transporte e bundle reais:

1. Instalar Node 22+, pnpm indicado no projeto, Android Studio compatível com Capacitor 8, JDK 21, API 36, Build Tools e Platform Tools. Configurar `ANDROID_HOME`.
2. Instalar dependências pelo lockfile. Gerar `mobile-dist/index.html` com a entrada exclusiva do leitor e seus assets.
3. Substituir o marco explicitamente pendente de autenticação em `scripts/android-doctor.mjs` por verificações reais da integração. Não remover o bloqueio apenas para obter um APK vazio.
4. Executar `pnpm android:doctor` e `pnpm android:build`.
5. Quando a compilação concluir, o arquivo esperado é `android/app/build/outputs/apk/debug/app-debug.apk`.
6. Ativar depuração USB no tablet, autorizar o computador, conferir `adb devices` e instalar com `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

Assinatura release e chave fora do repositório, identificador definitivo, ícones e revisão de requisitos de distribuição pública permanecem para a etapa de distribuição. Não há APK disponível nesta entrega.

## Critérios de aceitação Android

- Login, expiração, retomada e logout, com duas contas distintas e isolamento de PDFs, marcações, cartões e tempo.
- Upload e download pelo seletor Android; cancelamento, perda de rede, persistência e conflitos de revisão.
- PDFs longos e digitalizados, rotação, zoom, texto e orçamento de renderização no tablet de 4 GB.
- S Pen desenha; dedo navega; toque antes/durante/depois do traço e cancelamento não geram marcas involuntárias. Não presumir rejeição de palma.
- Destaque, sublinhado, texto, borrachas, desfazer/refazer, flashcards e inversão preservados após reinício.
- Cronômetro em inatividade, segundo plano, bloqueio da tela e morte do processo; nenhum registro automático não confirmado.
- Botão Voltar, teclado, áreas seguras, paisagem/retrato e downloads/exportações no WebView.

Referências: [ambiente Capacitor](https://capacitorjs.com/docs/getting-started/environment-setup), [configuração e webDir](https://capacitorjs.com/docs/config). Auditoria anterior: `ANDROID.md`; ela descreve a estrutura existente antes desta separação.

## Arquivos desta etapa

- `app/leitor/page.tsx`: entrada autenticada exclusiva.
- `components/estudapro/reader-app.tsx` e `reader-app.css`: navegação, contexto de conta, filtros, aparência e histórico de leitura.
- `components/estudapro/flashcards.tsx`: texto de ajuda compatível com os filtros presentes em cada entrada; comportamento original mantido como padrão.
- `lib/reader-scope.ts` e `tests/reader-scope.test.ts`: escopo de navegação e seleção das sessões de PDF, com testes.
- `tests/core.test.ts` e `scripts/test-runtime.mjs`: registro da suíte e validação HTTP autenticada/anônima da rota.
- `capacitor.config.ts` e `android/app/src/main/res/values/strings.xml`: nome EstudaPro Leitor.
- `package.json`, `scripts/android-doctor.mjs`, `scripts/android-workflow.mjs`: comando de build protegido por diagnóstico.
- `docs/ANDROID.md`, este documento e `docs/images/reader-stage-one.jpg`: histórico e evidência da UI.

## Validação

- TypeScript: aprovado.
- Testes unitários: 71 aprovados, nenhuma falha.
- Build web de produção: aprovado, incluindo `/leitor`.
- Worker real em Miniflare/D1/R2 isolados: aprovado, incluindo redirecionamento de visitante sem identidade e renderização autenticada do leitor, além das regressões de PDFs/contas/marcações/flashcards.
- Revisão da UI em navegador com conta de teste isolada, sem dados de produção: navegação biblioteca/flashcards/histórico, alternância de tema; ausência de overflow horizontal em larguras de 320, 800 e 1024 após correção.
- `android:build`: diagnóstico encerrou com código 1 antes do Gradle pelos bloqueios documentados. Não foi compilado nem instalado um APK; não houve teste físico da S Pen.

A imagem `images/reader-stage-one.jpg` mostra somente a conta vazia isolada usada na revisão. Nenhum dado fictício foi gravado na conta do usuário.
