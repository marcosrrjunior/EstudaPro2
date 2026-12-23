/**
 * Contratos da camada de entrada especializada para Samsung S Pen e apontadores.
 * Referência: Samsung Galaxy Tab S6 Lite (2022) — Android MotionEvent / Pointer Events.
 */

export type PointerInputTool = 'stylus' | 'finger' | 'eraser' | 'mouse' | 'unknown';

export interface StylusInputSample {
  pointerId: number;
  tool: PointerInputTool;
  x: number;
  y: number;
  pressure: number | null;
  tiltX: number | null;
  tiltY: number | null;
  contactWidth: number | null;
  contactHeight: number | null;
  primaryButtonPressed: boolean;
  secondaryButtonPressed: boolean;
  isHovering: boolean;
  timestampMs: number;
}

export interface ActiveToolSnapshot {
  toolId: string;
  config: Record<string, unknown>;
}

/**
 * Máquina de estados para uso temporário da borracha pelo botão lateral da S Pen.
 * Garante restauração da ferramenta anterior mesmo em cancelamentos ou perda de foco.
 */
export interface TemporaryEraserState {
  isActive: boolean;
  previousTool: ActiveToolSnapshot | null;
  engagedAtMs: number | null;
}

export type PalmRejectionDecision = 'accept' | 'reject_palm' | 'defer_gesture';

export interface PalmRejectionContext {
  stylusInProximity: boolean;
  stylusContactActive: boolean;
  activeTouchCount: number;
  sample: StylusInputSample;
}
