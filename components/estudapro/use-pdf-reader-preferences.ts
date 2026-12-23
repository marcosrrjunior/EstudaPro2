'use client';
import {useEffect,useState} from 'react';
import {parsePdfReaderPreferences,pdfReaderPreferencesKey} from '@/lib/pdf-annotations';

export function usePdfReaderPreferences(userId:string){
  const [preferences,setPreferences]=useState(()=>parsePdfReaderPreferences(null));
  const [preferenceError,setError]=useState('');
  useEffect(()=>{
    setError('');
    try{setPreferences(parsePdfReaderPreferences(localStorage.getItem(pdfReaderPreferencesKey(userId))));}
    catch{setPreferences(parsePdfReaderPreferences(null));setError('As preferências ficarão disponíveis apenas nesta sessão.');}
  },[userId]);
  function updatePreferences(next:typeof preferences){
    setPreferences(next);
    try{localStorage.setItem(pdfReaderPreferencesKey(userId),JSON.stringify(next));setError('');}
    catch{setError('Não foi possível guardar as preferências neste navegador. As marcações continuam salvas na sua conta.');}
  }
  return {preferences,updatePreferences,preferenceError};
}
