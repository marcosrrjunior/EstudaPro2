export function decodeSamsungPage(v:DataView){
 const u=(i:number)=>v.getUint32(i,true),double=(i:number)=>v.getFloat64(i,true);
 if(v.byteLength<200)return;
 const w=u(22),h=u(26);
 // Find the embedded PDF page reference independently of optional header fields.
 let marker=0;
 for(let k=106;k+8<=Math.min(v.byteLength,1024);k++){
  if(u(k)===w&&u(k+4)===h&&u(k-18)===1&&u(k-12)<100000){marker=k;break}
 }
 if(!marker||!w||!h)return;
 const page=u(marker-12)+1,marks:{uid:string;color:string;x:number;y:number;width:number;height:number}[]=[];
 const ids:{j:number;uid:string}[]=[];
 const seen=new Set<number>();
 function readMark(j:number,k:number,uid:string,brush:boolean){
  if(j<0||k<j+76||k+20>v.byteLength||seen.has(k))return;
  if(!brush&&(u(k)!==1||u(k+12)!==2||u(k+16)!==1))return;
  const opacity=v.getUint8(k+7);
  if(!opacity||(!brush&&opacity===255))return;
  const color='#'+(u(k+4)&0xffffff).toString(16).padStart(6,'0');
  const l=double(j+44),t=double(j+52),r=double(j+60),b=double(j+68);
  const thickness=v.getFloat32(k+8,true);
  if(!(r>l&&b>=t&&thickness>0&&thickness<h*.1&&b-t<thickness*2))return;
  const x=Math.max(0,(l-thickness/2)/w),y=Math.max(0,(t-thickness/2)/h);
  const width=Math.min(1,(r+thickness/2)/w)-x,height=Math.min(1,(b+thickness/2)/h)-y;
  if(width<=0||height<=0)return;
  seen.add(k);
  const key=uid||[l,t,r,b,thickness,color].join('/');
  marks.push({uid:key,color,x,y,width,height});
 }
 const idAt=(j:number)=>{
  const value=String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset+j,36));
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value)?value:'';
 };
 for(let j=28;j+76<=v.byteLength;j++){
  if(v.getUint8(j+8)!==45||v.getUint8(j+13)!==45||v.getUint8(j+18)!==45||v.getUint8(j+23)!==45)continue;
  const uid=idAt(j);
  if(uid){ids.push({j,uid});j+=35}
 }
 // Samsung highlighter families 04 and 24 share the same property offset
 // relative to the brush end. Optional stroke metadata shifts the brush start.
 // Locate the owning record by its declared length, not an assumed UUID offset.
 const owners=new Map<number,{j:number;uid:string}>();
 for(const entry of ids){
  const end=entry.j-24+u(entry.j-28);
  if(end<=v.byteLength&&end>entry.j+100)owners.set(end,entry);
 }
 for(let i=107;i+28<=v.byteLength;i++){
  if(v.getUint8(i)!==2||v.getUint8(i+7)!==0)continue;
  const type=u(i+3);
  if(type!==0x00048e04&&type!==0x00248e04)continue;
  const brushEnd=i+u(i-4),k=brushEnd-10;
  if(k<i+28||k+20>v.byteLength||u(k)!==1)continue;
  const owner=owners.get(brushEnd+(type===0x00248e04?46:42));
  if(owner&&owner.j+107<=i)readMark(owner.j,k,owner.uid,true);
  else if(type===0x00048e04)readMark(i-107,k,idAt(i-107),true);
 }
 // Older layouts may expose the brush properties only.
 for(const [index,{j,uid}] of ids.entries()){
  const end=Math.min(ids[index+1]?.j??v.byteLength,j+131072);
  for(let k=j+76;k+20<=end;k++){
   if(u(k)!==1||u(k+12)!==2||u(k+16)!==1)continue;
   readMark(j,k,uid,false);
   break;
  }
 }
 return {page,marks};
}
