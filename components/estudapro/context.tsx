'use client';
import {createContext,useContext} from 'react';
import type {State} from '@/lib/types';
import type {Filter} from '@/lib/domain';
export type View='focus'|'overview'|'notebooks'|'flashcards'|'pdf'|'dashboard'|'study'|'planning'|'exams'|'subjects'|'questions'|'reviews'|'analysis'|'reports'|'assistant'|'settings';
export interface AppContext {userId:string;state:State;filter:Filter;setFilter:(f:Filter)=>void;view:View;navigate:(v:View,pdf?:{id:string;page?:number;mark?:string})=>void;busy:boolean;mutate:(body:Record<string,unknown>,success?:string)=>Promise<boolean>;refresh:()=>Promise<void>;open:(kind:string,record?:unknown)=>void;remove:(entity:string,id:string,name:string)=>void;serverOffset:number}
export const Context=createContext<AppContext|null>(null);
export function useApp(){const c=useContext(Context);if(!c)throw new Error('Contexto indisponível');return c}
