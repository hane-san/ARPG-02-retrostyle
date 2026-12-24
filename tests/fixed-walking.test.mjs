import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeFixedRooms,createFixedJourney,gatePoint,FIXED_DIRECTIONS} from '../fixed-screens.js';
import {silkPath} from '../silk-world.js';
import {steadyPath,cornerOffset,easeCorner} from '../fixed-walking.js';
import {travellerPose,drawTraveller} from '../fixed-traveller.js';

const price=t=>['=','t','+'].includes(t)?4:5;
const cost=(room,path)=>path.slice(1).reduce((n,p)=>n+price(room.tileAt(p.x,p.y)),0);
const turns=path=>path.slice(2).filter((p,i)=>p.x-path[i+1].x!==path[i+1].x-path[i].x||p.y-path[i+1].y!==path[i+1].y-path[i].y).length;
const floors=room=>{const out=[];for(let y=0;y<15;y++)for(let x=0;x<15;x++)if(room.walkable(x,y))out.push({x,y});return out;};
const rooms=makeFixedRooms();

test('a walk stays one of the shortest legal routes on every board and never bends more than before',()=>{
 let seed=7,checked=0,before=0,after=0;const random=n=>(seed=seed*16807%2147483647)%n;
 for(const room of rooms){const cells=floors(room);for(let i=0;i<24;i++){
  const a=cells[random(cells.length)],b=cells[random(cells.length)],old=silkPath(room,a,b),path=steadyPath(room,a,b);
  assert.equal(!path,!old);if(!old)continue;
  assert.deepEqual(path[0],a);assert.deepEqual(path.at(-1),b);
  for(let k=1;k<path.length;k++){assert.ok(room.walkable(path[k].x,path[k].y));assert.equal(Math.abs(path[k].x-path[k-1].x)+Math.abs(path[k].y-path[k-1].y),1);}
  assert.equal(cost(room,path),cost(room,old),room.id+' keeps the shortest distance and the road preference');
  assert.ok(turns(path)<=turns(old));checked++;before+=turns(old);after+=turns(path);
 }}
 assert.ok(checked>2000);assert.ok(after<before*.8,`clearly fewer turns: ${before} -> ${after}`);
});
test('a staircase over open ground becomes one corner, and a resident is stepped around',()=>{
 const open={w:9,h:9,walkable:(x,y)=>x>=0&&y>=0&&x<9&&y<9,tileAt:()=>'g'};
 assert.equal(turns(steadyPath(open,{x:1,y:1},{x:6,y:7})),1);
 // The direction already being walked is kept for as long as it helps.
 const on=steadyPath(open,{x:1,y:1},{x:6,y:6},{heading:[0,1]});assert.deepEqual(on[1],{x:1,y:2});assert.equal(turns(on),1);
 const people=[{x:4,y:1}],round=steadyPath(open,{x:1,y:1},{x:7,y:1},{people});
 assert.ok(!round.some(p=>p.x===4&&p.y===1));assert.equal(round.length,9);
 // A lane one tile wide stays open, and a person can still be walked to.
 const lane={...open,walkable:(x,y)=>y===1&&x>=0&&x<9};assert.equal(steadyPath(lane,{x:1,y:1},{x:7,y:1},{people}).length,7);
 assert.deepEqual(steadyPath(open,{x:1,y:1},{x:4,y:1},{people}).at(-1),{x:4,y:1});
});
test('the drawn corner is a small curve inside its own tile; steps, collision and speed are untouched',()=>{
 const s=createFixedJourney();s.enter();const cells=floors(s.room).filter(p=>!s.room.gateAt(p.x,p.y));let bends=0,furthest=0;
 for(const goal of cells.filter((_,i)=>i%7===0)){
  assert.ok(s.walkTo(goal));let last=null;
  for(let i=0;i<900&&s.hero.path.length;i++){
   const from={x:s.hero.px,y:s.hero.py};s.update(1/60);const h=s.hero,x=h.px+h.lean.x,y=h.py+h.lean.y;
   assert.ok(Math.abs(h.px-from.x)+Math.abs(h.py-from.y)<=5.7/60+1e-9,'the walking speed is unchanged');
   assert.ok(s.room.walkable(Math.round(x),Math.round(y)),'the drawn figure stays on open ground');
   const off=Math.hypot(h.lean.x,h.lean.y);furthest=Math.max(furthest,off);if(off>.02)bends++;
   if(last)assert.ok(Math.hypot(x-last.x,y-last.y)<.17,'no jump between frames');last={x,y};
  }
  assert.deepEqual([s.hero.px,s.hero.py],[goal.x,goal.y]);
  for(let i=0;i<20;i++)s.update(1/60);assert.deepEqual(s.hero.lean,{x:0,y:0},'a standing figure is exactly on its tile');
 }
 assert.ok(bends>20&&furthest<.2,furthest+' '+bends);
 assert.deepEqual(cornerOffset({px:3,py:3,path:[],turn:null}),{x:0,y:0});
 const h={px:3,py:3,path:[{x:4,y:3},{x:5,y:3}],turn:null};easeCorner(h,1);assert.deepEqual(h.lean,{x:0,y:0},'a straight walk is drawn straight');
});
test('the traveller faces the way they go, turns to whoever they meet, and keeps their stride through an exit',()=>{
 const s=createFixedJourney();s.enter();assert.equal(s.hero.face,'down');
 for(const [d,face] of [['N','up'],['S','down'],['E','right'],['W','left']]){
  const back=FIXED_DIRECTIONS[d].back;assert.ok(s.walkTo(gatePoint(d,s.room)));for(let i=0;i<4000&&!s.transition;i++)s.update(1/60);
  assert.equal(s.transition.hero.face,face);const stride=s.transition.hero.stride;for(let i=0;i<60&&s.transition;i++)s.update(1/60);
  assert.equal(s.hero.face,face,'still looking ahead on arrival');assert.ok(s.hero.stride>stride);
  assert.ok(s.walkTo(gatePoint(back,s.room)));for(let i=0;i<4000&&!s.transition;i++)s.update(1/60);for(let i=0;i<60&&s.transition;i++)s.update(1/60);
 }
 s.look(1,0);assert.equal(s.hero.face,'right');s.look(0,-1);assert.equal(s.hero.face,'up');
 const talked=[],t=createFixedJourney({onTalk:n=>talked.push(n)});t.enter();const n=t.room.npcs[0],p=[[0,1],[1,0],[-1,0],[0,-1]].map(([x,y])=>({x:n.x+x,y:n.y+y})).find(p=>t.room.walkable(p.x,p.y));
 t.walkTo(p,{kind:'talk',name:n.name,lines:n.lines,at:n});for(let i=0;i<2000&&!talked.length;i++)t.update(1/60);assert.deepEqual(talked,[n.name]);
 assert.equal(t.hero.face,p.y>n.y?'up':p.y<n.y?'down':p.x>n.x?'left':'right');
});
test('four poses follow the distance walked, and the figure keeps its fixed scarf mark from every side',()=>{
 const step=Math.PI/18;assert.deepEqual([0,.5,1,1.5,2].map(t=>travellerPose({moving:true,stride:t*step})),[0,1,2,3,0]);
 assert.equal(travellerPose({moving:false,stride:.5*step}),0);
 for(const face of ['up','down','left','right',undefined])for(const moving of [false,true])for(let k=0;k<4;k++){
  const seen=[],c={set fillStyle(v){this.f=v;},fillRect(...r){seen.push([this.f,...r]);}};drawTraveller(c,{px:3,py:4,face,moving,stride:k*.5*step});
  assert.deepEqual(seen.filter(r=>r[0]==='#b8d9dc'&&r[3]===15&&r[4]===3).map(r=>r[1]),[3*32+8]);
  for(const [,x,y,w,h] of seen)assert.ok(x>=96&&x+w<=129&&y>=128&&y+h<=160,'inside its own tile');
 }
});
test('the travelling view repaints while something moves and answers every touch on the ground',()=>{
 const view=readFileSync(new URL('../fixed-screen-view.js',import.meta.url),'utf8');
 assert.match(view,/live:\{clock:now\}/);assert.match(view,/mark\('no',bx,by\)/);assert.doesNotMatch(view,/toast\(/,'no text notice is laid over the land');
});
