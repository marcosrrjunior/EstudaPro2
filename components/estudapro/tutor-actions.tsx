import {useState} from 'react';
import {FlashcardEditor} from './flashcards';
import {NotebookNotes} from './notebook-notes';
import {Button,Modal} from './primitives';
import {BookOpen,Layers,NotebookPen} from './study-icons';
type Book={name:string;id:string};
export function TutorActions({title,pdf,page,front,back,quote,locate}:{title:string;pdf:string;page:number;front:string;back:string;quote:string;locate:(quote:string)=>void}){
 const [card,edit]=useState(false),[books,list]=useState<Book[]>(),[book,choose]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('');
 async function load(){
  wait(true);fail('');
  try{
   const r=await fetch('/api/notebooks',{cache:'no-store'});
   if(!r.ok)throw Error();
   list((await r.json() as {books:Book[]}).books);
  }catch{fail('Não foi possível abrir os cadernos. Tente novamente.')}finally{wait(false)}
 }
 return <><div className="tc-actions">
 <button onClick={()=>locate(quote)}><BookOpen/>Fonte · p. {page}</button>
 <button onClick={()=>edit(true)}><Layers/>Flashcard</button>
 <button disabled={busy} onClick={()=>void load()}><NotebookPen/>Caderno</button>
 </div>
 {error&&<small role="alert">{error}</small>}
 {card&&<FlashcardEditor tutor={{pdf,page,title,front,back,excerpt:quote.slice(0,6000)}} onClose={()=>edit(false)}/>}
 {books&&<Modal title="Salvar em um caderno" onClose={()=>list(undefined)}>
 {books.length?books.map(b=><Button key={b.id} variant="outline" onClick={()=>{choose(b.id);list(undefined)}}>{b.name}</Button>):<p>Crie um caderno na aba Cadernos para salvar a explicação.</p>}
 </Modal>}
 {book&&<NotebookNotes book={book} insert={['## Tutor · '+title+' · p. '+page,front,back,back!==quote?'“'+quote+'”':''].filter(Boolean).join('\n')} onClose={()=>choose('')}/>}
 </>
}
