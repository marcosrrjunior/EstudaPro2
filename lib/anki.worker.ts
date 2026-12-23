import {readAnki} from './anki';

self.onmessage=async ({data}:MessageEvent<File>)=>{
 try{
  self.postMessage(await readAnki(new Uint8Array(await data.arrayBuffer())));
 }catch(error){
  self.postMessage({error:error instanceof Error?error.message:'Não foi possível ler o pacote.'});
 }
};
