export type QuickTurn={question:string;options:string[];correct:string;answer:string;hint:string;hinted:boolean};
export function quickTurn(text:string):QuickTurn{
 const clean=text.replace(/\s+/g,' ').trim().slice(0,2500);
 const base={answer:'',hinted:false};
 const lines=clean.split(/(?<=[.!?;])\s+/).map(x=>x.trim()).filter(x=>x.length>=12&&x.length<=300&&!x.endsWith('?'));
 const free=(question:string,hint:string)=>({...base,question,hint,options:[],correct:''});
 for(const line of lines){
  const rule=line.match(/^(.{10,180}?)\s*,?\s+(?:salvo|exceto|a menos que|ressalvad[oa]s?)\s+(.{4,})/i);
  if(rule)return free('Alguém afirma: “'+rule[1].replace(/,$/,'')+'”. Qual ressalva impede aplicar essa regra a todos os casos?','Procure a condição que limita o alcance da afirmação.');
 }
 for(const line of lines){
  const time=line.match(/\b(?:\d+|um|dois|três|cinco|dez|quinze|trinta|sessenta|noventa)\s*(?:\([^)]+\)\s*)?(?:dias?|meses|anos?|horas?)\b(?: úteis)?/i);
  if(time){
   const masked=line.replace(time[0],'___').replace(/,?\s+(?:a contar d|contad[oa]s? d|a partir d|desde ).*$/i,'');
   return free('Qual prazo completa “'+masked+'”'+(masked!==line.replace(time[0],'___')?' e qual fato inicia a contagem?':'?'),'Confira o número e a unidade de tempo. Observe se o trecho especifica dias úteis.');
  }
  const actor=line.match(/^(?:compete|cabe|incumbe)\s+(.{3,95}?)\s+([\p{L}]+(?:ar|er|ir)\s+.{5,160})/iu);
  if(actor)return free('A quem compete '+actor[2].replace(/[.;]$/,'')+'?','Identifique o órgão ou agente indicado antes da ação.');
  const modal=line.match(/\b(poderá|deverá)(?!\p{L})/iu);
  if(modal)return {...base,question:'O trecho expressa uma faculdade ou um dever? “'+line.replace(modal[0],'___')+'”',options:['Poderá','Deverá'],correct:/poderá/i.test(modal[0])?'Poderá':'Deverá',hint:'O agente tem margem de escolha ou precisa agir?'};
 }
 for(const line of lines){
  const def=line.match(/^(.{4,85}?)\s+(decorre de|consiste em|significa|depende de|exige|pressupõe|implica|é)\s+(.{6,})/i);
  if(def)return free('Segundo o texto, como se completa “'+def[1]+' '+def[2]+' ___”?','Procure o elemento que caracteriza “'+def[1]+'”.');
 }
 const line=lines.find(x=>x.length>45)||lines[0]||clean.slice(0,130);
 const words=line.split(' ');
 if(words.length>=6)return free('Como termina a afirmação “'+words.slice(0,Math.ceil(words.length*.55)).join(' ')+'…”?','Reconstrua o sentido da frase, sem precisar repeti-la literalmente.');
 return free('Que informação sobre “'+line+'” você consegue recuperar do contexto?','Se houver pouco texto, selecione um parágrafo no PDF.');
}
