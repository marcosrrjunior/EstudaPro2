/** Budgets cover canvas backing stores, not the whole WebView/PDF worker. */
export const PDF_CANVAS_BUDGET = 8_000_000;
export function canvasPixelLimit(mountedPages: number) {
  return Math.min(4_000_000, Math.floor(PDF_CANVAS_BUDGET / Math.max(1, mountedPages)));
}
export function canvasRatio(width: number, height: number, dpr: number, pixels: number) {
  return Math.min(dpr || 1, 2, Math.sqrt(pixels / (width * height)), 16000 / width, 16000 / height);
}

/** One queue per document. Cancelled queued pages never start expensive work. */
export function createRenderQueue(limit = 2) {
  let running = 0;
  const waiting: Array<() => void> = [];
  return {
    acquire(signal: AbortSignal): Promise<(() => void) | null> {
      if (signal.aborted) return Promise.resolve(null);
      return new Promise(resolve => {
        const abort = () => {
          const index = waiting.indexOf(start);
          if (index >= 0) waiting.splice(index, 1);
          resolve(null);
        };
        const start = () => {
          signal.removeEventListener('abort', abort);
          if (signal.aborted) { resolve(null); return; }
          running++;
          let released = false;
          resolve(() => {
            if (released) return;
            released = true;
            running--;
            waiting.shift()?.();
          });
        };
        if (running < limit) start();
        else { waiting.push(start); signal.addEventListener('abort', abort, {once:true}); }
      });
    },
  };
}
export type PdfRenderQueue = ReturnType<typeof createRenderQueue>;
