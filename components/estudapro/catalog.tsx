'use client';
import {StudyArtwork} from './study-artwork';
export function Intro({title,description,action}:{title:string;description:string;action?:React.ReactNode}){return <div className="page-title"><div className="study-title-content">{(title==='Meus PDFs'||title==='Flashcards')&&<StudyArtwork kind={title==='Flashcards'?'cards':'books'}/>}<div><h1>{title}</h1><p>{description}</p></div></div>{action}</div>}
