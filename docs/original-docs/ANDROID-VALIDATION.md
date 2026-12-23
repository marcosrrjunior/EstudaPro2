# Validação da primeira etapa Android — 21/10/2026

| Verificação executada | Resultado | Alcance |
| --- | --- | --- |
| TypeScript (`tsc --noEmit --incremental false`) | Aprovado, exit 0 | Cliente web e configuração Capacitor tipados |
| `node scripts/test.mjs` | 54 testes aprovados, zero falhas | 49 regressões existentes e 5 testes de entrada/recursos para tablet |
| `node scripts/test-pdf-engine.mjs` | Aprovado | PDF.js 6.4.299: PDF de duas páginas, texto, canvas e rotação |
| Build Sites/Vinext de produção | Aprovado, exit 0 | Cliente, RSC, SSR, Worker e todas as rotas existentes |
| `node scripts/test-runtime.mjs` sobre o build | Aprovado, exit 0 | APIs reais do Worker em Miniflare, D1 e R2 isolados |
| `cap add android` | Estrutura criada | Aviso esperado: sync não executado por ausência de mobile-dist |
| `node scripts/android-doctor.mjs` | Diagnóstico executado | Capacitor e estrutura presentes; JDK/SDK/ADB/bundle/autenticação pendentes |
| `node scripts/android-workflow.mjs sync` | Interrupção esperada, exit 1 | Impede apresentar sincronização incompleta como pronta |
| `git diff --check` | Aprovado | Sem erros de whitespace no diff |
| Prévia em navegador | Parcial | Página de login renderizada; sem sessão autenticada local para abrir o leitor |
| Android/Gradle/APK e S Pen física | Não executados | Sem SDK/ADB nem tablet conectado; Java instalado é 17, projeto requer 21 |

A suíte de regressão cobre dados privados por proprietário, validações, idempotência, conflitos de revisão, metas, cronômetro, exportações, upload/HTTP Range, marcações em cinco cores, recorte de borracha, histórico e flashcards. Os testes novos cobrem separação caneta/mouse/toque, pan com um/dois dedos, contatos durante o traço, orçamento de pixels e cancelamento da fila de renderização.

Os testes HTTP também confirmaram rejeição de chamadas sem identidade, acesso indevido entre contas e origem não autorizada, além de cache privado e preservação de cartões após exclusão do PDF. Nenhum dado de produção foi utilizado nos testes.

Não foi medida memória total, FPS, latência da caneta, qualidade visual no tablet ou palm rejection. Os testes de modelo de eventos não substituem eventos reais do Android WebView. O frontend autenticado não foi validado visualmente. Não foi declarado APK pronto. Lint global não foi executado; o escopo solicitado foi validado por tipos, regressões, renderização PDF, integração e build.

O relatório `ANDROID.md` contém a auditoria, os bloqueios de integração e os passos condicionais de instalação futura. As validações acima se referem ao código desta etapa, não à integração nativa ainda pendente.
