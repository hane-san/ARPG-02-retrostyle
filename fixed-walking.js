// How the atlas traveller walks (2026-12-24). Orthogonal legal steps, the
// walking speed and every collision stay as they were; this file only decides
// which of the equally short routes is taken and how a corner is drawn.
export const FACING={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
export const facingOf=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy<0?'up':'down';
const STEPS=[[1,0],[-1,0],[0,1],[0,-1]],PERSON=15;
// The same step costs as the shared pathfinder (road .8, ground 1), as whole
// numbers so equal routes really compare equal.
const price=t=>['=','t','+'].includes(t)?4:5;
// The shared pathfinder stops at any shortest route, which often is a
// staircase. Among the shortest routes this takes one with the fewest turns,
// and it steps around a resident where the ground allows it.
// heading: the direction already being walked, so the first bend counts too.
export function steadyPath(world,from,to,{heading=null,people=[]}={}){
 if(!world.walkable(from.x,from.y)||!world.walkable(to.x,to.y))return null;
 if(from.x===to.x&&from.y===to.y)return [{x:from.x,y:from.y}];
 const W=world.w,size=W*world.h*4,best=new Float64Array(size).fill(Infinity),back=new Int32Array(size).fill(-1),heap=[];
 const push=(id,score)=>{let i=heap.length;heap.push([id,score]);while(i){const p=(i-1)>>1;if(heap[p][1]<=score)break;heap[i]=heap[p];i=p;}heap[i]=[id,score];};
 const pop=()=>{const top=heap[0],tail=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let k=2*i+1;if(k+1<heap.length&&heap[k+1][1]<heap[k][1])k++;if(heap[k][1]>=tail[1])break;heap[i]=heap[k];i=k;}heap[i]=tail;}return top;};
 const occupied=(x,y)=>(x!==to.x||y!==to.y)&&people.some(n=>n.x===x&&n.y===y);
 // Distance first, then turns; the longer side of an L is walked first.
 const long=Math.abs(to.x-from.x)>=Math.abs(to.y-from.y)?0:1;
 const visit=(x,y,d,score,parent)=>{const id=(y*W+x)*4+d;if(score>=best[id])return;best[id]=score;back[id]=parent;push(id,score);};
 const enter=(x,y,d,turn,score,parent)=>{const nx=x+STEPS[d][0],ny=y+STEPS[d][1];if(world.walkable(nx,ny))visit(nx,ny,d,score+(price(world.tileAt(nx,ny))+(occupied(nx,ny)?PERSON:0))*1024+turn,parent);};
 for(let d=0;d<4;d++){const same=heading&&STEPS[d][0]===heading[0]&&STEPS[d][1]===heading[1];enter(from.x,from.y,d,heading?same?0:2:(d>>1)===long?0:1,0,-1);}
 while(heap.length){
  const [id,score]=pop();if(score>best[id])continue;
  const d=id&3,cell=id>>2,x=cell%W,y=(cell-x)/W;
  if(x===to.x&&y===to.y){const out=[];for(let k=id;k!==-1;k=back[k]){const at=k>>2;out.push({x:at%W,y:Math.floor(at/W)});}out.push({x:from.x,y:from.y});return out.reverse();}
  for(let e=0;e<4;e++)if((e^1)!==d)enter(x,y,e,e===d?0:2,score,id);
 }
 return null;
}
// A corner is walked as a small curve inside its own tile: the drawn figure
// leaves the exact line by an eighth of a tile at most, never touching a
// neighbouring cell. The occupied step, the route and the speed do not change.
const ROUND=.5,FOLLOW=3.5;
const bend=(s,ax,ay,bx,by)=>{const u=(s+ROUND)/(2*ROUND),p=ROUND*(1-u)*(1-u),q=ROUND*u*u,lx=s<0?ax*s:bx*s,ly=s<0?ay*s:by*s;return {x:-ax*p+bx*q-lx,y:-ay*p+by*q-ly};};
export function cornerOffset(hero){
 const next=hero.path[0],after=hero.path[1],turn=hero.turn;
 if(next&&after){
  const ax=Math.sign(next.x-hero.px),ay=Math.sign(next.y-hero.py),bx=after.x-next.x,by=after.y-next.y,d=Math.hypot(next.x-hero.px,next.y-hero.py);
  if(d<ROUND&&(ax||ay)&&ax*bx+ay*by===0)return bend(-d,ax,ay,bx,by);
 }
 if(turn){const d=(hero.px-turn.x)*turn.bx+(hero.py-turn.y)*turn.by;if(d>=0&&d<ROUND)return bend(d,turn.ax,turn.ay,turn.bx,turn.by);}
 return {x:0,y:0};
}
// Follow the curve; a route changed at the last moment eases instead of jumping.
export function easeCorner(hero,dt){
 // A led walk already runs straight, so there is no corner to round.
 const goal=hero.led?{x:0,y:0}:cornerOffset(hero),lean=hero.lean||={x:0,y:0},dx=goal.x-lean.x,dy=goal.y-lean.y,d=Math.hypot(dx,dy),reach=FOLLOW*dt;
 if(d<=reach){lean.x=goal.x;lean.y=goal.y;}else if(d){lean.x+=dx/d*reach;lean.y+=dy/d*reach;}
}
