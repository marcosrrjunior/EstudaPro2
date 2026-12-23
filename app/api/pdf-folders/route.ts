import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,pdfFailure} from '@/lib/pdf-files';
import {readAnnotationJson} from '@/lib/pdf-annotation-store';
import {listPdfFolders,changePdfFolder} from '@/lib/pdf-folders';
export const dynamic='force-dynamic';
async function context(){const user=await getChatGPTUser();if(!user)throw new AppError('Entre para acessar suas pastas.',401);if(!env.DB)throw new AppError('Banco indisponível.',503);return {db:env.DB as unknown as DB,user:user.userId};}
function fail(error:unknown){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
export async function GET(){try{const {db,user}=await context();return privateJson(await listPdfFolders(db,user));}catch(e){return fail(e);}}
export async function POST(request:Request){try{const {db,user}=await context();checkMutationOrigin(request);await changePdfFolder(db,user,await readAnnotationJson(request));return privateJson({ok:true});}catch(e){return fail(e);}}
