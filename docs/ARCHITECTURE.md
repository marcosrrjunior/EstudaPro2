# Arquitetura — EstudaPro Android

## Objetivo

Converter o **EstudaPro** existente (versão de referência 184, `https://estudapro.marcosrrjunior.chatgpt.site`) em um aplicativo Android instalável (`br.com.estudapro.app`), preservando integralmente identidade visual, funcionalidades, algoritmos de aprendizagem e dados reais do usuário, com foco prioritário no **Samsung Galaxy Tab S6 Lite (2022)** — 10,4", 2000 × 1200, 4 GB RAM, S Pen, orientação horizontal.

## Comparação Técnica de Arquiteturas

| Critério | 1. WebView hospedada | 2. Capacitor + frontend local + backend remoto (Adotada) | 3. Nativo Kotlin predominante |
| --- | --- | --- | --- |
| Fidelidade visual | Alta (exige rede) | Máxima (reúsa CSS, tokens, ícones e React originais) | Baixa/Média (exige reescrita total) |
| Reutilização do código | Total | Alta (frontend, regras de negócio, PDF.js, FSRS, `.sdocx`) | Mínima |
| Desempenho | Depende de rede/servidor | Alto (bundle local + virtualização + render sob demanda) | Máximo |
| Consumo de memória | Moderado | Controlável com cache LRU e liberação de canvas (crítico para 4 GB RAM) | Menor |
| Funcionamento offline | Muito limitado | Alto (SQLite + arquivos privados + fila de sincronização) | Alto |
| Integração com S Pen | Limitada ao browser | Alta (Pointer Events + plugin Kotlin via `MotionEvent`) | Máxima |
| Segurança | Risco de sessão/cookies | Alta (Keystore, HTTPS estrito, WebView restrita, sem chaves no APK) | Alta |
| Sincronização | Somente online | Offline-first com fila incremental idempotente | Offline-first nativo |
| Manutenção futura | Simples | Boa (base compartilhada entre Web e Android) | Duplicada (Web + Kotlin) |
| Complexidade | Baixa | Média/Alta | Muito Alta |

> **Decisão:** A arquitetura **Capacitor + frontend local + serviços nativos Kotlin + backend remoto** foi selecionada como alvo definitivo, sujeita à confirmação final após a auditoria do repositório original do EstudaPro.

## Camadas da Arquitetura

1. **Camada 1 — Interface:** Componentes React/TypeScript e estilos originais extraídos do repositório oficial (ainda não importado).
2. **Camada 2 — Integração:** Capacitor (`br.com.estudapro.app`) e pontes de plugins nativos.
3. **Camada 3 — Serviços Android (Kotlin):** Gerenciamento de arquivos via Storage Access Framework, eventos avançados de S Pen (`MotionEvent`), ciclo de vida, botão voltar hierárquico, áreas seguras e WorkManager.
4. **Camada 4 — Persistência local:** SQLite (`estudapro.db`), diretório privado do app para PDFs/anotações/miniaturas/cache e DataStore para preferências.
5. **Camada 5 — Sincronização:** Fila persistente (`SyncOperation`) com idempotência, controle de revisão, detecção explícita de conflitos e isolamento por usuário.
6. **Camada 6 — Serviços remotos:** Backend, autenticação, banco de dados, armazenamento de documentos e Tutor IA (mantendo chaves apenas no servidor e respeitando os provedores originais).

## Restrições e Dependências Atuais

- **Bloqueio de Ciclo 1:** O código-fonte original do EstudaPro (hospedado no GitHub) ainda não está presente neste workspace.
- Nenhuma interface, design token, algoritmo ou dado foi inventado até o recebimento dos arquivos originais.
- O ambiente atual permite validar builds web (`vite`/`tsc`), mas não compila diretamente APK/AAB Android via Gradle; o projeto Android completo será estruturado para abertura no Android Studio quando o código original for importado e o Ciclo 2 for executado.
