export const workspaceGroups={dashboard:['dashboard','study','focus'],planning:['planning','exams','subjects'],notebooks:['notebooks','flashcards','reviews'],analysis:['analysis','reports','assistant','overview']} satisfies Record<string,string[]>;
export function workspaceOf(view:string):string{
 for(const [workspace,views] of Object.entries(workspaceGroups))if(views.includes(view))return workspace;
 return view;
}
