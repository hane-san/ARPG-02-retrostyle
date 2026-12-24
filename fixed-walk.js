// How a traveller is led directly (2026-12-24): by a finger kept on the land,
// or by two direction keys at once. A tap still walks the orderly route of
// fixed-walking.js. Here too the route stays a list of legal, neighbouring
// cells; only the body's motion over it is straight, so no water, wall or gate
// rule changes.
import {walkSpeed} from './walk-speed.js';

// Half the width of the traveller's feet, in cells. Every line walked keeps
// this much room from water, walls, plants and the edge of the board.
export const BODY=.32;
export const FIXED_WALK=walkSpeed('field');
const edge=(x,y)=>x<=0||y<=0||x>=14||y>=14;
const gateOf=(room,p)=>p&&edge(p.x,p.y)?room.gateAt(p.x,p.y):null;
// Which cells a body may touch. An exit's cells count only when the walk leads
// out there, and a person's own cell only when the route has to pass it.
export function walkingGround(room,end,route=[]){
 const people=(room.npcs||[]).filter(n=>!route.some(p=>p.x===n.x&&p.y===n.y)),out=gateOf(room,end)?.direction;
 return (x,y)=>{if(!room.walkable(x,y)||people.some(n=>n.x===x&&n.y===y))return false;const gate=gateOf(room,{x,y});return !gate||gate.direction===out;};
}
// A straight walk between two points with the feet clear all the way.
export function clearWalk(free,x0,y0,x1,y1,body=BODY){
 const steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/.12));
 for(let i=0;i<=steps;i++){
  const x=x0+(x1-x0)*i/steps,y=y0+(y1-y0)*i/steps;
  for(let cy=Math.round(y-body);cy<=Math.round(y+body);cy++)for(let cx=Math.round(x-body);cx<=Math.round(x+body);cx++){
   if(Math.hypot(Math.max(0,Math.abs(x-cx)-.5),Math.max(0,Math.abs(y-cy)-.5))<body-1e-6&&!free(cx,cy))return false;
  }
 }
 return true;
}
// The neighbouring cells a straight line passes through, end included.
export function cellsAlong(free,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,nx=Math.abs(dx),ny=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy),out=[];let x=a.x,y=a.y,ix=0,iy=0;
 while(ix<nx||iy<ny){
  const tx=(ix+.5)*ny,ty=(iy+.5)*nx,across=ix<nx&&(iy>=ny||tx<ty||tx===ty&&free(x+sx,y));
  if(across){x+=sx;ix++;}else{y+=sy;iy++;}
  out.push({x,y});
 }
 return out;
}
// Pull a legal cell route straight wherever the ground is open. The result is
// again a route of neighbouring legal cells, and only its end may be an exit.
export function straightRoute(room,free,start,route){
 const cells=[start,...route],out=[],inside=line=>line.slice(0,-1).every(p=>!gateOf(room,p));
 for(let i=0;i<cells.length-1;){
  let j=i+1;for(let k=cells.length-1;k>j;k--)if(clearWalk(free,cells[i].x,cells[i].y,cells[k].x,cells[k].y)&&inside(cellsAlong(free,cells[i],cells[k]))){j=k;break;}
  out.push(...(j===i+1?[cells[j]]:cellsAlong(free,cells[i],cells[j])));i=j;
 }
 return out;
}
// The side of the board a point lies past, if any. The outermost cells belong
// to exits alone, so a finger there or beyond asks to leave that way.
export function sideAsked({x,y}){
 const sides=[['N',.5-y],['S',y-13.5],['W',.5-x],['E',x-13.5]].sort((a,b)=>b[1]-a[1]);return sides[0][1]>0?sides[0][0]:null;
}
// Where a held finger leads: out through the exit on the side it points past,
// or else to the reachable cell closest to it. A cell that needs a long way
// round (the far bank of a river) is not what a finger pointing across the
// water asks for, so the walk stops at this bank instead.
export function holdTarget(room,from,point){
 const free=walkingGround(room,null),side=sideAsked(point),leaves=(x,y)=>gateOf(room,{x,y})?.direction===side;
 const seen=new Map([[from.y*15+from.x,0]]),queue=[from];let best=null,score=Infinity,exit=null,offset=6.5;
 for(let i=0;i<queue.length;i++){
  const p=queue[i],steps=seen.get(p.y*15+p.x),out=side&&leaves(p.x,p.y);
  if(out){const off=Math.abs(side==='N'||side==='S'?p.x-point.x:p.y-point.y);if(off<offset){offset=off;exit=p;}if(i)continue;}
  else if(steps<=(Math.abs(p.x-from.x)+Math.abs(p.y-from.y))*1.6+4){const s=Math.hypot(p.x-point.x,p.y-point.y)+steps*.015;if(s<score){score=s;best=p;}}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,k=y*15+x;if(x<0||y<0||x>14||y>14||seen.has(k)||!(free(x,y)||side&&room.walkable(x,y)&&leaves(x,y)))continue;seen.set(k,steps+1);queue.push({x,y});}
 }
 return exit||best;
}
// The cells for one key step from a cell. Two keys walk a diagonal where both
// corners are open, and slide along a wall where only one way is.
export function keySteps(room,from,{x,y,first}){
 const free=walkingGround(room,null),ok=(dx,dy)=>free(from.x+dx,from.y+dy),cell=(dx,dy)=>({x:from.x+dx,y:from.y+dy});
 if(x&&y&&ok(x,0)&&ok(0,y)&&ok(x,y))return [first==='x'?cell(x,0):cell(0,y),cell(x,y)];
 for(const [dx,dy] of first==='x'?[[x,0],[0,y]]:[[0,y],[x,0]])if((dx||dy)&&(ok(dx,dy)||room.walkable(from.x+dx,from.y+dy)&&!!gateOf(room,{x:from.x+dx,y:from.y+dy})))return [cell(dx,dy)];
 return [];
}
// The feet start and settle softly within a fifth of a second; the speed in
// between is the unchanged field pace.
export const SOFT_START=.6,SOFT_TIME=.08,SOFT_STOP=.3;
export function walkingPace(pace,dt,left,settles){
 const next=Math.min(1,Math.max(SOFT_START,pace)+(1-SOFT_START)*dt/SOFT_TIME);
 return {pace:next,speed:FIXED_WALK*(settles&&left<SOFT_STOP?Math.min(next,Math.max(SOFT_START,left/SOFT_STOP)):next)};
}
// Which way the figure turns on a slanting line: the longer side, but the side
// already faced is kept near the exact diagonal, so nobody flickers there.
export function faceAlong(face,dx,dy){
 const ahead={right:dx,left:-dx,down:dy,up:-dy},ax=Math.abs(dx),ay=Math.abs(dy);
 return ahead[face]>0&&ahead[face]>=Math.max(ax,ay)*.8?face:ax>ay?dx>0?'right':'left':dy>0?'down':'up';
}
// Advance a body along its route by a distance: straight for the farthest cell
// in clear sight. A chosen cell is kept until it is reached or a farther one
// comes into sight, so the body never wavers at a corner. The route is redrawn
// to the cells really passed on the way there, so halting never leads back to
// a corner that was cut. Returns an exit cell once it is reached.
export function advanceBody(room,hero,distance,onTravel=()=>{}){
 let left=distance;
 while(left>1e-9&&hero.path.length){
  let path=hero.path,k=Math.max(0,path.indexOf(hero.aim)),line=null;const free=walkingGround(room,path.at(-1),path),here={x:Math.round(hero.px),y:Math.round(hero.py)};
  for(let i=k+1;i<path.length;i++){
   if(!clearWalk(free,hero.px,hero.py,path[i].x,path[i].y))break;
   const cells=cellsAlong(free,here,path[i]);if(cells.some((p,n)=>!free(p.x,p.y)||n<cells.length-1&&gateOf(room,p)))break;k=i;line=cells;
  }
  const to=hero.aim=path[k];
  if(line){line[Math.max(0,line.length-1)]=to;path=hero.path=[...line,...path.slice(k+1)];k=line.length-1;hero.x=here.x;hero.y=here.y;}
  const dx=to.x-hero.px,dy=to.y-hero.py,d=Math.hypot(dx,dy),travel=Math.min(d,left);
  if(travel){onTravel(travel,path[0]);hero.face=faceAlong(hero.face,dx,dy);}
  if(d<=left+1e-4){hero.x=hero.px=to.x;hero.y=hero.py=to.y;path.splice(0,k+1);left-=d;if(room.gateAt(to.x,to.y))return to;continue;}
  hero.px+=dx/d*left;hero.py+=dy/d*left;left=0;
  // Cells the body has come alongside are behind it now.
  while(path.length>1&&path[0]!==to&&(path[0].x-hero.px)*dx+(path[0].y-hero.py)*dy<=1e-6){hero.x=path[0].x;hero.y=path[0].y;path.shift();}
 }
 return null;
}
