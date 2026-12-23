# EstudaPro — auditoria e preparação Android

> Continuação: veja `ANDROID-READER.md` para o escopo exclusivo do leitor e os bloqueios atuais.

Data: 21/10/2026. Alvo: Galaxy Tab S6 Lite (2022), 10,4 polegadas, painel 2000 × 1200, 4 GB de RAM, S Pen. Características do dispositivo fornecidas pelo usuário; o tablet não está conectado ao ambiente.

**Resultado desta etapa:** melhorias no cliente web compartilhável e projeto nativo Capacitor criado. **Não há APK compilado ou testado.** O pacote Android ainda não contém o cliente autenticado; o servidor web continua necessário. A criação de `android/` não equivale à conversão concluída.

## Arquitetura encontrada

| Camada | Implementação efetiva | Consequência para Android |
| --- | --- | --- |
| Interface | React 19.2.6, TypeScript 5.9.3, Tailwind 4.2.1, componentes shadcn/base-ui, Lucide, Recharts | Componentes podem ser compartilhados; layout não depende da resolução física |
| Framework/build | Next 16.3.4 como dependência; execução por Vinext 1.0.0-beta.5/Vite 8.0.13, Workers | O build atual gera servidor e cliente acoplados, não uma SPA autônoma |
| Entrada | `app/page.tsx`, `dynamic='force-dynamic'`; usuário obtido no servidor | Não pode ser exportada como HTML estático com a identidade de cada visitante |
| Identidade | `app/chatgpt-auth.ts`, headers de identidade injetados pelo dispatch autenticado Sites | WebView local não herda a sessão do Chrome; headers não podem ser inventados pelo aplicativo |
| APIs | `app/api/state`, `actions`, `export`, `pdfs` e subrotas | Precisam continuar no servidor com autorização; URLs relativas precisam de transporte próprio no cliente nativo |
| Banco | D1/SQLite, SQL parametrizado, Drizzle 0.45.2, migrations `0000` a `0005` | Dados continuam no servidor; não foi implementado Supabase nem PostgreSQL/RLS |
| Isolamento | `user_id` em consultas, propriedade de vínculos e triggers; revisão/idempotência | Preservar o ID do proprietário e os controles atuais ao integrar identidade nativa |
| Arquivos | R2 `BUCKET`; `pdf_documents` no D1; upload limitado a 20 MB; downloads autenticados com HTTP Range | Nenhum PDF foi copiado para pasta pública ou incorporado ao aplicativo |
| Marcações | `pdf_annotations`, geometria normalizada, revisão e salvamento com tratamento de falhas | Mantidos os contratos e dados existentes |
| Flashcards | `flashcards`, fonte e snapshot verificados no servidor | Mantidas criação, revisão, exportação e inversão pergunta/resposta |
| PDF | PDF.js 6.4.299 carregado sob demanda; worker, CMaps, fontes, ICC e WASM locais | Esses assets precisarão acompanhar o futuro bundle Android |

O acesso hospedado foi confirmado como privado, somente proprietário. Não houve mudança de público, banco, esquema, autenticação ou dados de produção nesta etapa. Os dados usados nos testes são fixtures isoladas em memória, sem substituir os dados do aplicativo.

## Decisão sobre Capacitor e exportação estática

A integração é viável com **cliente React empacotado + APIs autenticadas remotas**, mas não basta ativar `output: 'export'`. A página inicial usa identidade dinâmica; as rotas realizam leitura e escrita em D1/R2, validam origem e dependem de serviços do Worker. `dist/client` também não é um aplicativo independente: faz parte do build Vinext/RSC.

Capacitor precisa de um diretório de assets com `index.html`. Foi reservado `mobile-dist`, separado do build web. Não há HTML fictício nessa pasta. O caminho `server.url` é documentado pelo Capacitor para live reload, não como solução de produção, e não foi configurado para carregar o site remoto como se a integração estivesse pronta.

Antes do bundle móvel, é necessário confirmar um mecanismo de autenticação nativa suportado pela plataforma Sites. A documentação disponível cobre login por navegação de topo e identidade no servidor; ela não fornece aqui um contrato de sessão nativa/PKCE. O token de acesso de serviço não representa o usuário e não serve para esse propósito. Se a plataforma não oferecer a integração necessária, será preciso decidir uma arquitetura de identidade/API compatível, com migração explícita dos vínculos de proprietário, mantendo a versão atual funcionando. Não substituir a autenticação por cabeçalhos enviados pelo cliente, segredo fixo no APK ou acesso público ao banco.

