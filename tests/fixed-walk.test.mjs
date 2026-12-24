import test from 'node:test';import assert from 'node:assert/strict';
import {createFixedJourney,makeFixedRooms,gatePoint,FIXED_DIRECTIONS} from '../fixed-screens.js';
import {BODY,FIXED_WALK,cellsAlong,clearWalk,faceAlong,holdTarget,keySteps,sideAsked,walkingGround} from '../fixed-walk.js';

const rooms=makeFixedRooms(),cells=r=>{const out=[];for(let y=0;y<15;y++)for(let x=0;x<15;x++)if(r.walkable(x,y)&&!r.gateAt(x,y))out.push({x,y});return out;};
const random=seed=>()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
// Put a fresh journey on a board without any public shortcut: the state object
// is the test's own, and every board is still entered by its real exits.
function* visitAll(){
 const s=createFixedJourney();s.enter();const seen=new Set([s.room.id]);yield s;
 function* go(){const from=s.room;for(const [d,id] of Object.entries(from.connections)){if(seen.has(id))continue;assert.ok(s.walkTo(gatePoint(d,s.room)));out(s,id);seen.add(id);yield s;yield* go();const back=FIXED_DIRECTIONS[d].back;assert.ok(s.walkTo(gatePoint(back,s.room)));out(s,from.id);}}
 yield* go();assert.equal(seen.size,100);
}
function out(s,id){for(let i=0;i<2000&&s.room.id!==id;i++)s.update(.016,{reduced:true});assert.equal(s.room.id,id);}
const roomFor=(r,h)=>{let min=9;for(let y=Math.floor(h.py-1);y<=h.py+2;y++)for(let x=Math.floor(h.px-1);x<=h.px+2;x++)if(!r.walkable(x,y))min=Math.min(min,Math.hypot(Math.max(0,Math.abs(h.px-x)-.5),Math.max(0,Math.abs(h.py-y)-.5)));return min;};

test('on all 100 boards a body keeps its feet on open ground and never exceeds the field pace, however often it is redirected',()=>{
 const next=random(7);let turns=0,diagonal=0;
 for(const s of visitAll()){
  const r=s.room,open=cells(r);
  for(let n=0;n<14;n++){
   const goal=open[Math.floor(next()*open.length)];// Mostly led by hand, with an ordinary tap in between.
   const led=n%4!==3;if(!s.walkTo(goal,null,{led}))continue;
   const route=[{x:Math.round(s.hero.px),y:Math.round(s.hero.py)},...s.hero.path];
   for(let i=1;i<route.length;i++){assert.ok(r.walkable(route[i].x,route[i].y));if(i>1)assert.equal(Math.abs(route[i].x-route[i-1].x)+Math.abs(route[i].y-route[i-1].y),1,'the route stays a list of neighbouring cells');}
   const until=n%3?1e4:3+Math.floor(next()*30);let steps=0;
   while(s.hero.path.length&&steps++<until){
    const {px,py}=s.hero;s.update(.016);assert.equal(s.room,r);const moved=Math.hypot(s.hero.px-px,s.hero.py-py);
    assert.ok(moved<=FIXED_WALK*.016+1.01e-4,'the field pace, plus the last hair onto a cell');if(led&&Math.abs(s.hero.px-px)>.02&&Math.abs(s.hero.py-py)>.02)diagonal++;
    if(led)assert.ok(Math.hypot(s.hero.x-s.hero.px,s.hero.y-s.hero.py)<1.3&&s.room.walkable(s.hero.x,s.hero.y),'the counted cell stays beside the body');
    assert.ok(roomFor(r,s.hero)>=(led?BODY-.13:.1),`${r.id}: feet at ${s.hero.px.toFixed(2)},${s.hero.py.toFixed(2)}`);assert.ok(steps<900,'never wavers');
   }
   if(until===1e4)assert.deepEqual([s.hero.px,s.hero.py],[goal.x,goal.y]);else{turns++;if(n%2){s.stop();let k=0;const {px,py}=s.hero;while(s.hero.path.length&&k++<200)s.update(.016);assert.ok(Math.hypot(s.hero.px-px,s.hero.py-py)<1.6,'letting go stops at once');assert.ok(Number.isInteger(s.hero.px)&&Number.isInteger(s.hero.py));}}
  }
  while(s.hero.path.length)s.update(.016);
 }
 assert.ok(turns>100&&diagonal>2000);
});

test('open ground is crossed in a straight line, and people are walked around',()=>{
 const r=rooms.find(r=>cells(r).some(a=>cells(r).some(b=>b.x-a.x>=4&&b.y-a.y>=3&&clearWalk(walkingGround(r,null),a.x,a.y,b.x,b.y)))),free=walkingGround(r,null);
 const a=cells(r).find(a=>cells(r).some(b=>b.x-a.x>=4&&b.y-a.y>=3&&clearWalk(free,a.x,a.y,b.x,b.y))),b=cells(r).find(b=>b.x-a.x>=4&&b.y-a.y>=3&&clearWalk(free,a.x,a.y,b.x,b.y));
 const line=cellsAlong(free,a,b);assert.equal(line.length,b.x-a.x+b.y-a.y);assert.deepEqual(line.at(-1),b);
 for(const p of line)assert.ok(Math.abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y)<=.75);
 let checked=0;
 for(const s of visitAll())for(const n of s.room.npcs){
  const left={x:n.x-1,y:n.y},right={x:n.x+1,y:n.y};if(!s.room.walkable(left.x,left.y)||!s.room.walkable(right.x,right.y)||s.room.gateAt(left.x,left.y)||s.room.gateAt(right.x,right.y))continue;
  assert.ok(s.walkTo(left));while(s.hero.path.length)s.update(.016);assert.ok(s.walkTo(right,null,{led:true}));
  if(s.hero.path.length>2){assert.ok(!s.hero.path.some(p=>p.x===n.x&&p.y===n.y));checked++;}while(s.hero.path.length)s.update(.016);
 }
 assert.ok(checked>=20,'people are walked around: '+checked);
});

