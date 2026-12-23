// Nine controls, a 44 px hit area, 2 px gaps, 14 px padding/border and 6 px edge insets.
export function paletteTracks(length:number){
 return length>=438?9:length>=254?5:3;
}
export function floatingPanel(width:number,height:number,x:number,y:number,bw:number,bh:number,mw:number,mh:number,vertical:boolean){
 const fit=(value:number,max:number)=>Math.max(6,Math.min(value,max-6));
 const maxWidth=Math.max(0,width-12),maxHeight=Math.max(0,height-12);
 mw=Math.min(mw,maxWidth);mh=Math.min(mh,maxHeight);
 const down=height-y-bh-14,up=y-14,right=width-x-bw-14,left=x-14;
 const along=[
  {width:mw,height:Math.min(mh,down),x:x+(bw-mw)/2,y:y+bh+8},
  {width:mw,height:Math.min(mh,up),x:x+(bw-mw)/2,y:y-8-Math.min(mh,up)}
 ];
 const across=[
  {width:Math.min(mw,right),height:mh,x:x+bw+8,y:y+(bh-mh)/2},
  {width:Math.min(mw,left),height:mh,x:x-8-Math.min(mw,left),y:y+(bh-mh)/2}
 ];
 const ordered=vertical?[...across,...along]:[...along,...across];
 // Prefer a full menu, then a scrollable one. Keep enough width for controls.
 const best=ordered.find(p=>p.width===mw&&p.height===mh)
  ??along.filter(p=>p.height>=Math.min(110,mh)).sort((a,b)=>b.height-a.height)[0]
  ??ordered.filter(p=>p.width>=Math.min(216,mw)&&p.height>=Math.min(88,mh))
    .sort((a,b)=>b.width*b.height-a.width*a.height)[0]
  ??ordered.filter(p=>p.width>0&&p.height>0).sort((a,b)=>b.width*b.height-a.width*a.height)[0]
  ??{x:6,y:6,width:mw,height:mh};
 return {left:fit(best.x,width-best.width),top:fit(best.y,height-best.height),maxHeight:best.height,maxWidth:best.width};
}

type Bounds={left:number;top:number;width:number;height:number};
export function selectionMenu(anchor:Bounds,view:Bounds,width:number,height:number){
 const pad=8,gap=10;
 const left=view.left+pad,top=view.top+pad;
 const right=view.left+view.width-pad,bottom=view.top+view.height-pad;
 const above=anchor.top-gap-top,below=bottom-anchor.top-anchor.height-gap;
 const upper=above>=height||(below<height&&above>=below);
 const desired=upper?anchor.top-gap-height:anchor.top+anchor.height+gap;
 return {
  left:Math.max(left,Math.min(right-width,anchor.left+(anchor.width-width)/2)),
  top:Math.max(top,Math.min(bottom-height,desired))
 };
}

// Use the same decision while dragging and on release, including narrow panes.
export function paletteEdge(left:number,top:number,freeX:number,freeY:number,dx:number,dy:number){
 const horizontal=Math.abs(dx)>Math.abs(dy);
 const side=Math.min(left,freeX-left)<=32&&(freeX>64||horizontal);
 const end=Math.min(top,freeY-top)<=32&&(freeY>64||!horizontal);
 if(side&&(!end||horizontal))return (freeX<=64?dx>0:left>freeX/2)?'right':'left';
 if(end)return (freeY<=64?dy>0:top>freeY/2)?'bottom':'top';
 return null;
}