Depois dessa definição: extrair entrada React cliente, transportar a identidade validada, centralizar acesso às APIs e downloads, configurar origens explicitamente quando aplicável e incluir assets do PDF.js. A API atual rejeita mutações de outra origem; não foi habilitado CORS genérico para contornar essa proteção. O fluxo nativo deve testar login, expiração, logout, retorno do navegador, reinício e acesso por duas contas distintas.

## Implementação concluída

### Tablet e entrada

- Alvos de toque de 44 pixels CSS nos controles principais, cores e ferramentas do leitor; campos adequados ao teclado virtual.
- Menu recolhível para dispositivos com toque entre 761 e 1366 pixels CSS; computadores sem toque mantêm o layout atual.
- Leitor favorece espaço horizontal, mantém retrato e aceita redimensionamento. Não foi imposto bloqueio de orientação.
- Modo de foco com altura flexível e safe-area; lista de anotações e texto extraível com rolagem própria em tablets.
- Em pincel, borracha e caixa de texto, o modo padrão é **Caneta · dedo navega**. Caneta e mouse anotam; o dedo desloca a página nos dois eixos. Há opção **Caneta e dedo anotam**, preservando o uso anterior por toque.
- A navegação manual nas superfícies de desenho usa `touch-action:none` definido antes do gesto. Apenas ignorar o evento do dedo não permitiria rolar nessa superfície.
- O início de um traço de caneta descarta contatos de toque ativos; contatos recebidos durante esse traço ficam ignorados até serem levantados. Isso não distingue uma palma de um dedo antes do contato da caneta, nem garante rejeição de palma pelo hardware.
- Dois contatos simultâneos suspendem o pan manual. Pinça de zoom no modo de desenho não foi implementada: usar controles de zoom. Ler/selecionar e marca-texto mantêm seleção nativa de texto.
- Pointer cancel/lost capture descartam o gesto correspondente, sem confirmar um traço cancelado. Troca de ferramenta cancela o gesto transitório.

Marca-texto em cinco cores, sublinhado livre/reto, caixas de texto, borracha inteira/área, desfazer/refazer e flashcards foram conservados. A inversão pergunta/resposta em `FlashcardEditor` já existia e não foi reescrita.

### Recursos do leitor

A virtualização existente foi mantida com margem reduzida de 500 para 200 pixels CSS, no máximo 12 componentes de página montados. Uma fila por documento admite dois trabalhos de renderização simultâneos e remove trabalhos cancelados da espera. Ao desmontar uma página, render e camada de texto são cancelados, o DOM é removido, o backing store do canvas é zerado e os recursos da página são liberados.

O orçamento nominal dos canvases montados é de 8 milhões de pixels, dividido pelo número de páginas, com teto de 4 milhões por página, DPR máximo 2 e dimensão máxima 16 mil pixels. O backing store RGBA correspondente é aproximadamente 32 MB. **Isso não é um teto da memória do aplicativo:** worker, texto, imagens decodificadas, GPU e transições também usam memória. O limite de área de imagens do PDF.js foi reduzido para 16 MiB; `disableAutoFetch` e `disableStream` solicitam carregamento por intervalos conforme necessário, quando o servidor/PDF permitem. A resposta inicial ou determinados documentos ainda podem exigir muitos bytes.

A limitação pode reduzir nitidez em zoom alto. O desempenho real em 4 GB precisa de medição no dispositivo, sobretudo com PDFs digitalizados. Nenhum resultado de FPS, latência da S Pen ou consumo de RAM foi inventado.

### Estrutura Android

Instalados e registrados no lockfile `@capacitor/core`, `@capacitor/android` e `@capacitor/cli` 8.5.3. `cap add android` criou `android/` e concluiu com aviso de sincronização não realizada porque `mobile-dist` ainda não existe.

`capacitor.config.ts` usa `io.estudapro.app` (identificador provisório, confirmar antes de distribuir), nome EstudaPro, assets locais e HTTPS. O manifesto usa permissão INTERNET, WebView acelerada, atividade redimensionável, ajuste ao teclado, backup desativado e tráfego HTTP desativado. O Gradle wrapper, MainActivity, manifestos e recursos nativos são a estrutura oficial gerada; ícones/splash ainda são do template e precisam de identidade visual própria antes de distribuir. `minSdk=24`, `compileSdk=36`, `targetSdk=36` são os valores gerados, sujeitos à revisão quando houver lançamento.

`android:doctor` relata requisitos e pendências. `android:sync` e `android:open` passam pelo diagnóstico estrito para não apresentar a integração como pronta. O bloqueio de autenticação nesse diagnóstico é um marco de implementação explícito: só deve ser substituído por verificações reais quando a integração for feita, não por uma opção para ignorá-lo.

## Como compilar e instalar futuramente

**Estes passos dependem de concluir a autenticação e gerar `mobile-dist` com o aplicativo real. Hoje os comandos protegidos param com as pendências.**

