import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,pdfFailure} from '@/lib/pdf-files';
import {syncInput,synchronize} from '@/lib/study-sync';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 try{
  checkMutationOrigin(req);
  const user=await getChatGPTUser();
  if(!user||!env.DB)throw new AppError('Sessão indisponível.',401);
  const raw=await req.text();
  if(raw.length>800000)throw new AppError('Sessão muito grande.',413);
  const {owner,...body}=JSON.parse(raw);
  if(owner!==user.userId)throw new AppError('Conta alterada. Reabra a página.',409);
  return privateJson(await synchronize(env.DB as unknown as DB,user.userId,syncInput.parse(body)));
 }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status})}
}
