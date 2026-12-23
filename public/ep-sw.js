const nameOfCache='estudapro-offline-shell-1';
const assets=['/offline.html','/offline.js','/offline.css','/favicon.svg','/pdfjs/pdf.min.mjs','/pdfjs/pdf.worker.min.mjs'];
assets.push(...['/pdfjs/standard_fonts/LiberationSans-Regular.ttf', '/pdfjs/standard_fonts/FoxitSymbol.pfb', '/pdfjs/standard_fonts/FoxitDingbats.pfb', '/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb', '/pdfjs/standard_fonts/FoxitFixed.pfb', '/pdfjs/standard_fonts/FoxitSerifBold.pfb', '/pdfjs/standard_fonts/FoxitFixedBold.pfb', '/pdfjs/standard_fonts/FoxitSerifItalic.pfb', '/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb', '/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf', '/pdfjs/standard_fonts/FoxitFixedItalic.pfb', '/pdfjs/standard_fonts/LiberationSans-Italic.ttf', '/pdfjs/standard_fonts/FoxitSerif.pfb', '/pdfjs/standard_fonts/LiberationSans-Bold.ttf']);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(nameOfCache);
 await Promise.all(assets.map(async path=>{
  const response=await fetch(path,{cache:'reload'});
  const mime=response.headers.get('content-type')||'';
  if(!response.ok||!path.includes('/standard_fonts/')&&!mime.includes(path.endsWith('html')?'html':path.endsWith('css')?'css':path.endsWith('svg')?'svg':'javascript'))throw Error(path);
  if(response.redirected&&new URL(response.url).pathname!=='/offline')throw Error(path);
  await cache.put(path,response.redirected?new Response(response.body,{headers:{'Content-Type':mime}}):response);
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.search)return;
 if(r.mode==='navigate'&&['/','/leitor','/offline','/offline.html'].includes(u.pathname)){
  e.respondWith(fetch(r).catch(async()=> (await caches.open(nameOfCache)).match('/offline.html')));
 }else if(assets.includes(u.pathname)){
  e.respondWith(fetch(r).catch(async()=> (await caches.open(nameOfCache)).match(u.pathname)));
 }
});
