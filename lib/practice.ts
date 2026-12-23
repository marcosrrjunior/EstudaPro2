import {z} from 'zod';
import {prioritize} from './review-priority';
import {type Memory,type Grade} from './fsrs';
import {makeQuestion} from './notebook-review';
export const strategies={smart:'Inteligente',original:'Ordem do material',random:'Aleatória',hard:'Com dificuldade',due:'Pendentes',new:'Inéditos'};
export const formats={original:'Perguntas',gap:'Lacunas',judge:'Certo ou errado',case:'Casos concretos',mixed:'Misto'};
export const optionsSchema=z.object({
 limit:z.union([z.literal(5),z.literal(10),z.literal(20),z.literal(0)]),
 minutes:z.union([z.literal(5),z.literal(10),z.literal(20),z.literal(0)]),
 retention:z.union([z.literal(85),z.literal(90),z.literal(95)]),
 strategy:z.enum(['smart','original','random','hard','due','new']),
 format:z.enum(['original','gap','judge','case','mixed'])
});
export type Options=z.infer<typeof optionsSchema>;
export const defaults:Options={limit:10,minutes:0,retention:90,strategy:'smart',format:'original'};
export function plan<T extends {key:string}>(items:T[],memories:Record<string,Memory|undefined>,opt:Options,now:number){
 const rows=opt.strategy==='smart'||opt.strategy==='due'
  ?prioritize(items,item=>memories[item.key],opt.retention,now,opt.strategy==='smart')
  :items.filter(({key})=>{
    const m=memories[key];
    if(opt.strategy==='new')return !m;
    if(opt.strategy==='hard')return m?.grade==='again'||m?.grade==='hard';
    return true;
   });
 if(opt.strategy==='random'){
  for(let i=rows.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
 }
 return opt.limit?rows.slice(0,opt.limit):rows;
}
export function promptFor(format:Options['format'],index:number,quote:string,card?:{front:string;back:string},seed=0){
 const mode=format==='mixed'?(['original','gap','judge','case'] as const)[index%4]:format;
 const text=(card?.back||quote).trim();
 const base=card?{kind:'Flashcard',front:card.front,back:card.back}:makeQuestion(text);
 if(mode==='original')return card?base:{kind:'Pergunta',front:base.kind==='Lacuna'?'Que informação completa este trecho? '+base.front:base.front,back:text};
 if(mode==='gap'){
  const q=makeQuestion(text);
  return q.kind==='Lacuna'?q:{kind:'Lacuna',front:(card?.front||'Complete a expressão')+' […]',back:text};
 }
 if(mode==='judge'){
  // Test fidelity to the reference, never assert a fabricated legal conclusion.
  const changed=text.replace(/\b\d{1,6}\b|\b(?:sempre|nunca|todos|nenhum|permitido|vedado)\b/iu,t=>/^\d/.test(t)?String(Number(t)+1):({sempre:'nunca',nunca:'sempre',todos:'nenhum',nenhum:'todos',permitido:'vedado',vedado:'permitido'} as Record<string,string>)[t.toLowerCase()]);
  const invert=(index+seed)%2===1;
  const candidate=invert&&changed!==text?changed:text;
  const negative=invert&&changed===text;
  return {kind:'Certo ou errado',front:(card?card.front+' · ':'')+'O trecho abaixo '+(negative?'difere da':'reproduz a')+' referência. Certo ou errado?\n“'+candidate+'”',back:(invert?'Errado. ':'Certo. ')+'Referência: '+text};
 }
 const claim=text.match(/^(.{3,110}?)\s+(?:é|são|deve|pode|não|será|consiste|tem)\s/i)?.[1];
 const amount=text.match(/\b(\d{1,4})\s+(dias?|horas?|meses|anos?)\b/i);
 if(amount&&/prazo|até |máximo|no limite/i.test(text))return {kind:'Caso · prazo',front:'Uma equipe registrou '+(Number(amount[1])+1)+' '+amount[2]+' na ficha de estudo. Compare com o prazo da fonte e corrija a ficha. '+(card?.front||text.replace(amount[0],'[…]')),back:text};
 return {kind:'Caso · aplicação',front:'Você precisa corrigir um parecer que ignorou '+(claim?'o seguinte ponto: “'+claim+'”':'uma informação do material')+'. '+(card?.front||base.front)+' Qual fundamento você usaria e o que mudaria na conclusão?',back:'Compare sua justificativa com a fonte: '+text};
}
export function summarize(answers:Record<string,Grade>){
 const all=Object.values(answers),count=all.length,errors=all.filter(g=>g==='again').length;
 return {count,errors,hard:all.filter(g=>g==='hard').length,remembered:count-errors,percent:count?Math.round(100*(count-errors)/count):null};
}
