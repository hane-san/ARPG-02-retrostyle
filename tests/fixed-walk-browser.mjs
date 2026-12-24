import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {makeFixedRooms,fixedLayout,gatePoint,FIXED_DIRECTIONS} from '../fixed-screens.js';

// Holding a finger, two keys at once and crossing edges without letting go,
// all through ordinary input on the running game (2026-12-24).
export async function checkFixedWalk(browser,origin){
 const rooms=makeFixedRooms(),reports=[];mkdirSync('test-results/fixed-walk',{recursive:true});
 for(const [width,height] of [[390,844],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const P=CanvasRenderingContext2D.prototype,fill=P.fillRect;
   P.fillRect=function(x,y,w,h){if(this.canvas.id==='fixedTerrainCanvas'&&this.fillStyle==='#b8d9dc'&&w===15&&h===3)window.walkActor={x:(x-8)/32,y:(y-13)/32};return fill.call(this,x,y,w,h);};});
  await p.clock.install();await p.goto(origin);const canvas=p.locator('#fixedCanvas');await canvas.waitFor();await p.clock.pauseAt(await p.evaluate(()=>Date.now()+100));await p.clock.runFor(1500);
  const box=await canvas.boundingBox(),l=fixedLayout(box.width,box.height),screen=q=>({x:box.x+l.x+(q.x+.5)*32*l.scale,y:box.y+l.y+(q.y+.5)*32*l.scale});
  const cdp=await ctx.newCDPSession(p),touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((q,id)=>({...q,id}))});
  const actor=()=>p.evaluate(()=>({...window.walkActor})),name=()=>p.locator('#zoneName').textContent(),busy=()=>canvas.getAttribute('aria-busy'),rest=async()=>{await p.clock.runFor(60);for(let i=0;i<200&&await busy()==='true';i++)await p.clock.runFor(100);assert.equal(await busy(),'false');await p.clock.runFor(100);return actor();};
  const start=await actor();assert.deepEqual(start,{x:7,y:11});

  // A held finger walks toward itself and stops when lifted.
  await touch('touchStart',screen({x:11,y:10}));await p.clock.runFor(700);const walking=await actor();assert.ok(walking.x>start.x+.8,'a held finger starts the walk: '+JSON.stringify(walking));
  const lifted=await actor();await touch('touchEnd');const halted=await rest();assert.ok(Math.hypot(halted.x-lifted.x,halted.y-lifted.y)<1.6,'lifting it stops at the next cell');assert.ok(Number.isInteger(halted.x)&&Number.isInteger(halted.y));

  // The finger can lead the other way without being lifted.
  await touch('touchStart',screen({x:11,y:10}));await p.clock.runFor(400);await touch('touchMove',screen({x:4,y:10}));await p.clock.runFor(1500);const turned=await actor();assert.ok(turned.x<5.2,'the walk follows the finger: '+JSON.stringify(turned));
  // A second finger ends the leading; nothing walks on by itself.
  await touch('touchStart',screen({x:4,y:10}),screen({x:9,y:10}));const joined=await rest();await touch('touchEnd');await p.clock.runFor(800);assert.deepEqual(await actor(),joined);
  // So does a gesture taken over by the system.
  await touch('touchStart',screen({x:10,y:11}));await p.clock.runFor(500);await touch('touchCancel');const cancelled=await rest();await p.clock.runFor(900);assert.deepEqual(await actor(),cancelled);

  // A short press is still a tap to the exact place.
  {const q=screen({x:8,y:10});await canvas.tap({position:{x:q.x-box.x,y:q.y-box.y}});assert.deepEqual(await rest(),{x:8,y:10});}

  // Held toward the lower edge, the walk goes on over more than one board, never back.
  const from=await name(),trail=[from];await touch('touchStart',screen({x:7,y:14.1}));
  for(let i=0;i<90&&trail.length<3;i++){await p.clock.runFor(100);const n=await name();if(n!==trail.at(-1))trail.push(n);}
  assert.equal(trail.length,3,'two crossings with one held finger: '+trail);assert.equal(new Set(trail).size,3);
  await p.clock.runFor(700);await p.screenshot({path:`test-results/fixed-walk/${width}x${height}-held-south.png`});await touch('touchEnd');await rest();const rested=await name();await p.clock.runFor(1500);assert.equal(await name(),rested);

  // A key held since before the edge walks on in the same direction.
  const chain=[await name()];await p.keyboard.down('ArrowUp');for(let i=0;i<140&&chain.length<2;i++){await p.clock.runFor(100);const n=await name();if(n!==chain.at(-1))chain.push(n);}
  if(chain.length===2){await p.clock.runFor(900);const on=await actor();assert.ok(on.y<12.5,'the same key keeps walking after the slide: '+JSON.stringify(on));}
  await p.keyboard.up('ArrowUp');await rest();

  // Two keys make one diagonal line on open ground.
  const room=rooms.find(r=>r.name===chain.at(-1)),here=await actor();let slanted=null;
  for(const [keys,dx,dy] of [[['ArrowRight','ArrowUp'],1,-1],[['ArrowLeft','ArrowUp'],-1,-1],[['ArrowRight','ArrowDown'],1,1],[['ArrowLeft','ArrowDown'],-1,1]]){
   const open=(x,y)=>room.walkable(x,y)&&!room.gateAt(x,y)&&!room.npcs.some(n=>n.x===x&&n.y===y);if(![[dx,0],[0,dy],[dx,dy]].every(([x,y])=>open(here.x+x,here.y+y)))continue;
   for(const k of keys)await p.keyboard.down(k);await p.clock.runFor(170);const mid=await actor();for(const k of keys)await p.keyboard.up(k);await rest();slanted={dx:Math.abs(mid.x-here.x),dy:Math.abs(mid.y-here.y)};break;
  }
  assert.ok(slanted,'an open corner beside '+room.id);assert.ok(slanted.dx>.2&&slanted.dy>.2&&Math.abs(slanted.dx-slanted.dy)<.35,'diagonal: '+JSON.stringify(slanted));

  // A finger put down early in a slide taps nothing, but one that stays down
  // leads on once the next board has arrived.
  const open=rooms.find(r=>r.name===chain.at(-1)),[side]=Object.keys(open.connections),gate=gatePoint(side,open),v=FIXED_DIRECTIONS[side],slide=async()=>{await canvas.tap({position:{x:screen(gate).x-box.x,y:screen(gate).y-box.y}});for(let i=0;i<400;i++){await p.clock.runFor(20);const h=await actor();if((v.dx?Math.abs(h.x-7)>7.05:Math.abs(h.y-7)>7.05)||await name()!==open.name)break;}};
  await slide();const target=rooms.find(r=>r.id===open.connections[side]),land={x:v.dx?v.dx>0?1:13:gate.x,y:v.dy?v.dy>0?1:13:gate.y},ahead={x:land.x+v.dx*5,y:land.y+v.dy*5};
  await touch('touchStart',screen(ahead));for(let i=0;i<60&&await name()!==target.name;i++)await p.clock.runFor(20);assert.equal(await name(),target.name);await p.clock.runFor(700);const led=await actor();
  assert.ok(Math.hypot(led.x-land.x,led.y-land.y)>.8,'a finger kept down leads on after the arrival: '+JSON.stringify({land,led}));await touch('touchEnd');await rest();
  // Lifted within a moment of a crossing, the finger leaves nothing walking on.
  const now=await name(),at=rooms.find(r=>r.name===now),[way,to]=Object.entries(at.connections)[0],door=gatePoint(way,at),w=FIXED_DIRECTIONS[way],near={x:door.x-w.dx*2,y:door.y-w.dy*2};
  if(at.walkable(near.x,near.y)&&!at.npcs.some(n=>n.x===near.x&&n.y===near.y)){
   // Led there first: a tap beside an exit would already mean the exit.
   await touch('touchStart',screen(near));for(let i=0;i<60;i++){await p.clock.runFor(100);const h=await actor();if(Math.hypot(h.x-near.x,h.y-near.y)<.75)break;}await touch('touchEnd');await rest();assert.equal(await name(),at.name);
   await touch('touchStart',screen({x:door.x+w.dx*.2,y:door.y+w.dy*.2}));for(let i=0;i<80&&await name()===at.name;i++)await p.clock.runFor(20);await touch('touchEnd');
   const landed=await rest();await p.clock.runFor(1200);assert.deepEqual(await actor(),landed);assert.equal(await name(),rooms.find(r=>r.id===to).name);
  }
  assert.deepEqual(errors,[]);reports.push({width,height,trail,chain,slanted,side,led});await ctx.close();console.log(`Atlas walking ${width}x${height}: held finger, following, two fingers, cancel, crossings, held key, diagonal and a finger kept down through a slide passed.`);
 }
 writeFileSync('test-results/fixed-walk/report.json',JSON.stringify(reports,null,2));
}
