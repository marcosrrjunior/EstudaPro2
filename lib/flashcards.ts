import {z} from 'zod';
import {dayKey,type Filter} from './domain';
import type {State} from './types';
import type {AnnotationInput} from './pdf-annotations';
export const flashcardContent=z.object({front:z.string().trim().min(1,'Escreva a pergunta.').max(1000),back:z.string().trim().min(1,'Escreva a resposta.').max(6000)});
export const createFlashcardSchema=flashcardContent.extend({pdf_id:z.string().uuid(),annotation_id:z.string().uuid(),source_revision:z.number().int().min(0)});
export const editFlashcardSchema=flashcardContent.extend({second:flashcardContent.optional(),revision:z.number().int().min(0)});
export const reviewFlashcardSchema=z.object({revision:z.number().int().min(0),operation_id:z.string().uuid(),result:z.enum(['remembered','forgot']),grade:z.enum(['again','hard','good','easy']).optional()}).refine(d=>!d.grade||(d.grade==='again')===(d.result==='forgot'));
export function annotationText(input:AnnotationInput){return input.kind==='highlight'?input.quote:input.kind==='text'?input.text:'';}
export function selectFlashcards(state:Pick<State,"subjects"|"flashcards"|"preferences"|"examSubjects">,f:Filter={}){return state.flashcards.filter(card=>(!f.subjectId||card.subject_id===f.subjectId)&&(!f.examId||!!card.subject_id&&state.examSubjects.some(link=>link.subject_id===card.subject_id&&link.exam_id===f.examId))&&(!f.from||dayKey(card.created_at,state.preferences.timezone)>=f.from)&&(!f.to||dayKey(card.created_at,state.preferences.timezone)<=f.to));}
