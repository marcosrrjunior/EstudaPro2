import {annotationPayload,inkPathsOf,rotatePoint,rotateRect,type PdfRect,type AnnotationInput,type InkAnnotation,type PdfAnnotation,type Point} from './pdf-annotations';

export type InkMode='free'|'line';
export type EraserMode='stroke'|'area';
export type InkMetric={width:number;height:number;rotation:number};
type Interval=[number,number];
const EPS=1e-9;
const interpolate=(a:Point,b:Point,t:number):Point=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const rounded=(p:Point):Point=>({x:Math.max(0,Math.min(1,Number(p.x.toFixed(6)))),y:Math.max(0,Math.min(1,Number(p.y.toFixed(6))))});
export function inkGesture(points:Point[],mode:InkMode):Point[]{return (mode==='line'?[points[0],points[points.length-1]]:points).map(rounded);}
function union(intervals:Interval[]):Interval[]{
  const result:Interval[]=[];
  for(const interval of intervals.filter(([a,b])=>b-a>EPS).sort((a,b)=>a[0]-b[0])){
    const last=result[result.length-1];if(last&&interval[0]<=last[1]+EPS)last[1]=Math.max(last[1],interval[1]);else result.push([...interval]);
  }return result;
}
function circle(a:Point,b:Point,c:Point,r:number):Interval[]{
  const x=b.x-a.x,y=b.y-a.y,u=a.x-c.x,v=a.y-c.y,A=x*x+y*y;
  if(A<EPS)return u*u+v*v<=r*r?[[0,1]]:[];
  const B=2*(u*x+v*y),C=u*u+v*v-r*r,discriminant=B*B-4*A*C;
  if(discriminant<0)return [];
  const root=Math.sqrt(Math.max(0,discriminant));return [[Math.max(0,(-B-root)/(2*A)),Math.min(1,(-B+root)/(2*A))]];
}
// Exact capsule intersection: two end circles plus the rectangle between them.
// Sweeping the eraser between pointer events cannot skip a thin or fast stroke.
function capsule(a:Point,b:Point,c:Point,d:Point,r:number):Interval[]{
  const length=distance(c,d),result=[...circle(a,b,c,r),...circle(a,b,d,r)];
  if(length<EPS)return union(result);
  const ux=(d.x-c.x)/length,uy=(d.y-c.y)/length;
  const local=(p:Point)=>({x:(p.x-c.x)*ux+(p.y-c.y)*uy,y:-(p.x-c.x)*uy+(p.y-c.y)*ux});
  const p=local(a),q=local(b);let low=0,high=1;
  for(const [start,delta,min,max] of [[p.x,q.x-p.x,0,length],[p.y,q.y-p.y,-r,r]]){
    if(Math.abs(delta)<EPS){if(start<min||start>max)return union(result);continue;}
    const first=(min-start)/delta,last=(max-start)/delta;low=Math.max(low,Math.min(first,last));high=Math.min(high,Math.max(first,last));
    if(high<low)return union(result);
  }
  result.push([low,high]);return union(result);
}
function screen(p:Point,metric:InkMetric):Point {const rotated=rotatePoint(p,metric.rotation);return {x:rotated.x*metric.width,y:rotated.y*metric.height};}
export function eraseInk(ink:InkAnnotation,from:Point,to:Point,radius:number,mode:EraserMode,metric:InkMetric):InkAnnotation|null {
  const c=screen(from,metric),d=screen(to,metric),r=radius+ink.width/2,output:Point[][]=[];let touched=false;
  for(const path of inkPathsOf(ink)){
    let current:Point[]=[];
    const flush=()=>{if(current.length>=2)output.push(current);current=[];};
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],sa=screen(a,metric),sb=screen(b,metric);
      // Cheap rejection before solving intersections.
      const near=Math.max(sa.x,sb.x)>=Math.min(c.x,d.x)-r&&Math.min(sa.x,sb.x)<=Math.max(c.x,d.x)+r&&Math.max(sa.y,sb.y)>=Math.min(c.y,d.y)-r&&Math.min(sa.y,sb.y)<=Math.max(c.y,d.y)+r;
      const removed=near?capsule(sa,sb,c,d,r):[];
      if(removed.length){touched=true;if(mode==='stroke')return null;}
      let start=0;
      const keep=(low:number,high:number)=>{
        if(high-low<EPS)return;
        const first=rounded(interpolate(a,b,low)),last=rounded(interpolate(a,b,high));
        if(distance(first,last)<1e-7)return;
        if(current.length&&distance(current[current.length-1],first)>1e-6)flush();
        if(!current.length)current.push(first);current.push(last);
      };
      for(const [low,high] of removed){keep(start,low);flush();start=high;}
      keep(start,1);
    }
    flush();
  }
  if(!touched)return ink;
  if(!output.length)return null;
  // points remains a valid legacy path; paths carries the disconnected pieces.
  return {...ink,points:output[0],paths:output};
}
// A quote and all of its rectangles form one annotation, even in area mode.
// Test the swept disc against each line separately, including its rounded corners.
function hitsHighlight(rect:PdfRect,a:Point,b:Point,r:number,metric:InkMetric){
  const box=rotateRect(rect,metric.rotation);
  const x=box.x*metric.width,y=box.y*metric.height;
  const right=x+box.width*metric.width,bottom=y+box.height*metric.height;
  if(Math.max(a.x,b.x)<x-r||Math.min(a.x,b.x)>right+r||
     Math.max(a.y,b.y)<y-r||Math.min(a.y,b.y)>bottom+r)return false;
  if(a.x>=x&&a.x<=right&&a.y>=y&&a.y<=bottom)return true;
  const corners=[{x,y},{x:right,y},{x:right,y:bottom},{x,y:bottom}];
  return corners.some((corner,i)=>capsule(corner,corners[(i+1)%4],a,b,r).length>0);
}
export function eraseInkSet(items:PdfAnnotation[],from:Point,to:Point,radius:number,mode:EraserMode,metric:InkMetric):{inputs:AnnotationInput[];removed:string[]}{
  const inputs:AnnotationInput[]=[],removed:string[]=[];
  const start=screen(from,metric),end=screen(to,metric);
  for(const item of items){
    if(item.kind==='highlight'){
      if(item.rects.some(rect=>hitsHighlight(rect,start,end,radius,metric)))removed.push(item.id);
      continue;
    }
    if(item.kind!=='ink')continue;
    const original=annotationPayload(item) as InkAnnotation,next=eraseInk(original,from,to,radius,mode,metric);
    if(next===original)continue;
    if(next)inputs.push(next);else removed.push(item.id);
  }
  return {inputs,removed};
}