1. Usar checkout do projeto, Node 22+ e a versão de pnpm indicada no `package.json`; instalar dependências com o lockfile (`pnpm install --frozen-lockfile`).
2. Instalar Android Studio compatível com Capacitor 8 (2025.2.1 ou mais recente), usar JDK 21 compatível com o projeto, instalar SDK Platform 36, Build Tools e Platform Tools pelo SDK Manager; configurar `ANDROID_HOME` e o JDK do Gradle. No ambiente auditado há somente Java 17 e não foi encontrado SDK/ADB.
3. Implementar e testar a autenticação/transporte nativos descritos acima. Criar o build móvel real em `mobile-dist/index.html` com os assets, atualizar o diagnóstico para verificar essa implementação e executar `pnpm android:doctor`.
4. Executar `pnpm android:sync`, depois `pnpm android:open`. O diretório `android/` já existe; não repetir `cap add android`.
5. No tablet, ativar Opções do desenvolvedor e Depuração USB. Conectar com cabo de dados e autorizar o computador. Conferir `adb devices`. Testar primeiro com **Run** no Android Studio.
6. Para APK de depuração, depois das etapas anteriores, executar no terminal do Android Studio:

```sh
cd android
./gradlew assembleDebug
```

No Windows, usar `gradlew.bat assembleDebug`. O caminho esperado, após compilação bem-sucedida, é `android/app/build/outputs/apk/debug/app-debug.apk`. Instalar com `adb install -r app/build/outputs/apk/debug/app-debug.apk` estando dentro de `android/`. Esse arquivo não foi produzido nesta entrega.

7. Para distribuição, configurar assinatura release, guardar a chave fora do repositório, definir identidade visual e identificador definitivo, incrementar versionCode, validar backups/privacidade, requisitos vigentes da loja e gerar APK assinado ou AAB. A publicação pública do aplicativo é uma etapa futura; o site continua privado.

## Aceitação no Galaxy Tab S6 Lite

- Abrir PDFs textuais e digitalizados longos; saltar início/meio/fim, girar e alternar zoom sem telas vazias persistentes; medir memória após 15–30 minutos e repetidas aberturas.
- Desenhar com S Pen e rolar com dedo em pincel/borracha; tocar com palma antes/durante/depois do traço; verificar que cancelamento, segundo dedo e mudança de orientação não gravam traços involuntários.
- Testar cinco cores, seleção textual, linha reta, caixa, borracha por área, 50 ações de histórico e persistência após reabrir.
- Criar flashcards de marcações, alternar Pergunta/Resposta com ambos os campos preenchidos e confirmar conteúdo após recarga.
- Perder rede durante salvamento, repetir a operação e provocar conflito em duas abas/dispositivos; conservar mensagem de falha e evitar duplicação. Offline e fila durável de sincronização não fazem parte desta etapa.
- Testar login/logout, expiração e suspensão; duas contas não devem acessar PDFs, marcações ou cartões uma da outra. A morte do processo Android pode perder alterações ainda não confirmadas pelo servidor; `beforeunload` não é garantia no Android.
- Conferir retrato, paisagem, teclado, modo de foco, multijanela, mouse/teclado no computador e retorno Android. Download, compartilhamento e exportação precisam ser validados no WebView e podem exigir plugins nativos.

## Verificações e arquivos

Resultados finais: ver `ANDROID-VALIDATION.md`. Relação de arquivos criados/alterados: ver `ANDROID-FILES.md`. A validação de hardware e a compilação do APK estão pendentes.

## Referências técnicas

- Next.js — exportação estática e recursos dependentes do servidor: https://nextjs.org/docs/app/guides/static-exports
- Capacitor — integração e assets: https://capacitorjs.com/docs/getting-started
- Capacitor — configuração e restrição de uso de server.url: https://capacitorjs.com/docs/config
- Capacitor — ambiente Android: https://capacitorjs.com/docs/getting-started/environment-setup
- Capacitor — atualização 8 e SDKs: https://capacitorjs.com/docs/updating/8-0
- Pointer Events e identificação do dispositivo: https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/pointerType
- touch-action: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action
- PDF.js: https://mozilla.github.io/pdf.js/api/

Fontes locais da auditoria: package.json, pnpm-lock.yaml, app/page.tsx, app/chatgpt-auth.ts, app/api/, lib/repository.ts, lib/pdf-annotation-store.ts, lib/flashcard-service.ts, components/estudapro/pdf-*.tsx, components/estudapro/flashcards.tsx, drizzle/, .openai/hosting.json e configuração de acesso retornada pelo Sites. A verificação de JDK 21 também se baseia no sourceCompatibility do pacote @capacitor/android instalado.
