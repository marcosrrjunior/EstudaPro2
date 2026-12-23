import type {View} from './context';

export type FunctionTone='content'|'study'|'practice'|'planning'|'analysis';
// Module identity is independent of annotation ink and semantic warning/error states.
export const viewFunction:Partial<Record<View,FunctionTone>>={
  notebooks:'content',pdf:'content',subjects:'content',study:'study',flashcards:'practice',
  questions:'practice',reviews:'practice',planning:'planning',exams:'planning',
  analysis:'analysis',reports:'analysis'
};
export const dialogFunction:Record<string,FunctionTone>={
  exam:'planning',goal:'planning',studyTarget:'planning',targetProgress:'planning',
  subject:'content',topic:'content',link:'content',manual:'study',timer:'study',finish:'study',
  question:'practice',mock:'practice',review:'practice',completeReview:'practice',metrics:'analysis'
};
