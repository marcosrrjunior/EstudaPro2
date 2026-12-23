import {selectFlashcards} from './flashcards';
import {selectTargets,targetUnits} from './study-targets';
import type {State} from './types';
import {selectSessions,dayKey,topicProgress,mockScore,type Filter} from './domain';
import {activityLabels} from './types';
export function exportCards(state:Parameters<typeof selectFlashcards>[0],f:Filter){
 const names=new Map(state.subjects.map(s=>[s.id,s.name]));
 const subject=(id:string)=>names.get(id)??'';
 return selectFlashcards(state,f).map(c=>({id:c.id,pergunta:c.front,resposta:c.back,disciplina:c.subject_id?subject(c.subject_id):'',pdf:c.source_title,pagina:c.source_page,trecho_original:c.source_text,revisoes:c.review_count,ultima_revisao:c.last_reviewed_at??'',ultimo_resultado:c.last_result==='remembered'?'Lembrei':c.last_result==='forgot'?'Não lembrei':''}));
}
export function exportRows(state:State,type:string,f:Filter):Record<string,unknown>[] {
 const subject=(id:string)=>state.subjects.find(s=>s.id===id)?.name??'',exam=(id:string)=>state.exams.find(e=>e.id===id)?.name??'',topic=(id:string|null)=>state.topics.find(t=>t.id===id)?.name??'';
 const within=(date:string)=>(!f.from||date>=f.from)&&(!f.to||date<=f.to);
 if(type==='flashcards')return exportCards(state,f);
 if(type==='targets')return selectTargets(state,f).map(t=>({id:t.id,meta:t.title,concurso:exam(t.exam_id),disciplina:subject(t.subject_id),assunto:topic(t.topic_id),unidade:targetUnits[t.unit],objetivo:t.target,realizado:t.progress,inicio:t.start_date,prazo:t.due_date,conclusao:t.completed_at??'',observacoes:t.notes}));
 if(type==='sessions')return selectSessions(state,f).map(s=>({id:s.id,data:dayKey(s.started_at,state.preferences.timezone),inicio:s.started_at,fim:s.ended_at,concurso:exam(s.exam_id),disciplina:subject(s.subject_id),assunto:topic(s.topic_id),atividade:activityLabels[s.activity],minutos_liquidos:s.elapsed_ms/60000,concentracao:s.focus,dificuldade:s.difficulty,conteudo_concluido:s.content_completed,observacoes:s.notes}));
 if(type==='questions')return state.questions.filter(q=>(!f.examId||q.exam_id===f.examId)&&(!f.subjectId||q.subject_id===f.subjectId)&&within(q.date)&&(!f.activity||f.activity==='questions')).map(q=>({id:q.id,data:q.date,concurso:exam(q.exam_id),disciplina:subject(q.subject_id),assunto:topic(q.topic_id),banca:q.board,total:q.total,acertos:q.correct,erros:q.wrong,em_branco:q.blank,percentual_acertos:100*q.correct/q.total,segundos:q.seconds,fonte:q.source,observacoes:q.notes}));
 if(type==='reviews')return state.reviews.filter(r=>(!f.examId||r.exam_id===f.examId)&&(!f.subjectId||r.subject_id===f.subjectId)&&within(r.due_date)&&(!f.activity||f.activity==='review')).map(r=>{const e=state.reviewEvents.find(e=>e.review_id===r.id);return {id:r.id,data_prevista:r.due_date,concurso:exam(r.exam_id),disciplina:subject(r.subject_id),assunto:topic(r.topic_id),situacao:r.status==='pending'?'pendente':'concluida',metodo:r.method,data_conclusao:e?.date??'',facilidade:e?.rating??'',recordou:e?.recalled??'',minutos_revisao:e?.minutes??''}});
 if(type==='planning')return state.planItems.filter(i=>within(i.date)&&(!f.subjectId||i.subject_id===f.subjectId)&&(!f.activity||i.activity===f.activity)&&(!f.examId||state.plans.some(p=>p.id===i.plan_id&&p.exam_id===f.examId))).map(i=>({id:i.id,plano:state.plans.find(p=>p.id===i.plan_id)?.name,data:i.date,data_original:i.original_date,disciplina:subject(i.subject_id),assunto:topic(i.topic_id),atividade:activityLabels[i.activity],minutos:i.minutes,situacao:i.status}));
 if(type==='mocks')return state.mocks.filter(m=>within(m.date)&&(!f.examId||m.exam_id===f.examId)&&(!f.activity||f.activity==='mock')).flatMap(m=>state.mockResults.filter(r=>r.mock_id===m.id&&(!f.subjectId||r.subject_id===f.subjectId)).map(r=>({id:m.id,nome:m.name,data:m.date,concurso:exam(m.exam_id),disciplina:subject(r.subject_id),acertos:r.correct,erros:r.wrong,omissoes:r.blank,pontos_acerto:m.correct_points,pontos_erro:m.wrong_points,pontos_omissao:m.blank_points,nota:mockScore(r.correct,r.wrong,r.blank,m),segundos:m.seconds})));
 if(type==='coverage')return state.topics.filter(t=>(!f.subjectId||t.subject_id===f.subjectId)&&(!f.examId||state.examTopics.some(l=>l.exam_id===f.examId&&l.topic_id===t.id))).map(t=>({id:t.id,disciplina:subject(t.subject_id),assunto:t.name,assunto_pai:topic(t.parent_id),peso:t.weight,situacao:topicProgress(t,state),link_material:t.material_url,observacoes:t.notes}));
 throw new Error('Tipo de relatório inválido.');
}
