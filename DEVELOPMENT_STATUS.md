# DEVELOPMENT_STATUS — EstudaPro Android

> Última atualização: 23/12/2026
> Repositório de referência importado: `https://github.com/marcosrrjunior/privatemj` (**v185**, commit `44bc5fc`, atualizado a partir de v184 `d2b81e6`)

## Resumo Executivo

- **Identificador Android mantido:** `io.estudapro.app` (herdado do `android/app/build.gradle` original; alterar para `br.com.estudapro.app` somente antes da primeira distribuição assinada, se desejado)
- **Dispositivo prioritário:** Samsung Galaxy Tab S6 Lite (2022) — 10,4", 2000 × 1200, 4 GB RAM, Samsung S Pen, orientação horizontal
- **Arquitetura efetiva identificada no original:** Next.js 16.3.4 / Vinext + **Cloudflare Workers + Cloudflare D1 (SQLite) + Cloudflare R2** + autenticação por cabeçalhos ChatGPT Sites (`oai-authenticated-user-*`) + migração iniciada para Supabase Auth (`https://fwkuqsptvxrmwondjgfc.supabase.co`, tabela `reader_members` e `supabase/migrations/20261029122519_reader_foundation.sql`)
- **Arquitetura adotada para Android:** Híbrida (**React 19 + TypeScript + Capacitor + Kotlin nativo + SQLite offline-first + backend remoto**)

---

## Ciclo 1 — Auditoria Técnica Real (Concluído)

### Descobertas confirmadas no código-fonte original
- **101 arquivos em `components/estudapro/`** e **79 arquivos em `lib/`** — **zero** importações de `next/*` ou `cloudflare:*` (exceto `lib/connector-context.ts`, exclusivo de servidor, e `components/ui/sonner.tsx` que não é usado pelo leitor).
- **13 rotas de API em `app/api/`** dependiam exclusivamente de `cloudflare:workers` (`env.DB`, `env.BUCKET`, `OPENAI_API_KEY`, `NVIDIA_API_KEY`) e `app/chatgpt-auth.ts`.
- **15 migrations Drizzle SQLite** (`drizzle/0000` até `0014`), compatíveis diretamente com SQLite 3.54 (`sql.js`).
- **PDF.js 6.4.299** com worker, CMaps, fontes padrão, WASM e perfis ICC preparados localmente via `scripts/prepare-pdf-assets.mjs` em `public/pdfjs/`.
- **Samsung S Pen (`lib/pdf-input.ts`)**: já contém `canAnnotate`, `PdfTouchPan` e `penShortcut` (botão lateral `buttons&2`, ponta borracha `buttons&32`, distinção hover vs erase).
- **Samsung Notes `.sdocx` (`lib/samsung-notes.ts`)**, **FSRS (`lib/fsrs.ts`)**, **Anki (`lib/anki.ts`)**, **Cadernos (`notebooks.tsx`, `notebook-review.tsx`, `pdf-notebook.tsx`)**, **Cronômetro (`pdf-reading-timer.tsx`)** e **Tutor IA (`app/api/pdf-tutor/route.ts` — NVIDIA `nemotron-3-nano-omni-30b-a3b-reasoning` e OpenAI via `automaticAI`)** preservados integralmente.
- **Identidade visual preservada 100%:** `BrandMark`, `Wordmark`, fontes locais (`inter-latin.woff2`, `sora-latin.woff2`, `attention-0..3.ttf`), `favicon.svg`, `app/globals.css`, `tablet.css`, `design.css`, `pdf-workspace.css`, `refinement.css`, `attention.css`, `study-icons.css`, `visual-system.css`, `liquid-glass.css`, `design-tokens.css`.

### Matriz de Equivalência Web × Android

