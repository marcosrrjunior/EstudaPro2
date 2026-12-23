'use client';
import {StudyArtwork} from './study-artwork';
import {useEffect,useRef,useId,useState,type ReactNode} from 'react';
import {X,ArrowUpRight,Inbox} from './study-icons';
import type {FunctionTone} from './function-colors';
export {Button} from '@/components/ui/button';
export function Panel({title,subtitle,action,children,className=''}:{title?:string;subtitle?:string;action?:ReactNode;children:ReactNode;className?:string}){return <section className={'panel '+className}>{title&&<div className="panel-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}{children}</section>}
export function Empty({icon:Icon=Inbox,title,description,action}:{icon?:typeof Inbox;title:string;description:string;action?:ReactNode}){return <div className="empty" role="status" aria-atomic="true"><StudyArtwork kind="empty"/><span className="empty-icon"><Icon size={24}/></span><h3>{title}</h3><p>{description}</p>{action}</div>}
export function Modal({title,description,children,onClose,wide=false,tone}:{title:string;description?:string;children:ReactNode;onClose:()=>void;wide?:boolean;tone?:FunctionTone}){const ref=useRef<HTMLDialogElement>(null),heading=useId();useEffect(()=>{const dialog=ref.current,previous=document.activeElement as HTMLElement|null;dialog?.showModal();dialog?.querySelector<HTMLElement>('[data-dialog-focus]:not(:disabled)')?.focus({preventScroll:true});return()=>{dialog?.close();previous?.focus({preventScroll:true})}},[]);return <dialog data-function={tone} ref={ref} className={'modal '+(wide?'wide':'')} aria-labelledby={heading} aria-describedby={description?heading+"-description":undefined} onCancel={e=>{e.preventDefault();e.stopPropagation();onClose()}} onPointerDown={e=>{
 delete e.currentTarget.dataset.backdrop;const rect=e.currentTarget.getBoundingClientRect();
 if(e.target===ref.current&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))e.currentTarget.dataset.backdrop='true';
 }} onPointerCancel={e=>{delete e.currentTarget.dataset.backdrop}} onPointerUp={e=>{
 const el=e.currentTarget,rect=el.getBoundingClientRect(),outside=el.dataset.backdrop;
 delete el.dataset.backdrop;
 if(outside&&e.target===el&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))onClose();
 }}><div className="modal-head"><div><h2 id={heading}>{title}</h2>{description&&<p id={heading+"-description"} title={description}>{description}</p>}</div><button type="button" className="icon-button" aria-label="Fechar janela" onClick={onClose}><X size={20}/></button></div><div className="modal-body">{children}</div></dialog>}
export function Field({label,children,hint}:{label:string;children:ReactNode;hint?:string}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>}
export function Tag({children,tone='blue'}:{children:ReactNode;tone?:string}){return <span className={'tag '+tone}>{children}</span>}
export function Progress({value,label}:{value:number;label?:string}){const clamped=Math.max(0,Math.min(value,100));return <div className="progress-track" role="progressbar" aria-label={label??'Progresso'} aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}><span style={{width:clamped+'%'}}/></div>}
export function TextAction({children,onClick}:{children:ReactNode;onClick:()=>void}){return <button className="text-action" onClick={onClick}>{children}<ArrowUpRight size={15}/></button>}
type LoadingArea='pdf'|'page'|'flashcards'|'notebooks'|'panel'|'settings';
const loadingLabels={pdf:'Carregando biblioteca',page:'Abrindo página',flashcards:'Preparando cartões',notebooks:'Carregando caderno',panel:'Carregando painel',settings:'Carregando configurações'};
export function Loading({area='panel',label,progress}:{area?:LoadingArea;label?:string;progress?:number}){
 const [visible,show]=useState(false);
 useEffect(()=>{
  const timer=window.setTimeout(()=>show(true),200);
  return ()=>window.clearTimeout(timer);
 },[]);
 return <div className="ep-loading" data-area={area} role="status">
  {visible&&<>
   <span className="sr-only">{label||loadingLabels[area]}</span>
   <div aria-hidden="true" className="ep-shapes">
    {area==='pdf'&&<div className="ep-folder-shapes"><i/><i/><i/></div>}
    <i/><i/><i/><i/>
    {area==='page'&&<><i/><i/><i/></>}
   </div>
   {progress!==undefined&&progress>0&&<small>{progress}%</small>}
  </>}
 </div>
}

// Keep native file selection and keyboard activation inside the field label.
export function FilePicker({name,children}:{name?:string;children:ReactNode}){
 return <span className="paper-file">
  <span className="paper-file-trigger">{children}<span aria-hidden="true">{name?'Trocar arquivo':'Escolher arquivo'}</span></span>
  {name&&<span role="status">{name}</span>}
 </span>;
}
