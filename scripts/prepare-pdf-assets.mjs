import {cpSync,mkdirSync,copyFileSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';

const source=resolve('node_modules/pdfjs-dist'),target=resolve('public/pdfjs');
if(!existsSync(source))throw new Error('Instale as dependências antes de preparar o leitor de PDF.');
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});
copyFileSync(resolve(source,'legacy/build/pdf.worker.min.mjs'),resolve(target,'pdf.worker.min.mjs'));
copyFileSync(resolve(source,'legacy/build/pdf.min.mjs'),resolve(target,'pdf.min.mjs'));
copyFileSync(resolve(source,'LICENSE'),resolve(target,'LICENSE'));
for(const directory of ['cmaps','standard_fonts','wasm','iccs'])cpSync(resolve(source,directory),resolve(target,directory),{recursive:true});
const version=JSON.parse(readFileSync(resolve(source,'package.json'),'utf8')).version;
console.log(`PDF.js ${version}: worker e recursos preparados para hospedagem local.`);
