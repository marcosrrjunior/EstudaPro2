// FSRS-6, default weights and short-term stability.
// https://open-spaced-repetition.github.io/ts-fsrs/guide/model/fsrs-6
export const ratings=['again','hard','good','easy'] as const;
export type Grade=typeof ratings[number];
export type Memory={s:number;d:number;at:number;grade:Grade;count:number;lapses:number};
export type Retention=85|90|95;
const w=[.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,.1542];
const day=86400000, factor=.9**(-1/w[20])-1;
const initialD=(g:number)=>w[4]-Math.exp(w[5]*(g-1))+1;
const elapsed=(m:Memory,now:number)=>Math.max(0,(now-m.at)/day);
export const recall=(m:Memory,now:number)=>(1+factor*elapsed(m,now)/m.s)**(-w[20]);
export function step(m:Memory|undefined,grade:Grade,at:number):Memory{
 const g=ratings.indexOf(grade)+1;
 let s=w[g-1],d=initialD(g);
 if(m){
  const S=m.s,D=m.d;
  d=w[7]*initialD(4)+(1-w[7])*(D-w[6]*(g-3)*(10-D)/9);
  if(elapsed(m,at)<1){
   const change=S**(-w[19])*Math.exp(w[17]*(g-3+w[18]));
   s=S*(g===1?change:Math.max(change,1));
  }else{
   const loss=1-recall(m,at);
   s=g===1?Math.min(w[11]*D**(-w[12])*((S+1)**w[13]-1)*Math.exp(w[14]*loss),S*Math.exp(-w[17]*w[18])):
    S*(1+Math.exp(w[8])*(11-D)*S**(-w[9])*Math.expm1(w[10]*loss)*(g===2?w[15]:1)*(g===4?w[16]:1));
  }
 }
 return {s:Math.max(.001,Math.min(36500,s)),d:Math.max(1,Math.min(10,d)),grade,at,count:(m?.count??0)+1,lapses:(m?.lapses??0)+Number(grade==='again')};
}
export function interval(m:Memory,target:Retention=90){
 // Short learning and relearning steps precede long-term scheduling.
 if(m.grade==='again')return 60000;
 if(m.grade==='hard'&&m.s<1.5)return 600000;
 return day*Math.max(1,Math.min(36500,Math.round(m.s/factor*((target/100)**(-1/w[20])-1))));
}
export const dueAt=(m:Memory,target:Retention=90)=>m.at+interval(m,target);
export function preview(m:Memory|undefined,g:Grade,target:Retention|undefined,now:number){
 const ms=interval(step(m,g,now),target);
 return ms<day?ms/60000+' min':ms===day?'1 dia':ms/day+' dias';
}
