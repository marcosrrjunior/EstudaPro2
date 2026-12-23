import {z, ZodError} from 'zod';
import {AppError, type DB} from './repository';
import {MAX_PDF_BYTES, type PdfDocument} from './pdf-types';

export const pdfId = z.string().uuid();
export const pdfProgress = z.object({
  current_page: z.number().int().min(1).max(100000),
  total_pages: z.number().int().min(1).max(100000),
  revision: z.number().int().min(0),
}).refine(d => d.current_page <= d.total_pages, 'Página fora do documento.');
export const pdfMetadata = z.object({
  title: z.string().trim().min(1).max(180),
  subject_id: z.string().uuid().nullable().default(null),
});

export const pdfMetadataUpdate=pdfMetadata.extend({
  action:z.literal('metadata'),
  subject_id:z.string().uuid().nullable(),
  revision:z.number().int().min(0),
}).strict();

export interface StoredPdf extends PdfDocument {user_id: string; storage_key: string; sha256: string}
export function publicPdf(row: StoredPdf): PdfDocument {
  const {id,title,original_name,bytes,subject_id,current_page,total_pages,revision,created_at,updated_at} = row;
  return {id,title,original_name,bytes,subject_id,current_page,total_pages,revision,created_at,updated_at};
}
export async function getOwnedPdf(db: DB, user: string, id: string) {
  pdfId.parse(id);
  const row = await db.prepare('SELECT * FROM pdf_documents WHERE id=? AND user_id=?').bind(id,user).first<StoredPdf>();
  if (!row) throw new AppError('PDF não encontrado ou acesso negado.',404);
  return row;
}
export function checkMutationOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new AppError('Origem não autorizada.',403);
  }
}
export async function readPdfBody(request: Request): Promise<Uint8Array> {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/pdf') throw new AppError('Envie um arquivo PDF.',415);
  if (Number(request.headers.get('content-length')) > MAX_PDF_BYTES) throw new AppError('O limite é 20 MB por PDF.',413);
  const reader = request.body?.getReader();
  if (!reader) throw new AppError('Selecione um PDF para enviar.');
  const parts: Uint8Array[] = [];let size = 0;
  while (true) {
    const {done,value} = await reader.read();if (done) break;
    size += value.byteLength;
    if (size > MAX_PDF_BYTES) {await reader.cancel();throw new AppError('O limite é 20 MB por PDF.',413);}
    parts.push(value);
  }
  const bytes = new Uint8Array(size);let offset = 0;
  for (const part of parts) {bytes.set(part,offset);offset += part.byteLength;}
  if (size < 8 || !new TextDecoder().decode(bytes.subarray(0,8)).startsWith('%PDF-')) throw new AppError('O arquivo não possui um cabeçalho PDF válido.');
  return bytes;
}
export function parseByteRange(header: string | null, size: number): {offset:number;length:number} | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) throw new AppError('Intervalo de bytes inválido.',416);
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) throw new AppError('Intervalo de bytes inválido.',416);
  return {offset:start,length:end-start+1};
}
export function pdfFailure(error: unknown): {message:string;status:number} {
  if (error instanceof AppError) return {message:error.message,status:error.status};
  if (error instanceof ZodError) return {message:error.issues.map(i=>i.message).join(' '),status:400};
  if (error instanceof SyntaxError || error instanceof URIError) return {message:'Dados inválidos. Confira o arquivo e tente novamente.',status:400};
  console.error('pdf_request_failed',error instanceof Error ? error.name : 'Error');
  return {message:'Não foi possível concluir a operação com o PDF. Tente novamente.',status:503};
}