| Componente | Tecnologia original | Reutilização | Adaptação realizada / necessária | Complexidade | Risco | Prioridade |
| --- | --- | --- | --- | --- | --- | --- |
| Interface e tokens CSS | React 19 + CSS original + Tailwind 4 | 100% | Importados integralmente sem alteração | Baixa | Baixo | Alta |
| Logotipo e tipografia | SVG (`BrandMark`, `Wordmark`) + WOFF2/TTF locais | 100% | Copiados para `public/fonts/` e `components/estudapro/` | Baixa | Baixo | Alta |
| Navegação (PDFs, Flashcards, Cadernos, Config.) | `ReaderApp` (`components/estudapro/reader-app.tsx`) | 100% | Executando diretamente no Vite SPA | Baixa | Baixo | Alta |
| Biblioteca de PDFs e Pastas | React + `/api/pdfs` + `/api/pdf-folders` | 100% | Backend local SQLite + R2 em disco; plugin Kotlin SAF/Share criado | Média | Médio | Alta |
| Leitor de PDFs | PDF.js 6.4.299 + worker local | 100% | Recursos locais copiados em `public/pdfjs/`; streaming byte-range (206) ativo | Alta | Médio | Crítica |
| Samsung S Pen | `lib/pdf-input.ts` (Pointer Events) | 100% | Adicionado plugin Kotlin `EstudaProStylusPlugin.kt` (`MotionEvent`) + bridge TS | Alta | Médio | Crítica |
| Marcações e `.sdocx` | `lib/pdf-annotations.ts`, `lib/samsung-notes.ts` | 100% | Preservados intactos; filtro `ACTION_VIEW` para `.sdocx` adicionado ao Manifesto | Média | Médio | Crítica |
| Flashcards e FSRS | `lib/fsrs.ts`, `lib/anki.ts`, `flashcards.tsx` | 100% | Preservados intactos com persistência real SQLite | Baixa | Baixo | Alta |
| Cadernos (Grifos, Resumo, Revisão) | `notebooks.tsx`, `notebook-review.tsx`, `pdf-notebook.tsx` | 100% | Preservados intactos | Baixa | Baixo | Alta |
| Cronômetro individual | `pdf-reading-timer.tsx`, `lib/pdf-reading-timer.ts` | 100% | Preservado + eventos nativos `EstudaProLifecyclePlugin.kt` | Média | Baixo | Alta |
| Tutor IA (experimental) | `/api/pdf-tutor` (NVIDIA / OpenAI) | 100% | Chaves somente via `process.env` no servidor; nunca substituído por Gemini | Baixa | Baixo | Média |
| Autenticação | ChatGPT Sites (`oai-authenticated-user-*`) / Supabase prep | Parcial | Perfil local explícito (`local-offline-device`) sem simular cabeçalhos; `ReaderConnection` Supabase preservado | Alta | Crítico | Crítica |
| Banco local / Sync Android offline | D1/R2 no servidor / `sql.js` local no Node | Parcial | SQLite real rodando no Express (`server/sqlite-db.ts`); ainda pendente transporte offline direto dentro da WebView Android | Muito Alta | Crítico | Alta |

---

## Status Real por Ciclo

- ✅ **CICLO 1 — Auditoria técnica:** Concluído com leitura real do repositório `marcosrrjunior/privatemj`.
- 🟡 **CICLO 2 — Estrutura Android:** Projeto Gradle + Capacitor atualizado (`capacitor.config.ts`, `AndroidManifest.xml`, `build.gradle`, Kotlin 2.1.0 / Java 21, 3 plugins Kotlin: `EstudaProStylusPlugin.kt`, `EstudaProFilesPlugin.kt`, `EstudaProLifecyclePlugin.kt`). **Aguardando compilação no Android Studio** (ambiente sem Android SDK).
- ⚪ **CICLO 3 — Autenticação:** Perfil local explícito para uso sem nuvem; login Supabase (`ReaderConnection`) preservado; pendente vínculo/validação em produção e API de gravação remota no Supabase.
- 🟡 **CICLO 4 — Fidelidade visual:** 100% da interface, CSS, logo e fontes originais importados e compilados em Vite/React.
- 🟡 **CICLO 5 — Biblioteca:** Código original + API local `/api/pdfs` e `/api/pdf-folders` + plugin Kotlin SAF/Share criados. Aguardando validação física no tablet.
- 🟡 **CICLO 6 — Leitor de PDFs:** PDF.js 6.4.299 local (`public/pdfjs/`) + streaming `206 Partial Content` no backend local. Aguardando testes com PDFs de 373 e 1.000+ páginas no Tab S6 Lite (4 GB RAM).
- 🟡 **CICLO 7 — Samsung S Pen:** `lib/pdf-input.ts` preservado + plugin Kotlin `EstudaProStylusPlugin.kt` (`MotionEvent`) + bridge `src/services/android-bridge.ts`. Aguardando validação física com S Pen real.
- 🟡 **CICLO 8 — Marcações e Samsung Notes:** Código original preservado + rotas `/api/pdfs/:id/annotations` ativas em SQLite local.
- 🟡 **CICLO 9 — Flashcards:** Código original (FSRS, Anki) preservado + persistência SQLite local.
- 🟡 **CICLO 10 — Cadernos:** Código original (Grifos, Resumo, Revisão, divisor lado a lado) preservado.
- 🟡 **CICLO 11 — Funcionamento offline:** SQLite local (`sql.js`, 15 migrations) + armazenamento de PDFs em disco (`.estudapro-local/documents/`) no servidor Express; contratos em `src/services/storage/types.ts`. Pendente embutir cliente SQLite/API dentro da WebView Android sem depender do Express.
- 🔵 **CICLO 12 — Sincronização:** Contratos `SyncOperation` definidos em `src/services/synchronization/types.ts`; rota `/api/study-sync` original funcionando no Express. Pendente fila persistente offline bidirecional com backend remoto.
- 🟡 **CICLO 13 — Inteligência artificial (Tutor):** Rota original `/api/pdf-tutor` mantida (NVIDIA/OpenAI no servidor, sem substituição por Gemini). Depende de `NVIDIA_API_KEY` ou `OPENAI_API_KEY` no servidor.
- 🔴 **CICLO 14 — Desempenho (Tab S6 Lite):** Não medido em dispositivo físico ainda.
- 🟡 **CICLO 15 — Auditoria visual:** Código original idêntico; revisão visual em navegador/tablet pendente.
- ⚪ **CICLO 16 — Compilação APK:** Não compilado neste ambiente (sem Android SDK/Gradle). Guia completo para usuário leigo entregue em `INSTALL.md`.
- ⚪ **CICLO 17 — Distribuição futura:** Não iniciado.

