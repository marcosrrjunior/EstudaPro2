import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuração do Capacitor 8/9 para o EstudaPro Android.
 *
 * Nota sobre o identificador de pacote:
 * O projeto Android herdado do repositório original (marcosrrjunior/privatemj)
 * já utiliza `io.estudapro.app` em build.gradle e strings.xml. Mantemos esse
 * identificador para preservar compatibilidade com atualizações e referências
 * existentes. Caso deseje migrar para `br.com.estudapro.app`, faça a troca
 * antes da primeira distribuição assinada.
 */
const config: CapacitorConfig = {
  appId: 'io.estudapro.app',
  appName: 'EstudaPro',
  webDir: 'dist',
  backgroundColor: '#f7f9fc',
  android: {
    path: 'android',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
};

export default config;