test('a held finger leads to the nearest ground on this side, and out only when it points past an exit',()=>{
 for(const r of rooms){
  const open=cells(r),free=walkingGround(r,null);
  for(const from of [open[0],open[open.length>>1],open.at(-1)])for(const point of [{x:7,y:-6},{x:-3,y:7},{x:17,y:7},{x:7,y:16},{x:7.3,y:7.4},{x:2.2,y:11.6}]){
   const to=holdTarget(r,from,point);assert.ok(to&&r.walkable(to.x,to.y));const gate=r.gateAt(to.x,to.y);
   if(gate)assert.equal(gate.direction,sideAsked(point),r.id+' leaves only where asked');else assert.ok(free(to.x,to.y));
  }
 }
 // Pointing straight at open ground gives exactly that cell.
 const wheel=rooms.find(r=>r.id==='watershed-wheel');for(const p of cells(wheel)){const free=walkingGround(wheel,null);if(!free(p.x,p.y)||!clearWalk(free,7,11,p.x,p.y))continue;assert.deepEqual(holdTarget(wheel,{x:7,y:11},p),p);}
 // Across a river the walk stops on this bank rather than running round it.
 let banks=0;
 for(const r of rooms)for(const p of cells(r)){const far={x:p.x+3,y:p.y};if(r.tileAt(p.x+1,p.y)!=='w'||r.tileAt(p.x+2,p.y)!=='w'||!r.walkable(far.x,far.y)||r.gateAt(far.x,far.y))continue;const path=r.findPath(r,p,far);if(path&&path.length<16)continue;const to=holdTarget(r,p,far);assert.notDeepEqual(to,far);banks++;}
 assert.ok(banks>0,'river banks found: '+banks);
});

test('a finger held toward an exit walks on over several boards without ever turning back',()=>{
 for(const [d,point] of Object.entries({N:{x:7,y:-6},S:{x:7,y:16},W:{x:-3,y:7},E:{x:17,y:7}})){
  const s=createFixedJourney();s.enter();const trail=[s.room.id];
  for(let i=0;i<1600;i++){s.walkToward(point);s.update(.016);if(trail.at(-1)!==s.room.id)trail.push(s.room.id);if(!s.hero.path.length&&!s.transition&&i%60===59)break;}
  assert.ok(trail.length>1,d);assert.equal(new Set(trail).size,trail.length,d+' never returns: '+trail);
 }
 const s=createFixedJourney();assert.equal(s.walkToward({x:7,y:0}),false);
});

test('two keys walk a diagonal where both corners are open and slide along a wall otherwise',()=>{
 let diagonals=0,slides=0;
 for(const r of rooms){const free=walkingGround(r,null);for(const p of cells(r))if(free(p.x,p.y))for(const x of [-1,1])for(const y of [-1,1])for(const first of ['x','y']){
  const steps=keySteps(r,p,{x,y,first}),end=steps.at(-1),h=free(p.x+x,p.y),v=free(p.x,p.y+y),corner=free(p.x+x,p.y+y);
  for(const q of steps)assert.ok(r.walkable(q.x,q.y));
  if(h&&v&&corner){assert.deepEqual(end,{x:p.x+x,y:p.y+y});assert.equal(steps.length,2);assert.ok(clearWalk(free,p.x,p.y,end.x,end.y));diagonals++;}
  else{assert.ok(steps.length<=1);if(h||v){assert.equal(steps.length,1);slides++;}}
 }}
 assert.ok(diagonals>1000&&slides>200);
});

test('a slanting walk keeps one side to the viewer instead of flickering at the exact diagonal',()=>{
 assert.equal(faceAlong('up',1,0),'right');assert.equal(faceAlong('right',-1,0),'left');assert.equal(faceAlong('left',0,1),'down');
 assert.equal(faceAlong('down',1,1.01),'down');assert.equal(faceAlong('right',1,1.01),'right');assert.equal(faceAlong('right',.5,1),'down');
 // Led along a diagonal, the figure turns once and then keeps that side.
 const s=createFixedJourney();s.enter();const free=walkingGround(s.room,null),goal=cells(s.room).filter(p=>free(p.x,p.y)&&Math.abs(p.x-7)>=2&&Math.abs(p.y-11)>=2&&clearWalk(free,7,11,p.x,p.y))[0];assert.ok(goal);
 assert.ok(s.walkTo(goal,null,{led:true}));const faces=[];while(s.hero.path.length){s.update(.016);if(faces.at(-1)!==s.hero.face)faces.push(s.hero.face);assert.deepEqual(s.hero.lean,{x:0,y:0});}assert.equal(faces.length,1,faces.join());
});
