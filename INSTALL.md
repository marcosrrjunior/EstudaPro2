# Guia de Instalação — EstudaPro Android (Samsung Galaxy Tab S6 Lite)

Este guia foi escrito para quem **não tem experiência em programação** e explica passo a passo como gerar o aplicativo Android (`.apk`) e instalá-lo no seu tablet.

> **Importante:** O ambiente na nuvem do Google AI Studio não possui o Android SDK/Gradle para compilar o arquivo `.apk` diretamente. Você fará apenas a etapa final no seu computador usando o **Android Studio** (gratuito).

---

## 1. O que instalar no computador

Instale dois programas gratuitos (versões estáveis):

1. **Node.js (versão 22 ou mais recente):** baixe em `https://nodejs.org` (clique em *LTS* e siga o instalador padrão).
2. **Android Studio (versão mais recente):** baixe em `https://developer.android.com/studio`.
   - Durante a instalação, deixe marcadas as opções **Android SDK**, **Android SDK Platform** e **Android Virtual Device**.
   - Ao abrir o Android Studio pela primeira vez, deixe ele concluir todos os downloads automáticos.

---

## 2. Quais arquivos baixar

Baixe o código completo deste projeto como um arquivo `.zip` (ou clone do repositório GitHub).

---

## 3. Como extrair o projeto

1. Crie uma pasta simples no computador, sem espaços nem acentos (exemplo: `C:\EstudaPro` no Windows ou `~/EstudaPro` no Mac/Linux).
2. Extraia todo o conteúdo do `.zip` dentro dessa pasta.
3. Confira se existe o arquivo `package.json` e a pasta `android` diretamente dentro de `C:\EstudaPro`.

---

## 4. Como instalar as dependências e preparar os arquivos do leitor

1. Abra o **Terminal** (no Windows, pressione a tecla Windows, digite `PowerShell` e abra).
2. Entre na pasta do projeto:
   ```bash
   cd C:\EstudaPro
   ```
3. Instale as bibliotecas do projeto:
   ```bash
   npm install
   ```
4. Prepare os arquivos offline do leitor de PDF (worker, fontes e mapas de caracteres):
   ```bash
   npm run pdf:assets
   ```
5. Gere a versão web empacotada que irá dentro do aplicativo Android:
   ```bash
   npm run build
   ```
6. Sincronize tudo com o projeto Android:
   ```bash
   npx cap sync android
   ```

---

## 5. Como abrir no Android Studio

1. Abra o **Android Studio**.
2. Clique em **Open** (Abrir).
3. Selecione a pasta **`android`** que está dentro de `C:\EstudaPro\android` (não a pasta raiz).
4. Aguarde a barra inferior dizer que o **Gradle Sync** terminou (pode levar alguns minutos na primeira vez).

---

## 6. Onde encontrar o terminal dentro do Android Studio

Se precisar rodar comandos depois, clique no ícone **Terminal** (`>_`) na barra lateral esquerda ou inferior do Android Studio.

---

## 7. Conferência de SDK (API 36 e Java 21)

1. No menu superior, abra **Tools → SDK Manager** (ou *Settings → Languages & Frameworks → Android SDK*).
2. Na aba **SDK Platforms**, marque **Android API 36** (se ainda não estiver marcada) e clique em **Apply**.
3. Na aba **SDK Tools**, verifique se **Android SDK Build-Tools** e **Android SDK Platform-Tools** estão instalados.

---

## 8. Como ativar a Depuração USB no Galaxy Tab S6 Lite

1. No tablet, abra **Configurações → Sobre o tablet → Informações do software**.
2. Toque **7 vezes** seguidas em **Número de compilação** (digite sua senha se pedir). Aparecerá *"Modo de desenvolvedor ativado"*.
3. Volte para **Configurações → Opções do desenvolvedor**.
4. Ative a chave **Depuração USB**.

---

## 9. Como conectar o tablet ao computador

1. Conecte o Galaxy Tab S6 Lite ao computador com um **cabo USB de boa qualidade** (que transmita dados).
2. Na tela do tablet aparecerá *"Permitir depuração USB?"*.
3. Marque **Sempre permitir a partir deste computador** e toque em **Permitir**.
4. No topo do Android Studio, o nome do seu tablet (**SM-P613** ou **Galaxy Tab S6 Lite**) aparecerá na lista de dispositivos.

---

## 10. Como gerar o arquivo APK

Você tem duas formas fáceis:

### Opção A — Pelo menu visual (mais simples)
1. No Android Studio, clique no menu **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
2. Quando terminar, clique em **locate** na notificação no canto inferior direito.
3. O arquivo estará em:
   `android/app/build/outputs/apk/debug/app-debug.apk`

### Opção B — Pelo Terminal
No terminal dentro da pasta `android`:
- No Windows:
  ```bash
  .\gradlew.bat assembleDebug
  ```
- No Mac/Linux:
  ```bash
  ./gradlew assembleDebug
  ```

---

## 11. Como instalar o aplicativo no tablet

### Opção A — Direto pelo Android Studio
Com o tablet conectado e selecionado na barra superior, clique no botão verde **▶ Run**. O EstudaPro será instalado e aberto automaticamente no tablet.

### Opção B — Instalando o APK manualmente
1. Copie `app-debug.apk` para a pasta **Downloads** do tablet.
2. Abra **Meus Arquivos** no tablet e toque no arquivo.
3. Se pedir permissão, toque em **Configurações → Permitir desta fonte**.
4. Toque em **Instalar**.

---

## 12. Como atualizar no futuro SEM perder seus dados

1. **Nunca desinstale** o aplicativo antes de instalar uma nova versão (desinstalar apaga o armazenamento local).
2. Mantenha sempre o mesmo identificador de pacote (`io.estudapro.app`) e a mesma assinatura (debug durante testes; mesma keystore na versão final).
3. Baixe o novo código, repita `npm install`, `npm run pdf:assets`, `npm run build`, `npx cap sync android` e gere/instale o novo APK por cima do anterior.
4. Por segurança, antes de qualquer atualização grande, faça um backup JSON completo pela própria seção **Configurações / Exportar** do EstudaPro e guarde seus PDFs originais.

---

## Limitação conhecida atual (sincronização e modo offline Android)

No estado atual do projeto, o frontend completo do EstudaPro está integrado ao projeto Android (`webDir: 'dist'`) junto aos plugins nativos Kotlin de **S Pen**, **Arquivos (SAF/Compartilhar)** e **Ciclo de Vida/Voltar**. O banco local SQLite (`server/sqlite-db.ts`) e as rotas `/api/*` funcionam no servidor local Node/Express durante o desenvolvimento; para uso 100% independente no tablet sem servidor local, a próxima etapa obrigatória é finalizar o adaptador offline nativo SQLite/Supabase no bundle Android (detalhado em `DEVELOPMENT_STATUS.md`).