---

## Histórico de Alterações

- **23/12/2026 (Etapa 2 — Importação do código original):**
  - Clonado e auditado `https://github.com/marcosrrjunior/privatemj` (`d2b81e6b009536c3ab448fea3b7c745c40487d59`).
  - Importados `components/estudapro/` (101 arquivos), `components/ui/button.tsx`, `lib/` (79 arquivos), `hooks/`, `db/`, `drizzle/` (15 migrations), `app/api/` (13 rotas), `app/globals.css`, `public/fonts/`, `public/brand/`, `public/favicon.svg`, `android/`, `supabase/`, `scripts/prepare-pdf-assets.mjs` e `docs/original-docs/`.
  - Preparados os recursos locais do PDF.js 6.4.299 em `public/pdfjs/` (worker, cmaps, standard_fonts, wasm, iccs).
  - Criados `server/sqlite-db.ts` (adaptador D1 compatível com `sql.js` executando as 15 migrations Drizzle), `server/local-bucket.ts` (armazenamento R2 local em disco com suporte a byte-range `206`), `server/local-env.ts`, `app/chatgpt-auth.ts` (perfil local explícito offline) e `server.ts` (Express montando as 13 rotas originais + Vite).
  - Adicionados 3 plugins Kotlin reais (`EstudaProStylusPlugin.kt`, `EstudaProFilesPlugin.kt`, `EstudaProLifecyclePlugin.kt`), atualizados `MainActivity.java`, `AndroidManifest.xml` (intent filters PDF e `.sdocx`), `android/build.gradle` e `android/app/build.gradle` (Kotlin 2.1.0 / Java 21).
  - Criados `src/services/android-bridge.ts` e `INSTALL.md` (passo a passo completo de 12 etapas para Android Studio e Galaxy Tab S6 Lite).
- **23/12/2026 (Etapa 3 — Atualização para v185 `44bc5fc`):**
  - Sincronizados os 10 arquivos alterados entre `d2b81e6` (v184) e `44bc5fc` (v185): `app/api/state/route.ts` (`?scope=identity`), `components/estudapro/preferences.tsx` (atalho **Estudar offline**), `public/ep-sw.js`, `public/offline.html`, `public/offline.css`, `public/offline.js`, `scripts/prepare-pdf-assets.mjs` (copiando `pdf.min.mjs`), `scripts/test-offline.mjs` e `scripts/test-runtime.mjs`.
  - Aplicada a proteção `x-estudapro-owner` em `server.ts` para bloquear replay offline entre contas diferentes (HTTP 401).
  - Executado `node scripts/test-offline.mjs` com sucesso (`encrypted vault, wrong key, account mismatch, disconnect, queue, conflict, repeat sync`).

## Próximas Etapas Críticas

1. Testar localmente todos os fluxos principais (importar PDF real, `.sdocx`, grifar, criar flashcard, abrir Cadernos, fechar/reabrir para validar persistência SQLite).
2. Concluir a camada offline **dentro da WebView Android** (sem depender do Express em `localhost`), seja via transporte Supabase completo + cache SQLite nativo Capacitor, seja via servidor/adaptador local embarcado.
3. Compilar e testar o APK no **Samsung Galaxy Tab S6 Lite (2022)** seguindo `INSTALL.md`, medindo RAM, FPS, latência da S Pen e comportamento do botão lateral.
