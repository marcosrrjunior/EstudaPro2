export interface PdfSearchHit {page:number; before:string; match:string; after:string}
export const MAX_SEARCH_HITS=1000;
export function searchPage(text:string,query:string,page:number,limit=MAX_SEARCH_HITS):PdfSearchHit[]{
  // Case folding preserves offsets for Portuguese; whitespace joins PDF line breaks.
  const source=text.replace(/\s+/g,' '),needle=query.trim().replace(/\s+/g,' ').toLowerCase();
  if(!needle)return [];
  const lower=source.toLowerCase(),hits:PdfSearchHit[]=[];
  let offset=0,index:number;
  while(hits.length<limit&&(index=lower.indexOf(needle,offset))!==-1){
    hits.push({page,before:(index>55?'…':'')+source.slice(Math.max(0,index-55),index),match:source.slice(index,index+needle.length),after:source.slice(index+needle.length,index+needle.length+75)+(index+needle.length+75<source.length?'…':'')});
    offset=index+needle.length;
  }
  return hits;
}
interface SearchDocument {numPages:number;getPage:(page:number)=>Promise<{getTextContent:()=>Promise<{items:unknown[]}>;cleanup:()=>unknown}>}
export async function searchPdf(pdf:SearchDocument,query:string,signal:AbortSignal,onProgress:(page:number)=>void){
  const hits:PdfSearchHit[]=[];let failed=0,scanned=0;
  for(let number=1;number<=pdf.numPages;number++){
    signal.throwIfAborted();
    let page:Awaited<ReturnType<SearchDocument["getPage"]>>|undefined;
    try{
      page=await pdf.getPage(number);signal.throwIfAborted();
      const content=await page.getTextContent();signal.throwIfAborted();
      const text=content.items.map(item=>item&&typeof item==='object'&&'str' in item&&typeof item.str==='string'?item.str:'').join(' ');
      hits.push(...searchPage(text,query,number,MAX_SEARCH_HITS-hits.length));
    }catch(error){if(signal.aborted)throw error;failed++;}
    finally{page?.cleanup();}
    scanned=number;onProgress(number);
    if(hits.length>=MAX_SEARCH_HITS)break;
    // Yield between pages, and never retain document-wide text or canvas buffers.
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  return {hits,failed,scanned,limited:hits.length>=MAX_SEARCH_HITS};
}
