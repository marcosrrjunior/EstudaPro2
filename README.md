# EstudaPro Android

Versão Android híbrida do **EstudaPro — Gestão Inteligente de Estudos**, baseada no código-fonte original de `marcosrrjunior/privatemj` (commit `d2b81e6b009536c3ab448fea3b7c745c40487d59`).

Projetada com prioridade para o **Samsung Galaxy Tab S6 Lite (2022)** (10,4", 2000 × 1200, 4 GB RAM, S Pen, orientação horizontal).

## Principais Recursos Preservados

- **Meus PDFs:** organização em pastas coloridas, disciplinas, busca, progresso de leitura, importação de PDF e **Samsung Notes (`.sdocx`)**.
- **Leitor de PDFs:** **PDF.js 6.4.299** local com streaming por intervalo de bytes (`206 Partial Content`), ferramentas de marcação, caixas de texto e cronômetro individual.
- **Samsung S Pen:** camada Pointer Events original (`lib/pdf-input.ts`) + plugin nativo Kotlin via `MotionEvent` (`EstudaProStylusPlugin.kt`).
- **Flashcards:** repetição espaçada **FSRS**, importação/exportação compatível com Anki.
- **Cadernos:** modos **Grifos**, **Resumo** e **Revisão**, e painel lado a lado com o leitor.
- **Tutor (experimental):** preservado no servidor com seleção automática **NVIDIA / OpenAI** (`NVIDIA_API_KEY`, `OPENAI_API_KEY`). Nunca inclua chaves privadas no APK.
- **Identidade visual original:** logotipo (`BrandMark` / `Wordmark`), fontes locais (`Inter`, `Sora`), temas claro/escuro e estilos originais.

## Estrutura do Repositório

- `components/estudapro/` — interface original do EstudaPro (101 arquivos).
- `lib/` — regras de negócio, PDF.js, S Pen, `.sdocx`, FSRS, Anki e cadernos (79 arquivos).
- `app/api/` — 13 rotas de API originais adaptadas para execução local com SQLite (`sql.js`).
- `drizzle/` — 15 migrations SQLite originais (`0000` até `0014`).
- `server/` e `server.ts` — servidor local Express + adaptador D1/SQLite (`sql.js`) + armazenamento R2 em disco.
- `android/` — projeto Android Studio / Capacitor (`io.estudapro.app`) com plugins Kotlin:
  - `EstudaProStylusPlugin.kt` (Samsung S Pen `MotionEvent`)
  - `EstudaProFilesPlugin.kt` (Storage Access Framework / menu Compartilhar / diretório privado)
  - `EstudaProLifecyclePlugin.kt` (ciclo de vida / botão Voltar / detecção DeX)
- `src/services/` — bridge Capacitor TypeScript e contratos offline-first (`storage`, `stylus`, `synchronization`).
- `docs/ARCHITECTURE.md` — comparação arquitetural e camadas do sistema.
- `DEVELOPMENT_STATUS.md` — auditoria técnica, matriz de equivalência e status real por ciclo.
- `INSTALL.md` — passo a passo completo (sem exigir experiência em programação) para gerar e instalar o APK no Galaxy Tab S6 Lite.

## Como Executar Localmente

Pré-requisito: **Node.js 22+**.

```bash
npm install
npm run pdf:assets
npm run dev
```

Acesse `http://localhost:3000`. Os dados locais são gravados em `.estudapro-local/` (ignorado pelo Git).

## Como Gerar o APK Android

```bash
npm install
npm run pdf:assets
npm run build
npx cap sync android
```

Depois abra a pasta `android/` no **Android Studio** e gere o APK via **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. Consulte **`INSTALL.md`** para o tutorial detalhado.

## Estado Atual e Limitações Conhecidas

Consulte **`DEVELOPMENT_STATUS.md`** para o relatório completo. Em resumo:
- A compilação real do `.apk` e os testes físicos com S Pen / 4 GB RAM precisam ser feitos no Android Studio com o Galaxy Tab S6 Lite.
- A persistência SQLite local roda no servidor Node/Express; o transporte offline direto dentro da WebView Android (sem servidor local) ainda é uma etapa pendente.
