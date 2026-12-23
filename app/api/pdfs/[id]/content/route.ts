import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {getOwnedPdf,parseByteRange,pdfFailure} from '@/lib/pdf-files';

export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};

async function serve(request:Request,context:Context,head=false) {
  try {
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para ler este PDF.',401);
    if(!env.DB||!env.BUCKET)throw new AppError('Armazenamento indisponível.',503);
    const {id}=await context.params;
    const document=await getOwnedPdf(env.DB as unknown as DB,user.userId,id);
    let range:ReturnType<typeof parseByteRange>;
    try{range=parseByteRange(request.headers.get('range'),document.bytes);}catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status,headers:{'Content-Range':`bytes */${document.bytes}`}});}
    const headers=new Headers({
      'Content-Type':'application/pdf','Cache-Control':'private, no-store',
      'Vary':'Cookie, oai-authenticated-user-id','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"sandbox; default-src 'none'",
      'Content-Disposition':`${new URL(request.url).searchParams.get('download')==='1'?'attachment':'inline'}; filename="documento.pdf"; filename*=UTF-8''${encodeURIComponent(document.original_name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))}`,
      'Content-Length':String(range?.length??document.bytes),
    });
    if(range)headers.set('Content-Range',`bytes ${range.offset}-${range.offset+range.length-1}/${document.bytes}`);
    if(head)return new Response(null,{status:range?206:200,headers});
    const object=await env.BUCKET.get(document.storage_key,range?{range}:undefined);
    if(!object)throw new AppError('O arquivo não está mais disponível. Remova este registro e envie o PDF novamente.',404);
    return new Response(object.body,{status:range?206:200,headers});
  } catch(error) {const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
export async function GET(request:Request,context:Context){return serve(request,context);}
export async function HEAD(request:Request,context:Context){return serve(request,context,true);}
