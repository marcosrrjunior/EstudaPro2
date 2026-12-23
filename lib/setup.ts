import type {State} from './types';

/** Readiness is based on saved, related records, never on sample counts. */
export function preparationSteps(state: State) {
  const exam = state.exams.find(e => e.is_primary) ?? state.exams[0];
  const linked = state.examSubjects.some(link => link.exam_id === exam?.id);
  const goals=state.preferences.study_mode==='targets';
  const planned = goals?state.studyTargets.some(t=>t.exam_id===exam?.id): state.plans.some(plan => plan.exam_id === exam?.id);
  const studied = goals?state.studyTargets.some(t=>t.exam_id===exam?.id&&t.progress>0): state.sessions.some(session => session.exam_id === exam?.id && session.status === 'completed');
  return {
    exam,
    canStudy: linked,
    steps: [
      {id: 'exam', label: 'Cadastre seu concurso', detail: 'Objetivo, cargo e data da prova.', done: !!exam},
      {id: 'subject', label: 'Adicione as disciplinas', detail: 'Vincule as matérias ao concurso.', done: linked},
      {id: 'preferences', label: goals?'Confirme sua forma de estudo':'Confirme sua disponibilidade', detail: goals?'Escolha metas de resultados.':'Horas e dias que cabem na sua rotina.', done: state.preferences.onboarding_done === 1},
      {id: 'plan', label: goals?'Defina sua primeira meta':'Gere seu plano de estudos', detail: goals?'Uma entrega, quantidade e prazo.':'Blocos salvos para orientar a semana.', done: planned},
      {id: 'session', label: 'Registre seu primeiro estudo', detail: goals?'Seu progresso alimenta o dashboard.':'Seu tempo real alimenta o dashboard.', done: studied},
    ],
  };
}
