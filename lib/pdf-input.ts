export type PdfInputMode = 'pen' | 'all';
export type PointerSample = {pointerId:number;pointerType:string;clientX:number;clientY:number};
/** Touch is navigation by default. Mouse remains available on computers. */
export function canAnnotate(pointerType:string, mode:PdfInputMode) {
  return pointerType === 'pen' || pointerType === 'mouse' || (pointerType === 'touch' && mode === 'all');
}

/** Explicit pan for annotation surfaces (touch-action:none before pointerdown).
 * No promise of palm rejection: contacts before pen-down are indistinguishable.
 * Any contact held while the pen writes is discarded until it is lifted.
 */
export class PdfTouchPan {
  private contacts = new Map<number, {x:number;y:number}>();
  private pen: number | null = null;
  reset() { this.contacts.clear(); this.pen = null; }
  penDown(id:number) { this.pen = id; this.contacts.clear(); }
  penUp(id:number) { if (this.pen === id) this.pen = null; }
  down(event:PointerSample) {
    if (this.pen === null) this.contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
  }
  move(event:PointerSample) {
    const old = this.contacts.get(event.pointerId);
    if (!old || this.pen !== null) return null;
    this.contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if (this.contacts.size !== 1) return null;
    return {x:old.x-event.clientX,y:old.y-event.clientY};
  }
  up(id:number) { this.contacts.delete(id); }
}

// Pointer Events: barrel button (2) or an eraser tip (32). A barrel
// button can generate pointerdown in mid-air, before the tip touches.
export function penShortcut(e:Pick<PointerEvent,'pointerType'|'buttons'|'button'|'pressure'|'type'>){
  if(e.pointerType!=='pen'||e.type==='pointercancel'||e.type==='pointerup')return 'off';
  const barrel=(e.buttons&2)!==0,eraser=(e.buttons&32)!==0;
  if(!barrel&&!eraser&&!(e.type==='pointerdown'&&(e.button===2||e.button===5)))return 'off';
  return (e.buttons&1)!==0||e.pressure>0||eraser?'erase':'hover';
}
