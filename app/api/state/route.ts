import {privateJson} from '@/lib/http';
import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {getReaderState,getState,initializeUser,type DB} from '@/lib/repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const user=await getChatGPTUser();if(!user)return privateJson({error:'Entre com sua conta do ChatGPT.'},{status:401});if(!env.DB)return privateJson({error:'O banco de dados está temporariamente indisponível.'},{status:503});const db=env.DB as unknown as DB;await initializeUser(db,user.userId);
 if(new URL(request.url).searchParams.get('scope')==='identity')return privateJson({owner:user.userId});
 const load=new URL(request.url).searchParams.get('scope')==='reader'?getReaderState:getState;
 return privateJson(await load(db,user.userId),{headers:{'Cache-Control':'no-store'}})}catch{console.error('state_load_failed');return privateJson({error:'Não foi possível carregar seus dados. Tente novamente.'},{status:503})}}
