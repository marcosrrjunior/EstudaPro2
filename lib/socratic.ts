import {quickTurn} from './tutor-quick';
import {z} from 'zod';
import type {Memory} from './fsrs';

export const levels={quiet:'Silencioso',subtle:'Discreto',active:'Ativo',guided:'Intensivo'};
export type Level=keyof typeof levels;
export const outcomes={complete:'Bem fundamentada',partial:'Parcial',conflict:'Possível contradição',uncertain:'Faltam elementos'};
export type Outcome=keyof typeof outcomes;
export const assessment=z.object({
 status:z.enum(['complete','partial','conflict','uncertain']),
 comment:z.string().trim().min(1).max(800),
 evidence:z.string().trim().min(5).max(550),
 follow:z.string().trim().min(5).max(400)
});
export type Assessment=z.infer<typeof assessment>;
export function verifyAssessment(raw:string,excerpt:string){
 const data=assessment.parse(JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')));
 const clean=(s:string)=>s.replace(/\s+/g,' ').normalize('NFC');
 if(!clean(excerpt).includes(clean(data.evidence)))throw Error('Fonte divergente');
 return data;
}
export const hints=[
 'Ajude a identificar o assunto sem entregar a resposta.',
 'Oriente a procurar uma condição, um fundamento ou uma ressalva específica. Não repita a pista inicial.',
 'Dê uma estrutura de resposta com lacunas, sem preenchê-las.'
];
export const weak=(m?:Memory)=>m?.grade==='again'||m?.grade==='hard';
export function questionSet(text:string,revisit=false){
 const q=quickTurn(text);
 const key=q.question.match(/“([^”]+)”/)?.[1]||q.question;
 return [(revisit?'Na retomada: ':'')+q.question,
 q.hint+' Que expressão do PDF fundamenta sua resposta?',
 q.question.includes('Qual ressalva')?'Dê um exemplo em que a ressalva afaste a regra “'+key+'”.':
 q.question.startsWith('Qual prazo')?'No caso “'+key+'”, como você verificaria se a parte agiu a tempo?':
 q.options.length?'Em “'+key+'”, o que mudaria se o outro verbo fosse usado?':
 q.question.startsWith('A quem')?'Se outra autoridade praticasse esse ato, qual trecho você usaria para questionar a competência?':
 'Dê um exemplo que complete a ideia de “'+key+'” e explique por que ele se encaixa.'];
}
export function invitation(level:Level,text:string,important:boolean){
 if(level==='quiet'||text.trim().length<25)return null;
 if(level==='subtle')return important?{delay:2500,label:'Tutor'}:null;
 return {delay:level==='guided'?8000:30000,label:level==='guided'?'Praticar em 3 passos':important?'Retomar este ponto':'Tentar uma pergunta'};
}
