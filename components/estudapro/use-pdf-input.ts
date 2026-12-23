'use client';
import {useEffect,useRef,type PointerEvent} from 'react';
import {PdfTouchPan,type PdfInputMode} from '@/lib/pdf-input';

export function usePdfInput(tool:string, mode:PdfInputMode) {
  const pan = useRef(new PdfTouchPan());
  const manual = mode === 'pen' && ['ink','erase','text'].includes(tool);
  useEffect(() => { pan.current.reset(); return () => pan.current.reset(); }, [tool,mode]);
  function consume(event:PointerEvent<HTMLDivElement>) {
    if (!manual || event.pointerType !== 'touch') return false;
    event.preventDefault();event.stopPropagation();return true;
  }
  return {
    onPointerDownCapture(event:PointerEvent<HTMLDivElement>) {
      if (event.pointerType === 'pen') pan.current.penDown(event.pointerId);
      if (!consume(event)) return;
      pan.current.down(event);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMoveCapture(event:PointerEvent<HTMLDivElement>) {
      if (!consume(event)) return;
      const delta = pan.current.move(event);
      if (delta) event.currentTarget.scrollBy({left:delta.x,top:delta.y,behavior:'instant'});
    },
    onPointerUpCapture(event:PointerEvent<HTMLDivElement>) {
      if (event.pointerType === 'pen') pan.current.penUp(event.pointerId);
      if (!consume(event)) return;
      pan.current.up(event.pointerId);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    },
    onPointerCancelCapture(event:PointerEvent<HTMLDivElement>) {
      pan.current.penUp(event.pointerId);pan.current.up(event.pointerId);
      consume(event);
    },
    onLostPointerCapture(event:PointerEvent<HTMLDivElement>) {
      pan.current.penUp(event.pointerId);pan.current.up(event.pointerId);
    },
  };
}
