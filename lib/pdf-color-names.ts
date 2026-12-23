export function tones(hex:string):[number,number,number]{
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const v=Math.max(r,g,b),d=v-Math.min(r,g,b);
 const h=!d?0:v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d;
 return [(h*60+360)%360,v?100*d/v:0,100*v];
}
export function mixColor([h,s,v]:[number,number,number]):`#${string}`{
 const channel=(n:number)=>{
  const k=(n+h/60)%6;
  return Math.round(255*(v/100)*(1-s/100*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
 };
 return `#${channel(5)}${channel(3)}${channel(1)}`;
}
export function colorName(hex:string){
 const [h,s,v]=tones(hex);
 if(v<9)return 'Preto';
 if(s<10)return v>95?'Branco':v<42?'Cinza escuro':v>75?'Cinza claro':'Cinza';
 if(h>=15&&h<45&&v<68)return 'Marrom';
 if(h>=15&&h<50&&s<30&&v>78)return 'Bege';
 if((h<15||h>=340)&&s<52&&v>80)return 'Rosa claro';
 const base=h<15||h>=345?'Vermelho':h<45?'Laranja':h<68?'Amarelo':h<90?'Verde-limão':h<164?'Verde':h<190?'Turquesa':h<253?'Azul':h<290?'Roxo':h<320?'Magenta':'Rosa';
 if(base==='Roxo'&&s<48&&v>76)return 'Lilás';
 return base+(v<52?' escuro':s<45&&v>74?' claro':'');
}
