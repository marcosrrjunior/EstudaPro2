import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { PointerInputTool, StylusInputSample } from './stylus/types';

export interface EstudaProStylusNativePlugin {
  getCapabilities(): Promise<{
    nativeBridge: boolean;
    hasTouchScreen: boolean;
    supportsPressure: boolean;
    supportsTilt: boolean;
  }>;
  addListener(
    eventName: 'stylusEvent',
    listener: (sample: StylusInputSample & { action: string; source: number }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'stylusCancel',
    listener: () => void,
  ): Promise<PluginListenerHandle>;
}

export interface EstudaProFilesNativePlugin {
  pickDocument(): Promise<{ name: string; mimeType: string; sizeBytes: number; localPath: string } | null>;
  consumePendingIntent(): Promise<{ name: string; mimeType: string; sizeBytes: number; localPath: string } | null>;
  getStorageSummary(): Promise<{ documentsBytes: number; annotationsBytes: number; cacheBytes: number; rootPath: string }>;
  clearCache(): Promise<{ clearedBytes: number }>;
  addListener(
    eventName: 'incomingDocument',
    listener: (file: { name: string; mimeType: string; sizeBytes: number; localPath: string }) => void,
  ): Promise<PluginListenerHandle>;
}

export interface EstudaProLifecycleNativePlugin {
  getAppInfo(): Promise<{ versionName: string; versionCode: number; sdkInt: number; isDeX: boolean }>;
  addListener(
    eventName: 'lifecycleState',
    listener: (event: { state: 'active' | 'paused' | 'stopped' | 'screen_off' }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'backButton',
    listener: (event: { canGoBack: boolean }) => void,
  ): Promise<PluginListenerHandle>;
}

export const EstudaProStylus = registerPlugin<EstudaProStylusNativePlugin>('EstudaProStylus');
export const EstudaProFiles = registerPlugin<EstudaProFilesNativePlugin>('EstudaProFiles');
export const EstudaProLifecycle = registerPlugin<EstudaProLifecycleNativePlugin>('EstudaProLifecycle');

export function isAndroidNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

export function mapPointerTypeToTool(pointerType: string, buttons: number): PointerInputTool {
  if (pointerType === 'pen') {
    if ((buttons & 32) !== 0) return 'eraser';
    return 'stylus';
  }
  if (pointerType === 'touch') return 'finger';
  if (pointerType === 'mouse') return 'mouse';
  return 'unknown';
}

/**
 * Conecta os listeners nativos do Android (S Pen, ciclo de vida e botão Voltar)
 * quando executando no Capacitor. Em navegadores comuns retorna no-op seguro.
 */
export function attachStylusBridge(): () => void {
  if (!isAndroidNative()) {
    // Ainda garante sinalização de cancelamento/perda de foco no navegador para a borracha temporária.
    const emitReset = () => {
      window.dispatchEvent(new CustomEvent('estudapro:stylus-reset'));
    };
    window.addEventListener('blur', emitReset);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) emitReset();
    });
    return () => {
      window.removeEventListener('blur', emitReset);
    };
  }

  const handles: PluginListenerHandle[] = [];
  let disposed = false;

  (async () => {
    try {
      const h1 = await EstudaProStylus.addListener('stylusEvent', (sample) => {
        window.dispatchEvent(new CustomEvent('estudapro:native-stylus', { detail: sample }));
      });
      const h2 = await EstudaProStylus.addListener('stylusCancel', () => {
        window.dispatchEvent(new CustomEvent('estudapro:stylus-reset'));
      });
      const h3 = await EstudaProLifecycle.addListener('lifecycleState', (ev) => {
        window.dispatchEvent(new CustomEvent('estudapro:lifecycle', { detail: ev }));
        if (ev.state !== 'active') {
          window.dispatchEvent(new CustomEvent('estudapro:stylus-reset'));
        }
      });
      const h4 = await EstudaProLifecycle.addListener('backButton', () => {
        // Prioridade hierárquica do botão voltar:
        // 1. Menu contextual -> 2. Diálogo -> 3. Seleção -> 4. Painel lateral -> 5. Biblioteca
        const openDialog = document.querySelector<HTMLDialogElement>('dialog[open]');
        if (openDialog) {
          openDialog.close();
          return;
        }
        const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        document.dispatchEvent(esc);
      });
      if (disposed) {
        await Promise.all([h1.remove(), h2.remove(), h3.remove(), h4.remove()]);
      } else {
        handles.push(h1, h2, h3, h4);
      }
    } catch {
      // Plugin nativo indisponível neste build
    }
  })();

  return () => {
    disposed = true;
    for (const h of handles) {
      void h.remove();
    }
  };
}
