export async function syncStudy<T>(owner:string,payload:object){
 const body=JSON.stringify({owner,...payload});
 const response=await fetch('/api/study-sync',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:new Blob([body]).size<50000,signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error(response.status===409?'Sessão alterada em outro dispositivo. Reabra para sincronizar.':'Sincronização indisponível. O progresso continua neste navegador.');
 return await response.json() as T;
}
export async function scopeHash(value:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
