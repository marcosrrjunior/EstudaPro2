'use client';
import {motionTime} from './interaction';
import {useLayoutEffect,useRef} from 'react';
import type {ReaderView} from '@/lib/reader-scope';
import './motion.css';

const order:Record<ReaderView,number>={pdf:0,flashcards:1,notebooks:2,settings:3};

export function useContentTransition(key:ReaderView){
 const ref=useRef<HTMLElement>(null),previous=useRef(key);
 useLayoutEffect(()=>{
  const from=previous.current;
  previous.current=key;
  const surface=ref.current;
  if(from===key||!surface)return;
  // Reset only when the new section commits, never while its module is loading.
  window.scrollTo({top:0,behavior:'instant'});
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.matches||document.hidden||typeof surface.animate!=='function')return;

  // Keep fixed reader controls anchored to the viewport. Only the heading moves.
  const duration=motionTime(surface,'--section-in');
  if(!duration)return;
  const timing={duration,easing:getComputedStyle(surface).getPropertyValue('--ease').trim()||'ease-out'};
  const animations=[surface.animate([{opacity:.42},{opacity:1}],timing)];
  const heading=surface.querySelector<HTMLElement>('.paper-heading h1, .nb.ed > .ed-top .ed-path');
  if(heading){
   const offset=order[key]>order[from]?9:-9;
   animations.push(heading.animate([
    {translate:offset+'px 0'},{translate:'0 0'}
   ],timing));
  }
  const stop=()=>animations.forEach(animation=>animation.cancel());
  const visibility=()=>{if(document.hidden)stop()};
  preference.addEventListener('change',stop);
  document.addEventListener('visibilitychange',visibility);
  return()=>{
   stop();
   preference.removeEventListener('change',stop);
   document.removeEventListener('visibilitychange',visibility);
  };
 },[key]);
 return ref;
}
