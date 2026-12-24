import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {makeFixedRooms,fixedLayout,gatePoint,FIXED_START} from '../fixed-screens.js';
import {nextWalkingLeg} from '../fixed-trails.js';

// How the atlas answers a hand (2026-12-24): real touches and keys only. The
// traveller is read from what is painted; nothing sets their position.
export async function checkFixedWalking(browser,origin){
 const rooms=makeFixedRooms(),get=id=>rooms.find(r=>r.id===id),start=get(FIXED_START.room),reports=[];mkdirSync('test-results/fixed-walking',{recursive:true});
 for(const [width,height] of [[390,844],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const P=CanvasRenderingContext2D.prototype,fill=P.fillRect,clear=P.clearRect,stroke=P.stroke;
   P.clearRect=function(...a){if(this.canvas.id==='fixedTerrainCanvas'){window.walkPaints=(window.walkPaints||0)+1;window.walkMarks=window.walkMark;window.walkMark=0;}return clear.apply(this,a);};
   P.stroke=function(...a){if(this.canvas.id==='fixedTerrainCanvas'&&this.strokeStyle==='#a4604f')window.walkMark=(window.walkMark||0)+1;return stroke.apply(this,a);};
   P.fillRect=function(x,y,w,h){if(this.canvas.id==='fixedTerrainCanvas'&&this.fillStyle==='#b8d9dc'&&w===15&&h===3){const m=this.getTransform();window.walkHero={x:(x-8)/32,y:(y-13)/32,left:m.e,top:m.f};}return fill.call(this,x,y,w,h);};
  });
  await p.clock.install();await p.goto(origin+'/');const canvas=p.locator('#fixedCanvas');await canvas.waitFor({state:'visible'});await p.clock.pauseAt(await p.evaluate(()=>Date.now()+100));await p.clock.runFor(700);
  const box=await canvas.boundingBox(),l=fixedLayout(box.width,box.height),tile=32*l.scale,point=t=>({x:l.x+(t.x+.5)*tile,y:l.y+(t.y+.5)*tile});
  const name=()=>p.locator('#zoneName').textContent(),hero=()=>p.evaluate(()=>window.walkHero),busy=()=>canvas.getAttribute('aria-busy'),tap=t=>canvas.tap({position:point(t)}),dialogue=p.locator('#dialogue');
  const at=async()=>{const h=await hero();return {x:Math.round(h.x),y:Math.round(h.y)};};
  async function until(done,what,step=50,limit=400){for(let i=0;i<limit;i++){if(await done())return;await p.clock.runFor(step);}throw Error('timed out: '+what);}
  const settled=()=>until(async()=>await busy()==='false','walk settles');
  assert.equal(await name(),start.name);

  // Every display frame is painted while walking, few while standing.
  const paints=async ms=>{await p.evaluate(()=>{window.walkPaints=0;});await p.clock.runFor(ms);return p.evaluate(()=>window.walkPaints);};
  const standing=await paints(1000);assert.ok(standing<=30,'a calm board is repainted calmly: '+standing);
  const south=gatePoint('S',start),ground=[...Array(15)].flatMap((_,y)=>[...Array(15)].map((_,x)=>({x,y}))).filter(t=>start.walkable(t.x,t.y)&&!start.gateAt(t.x,t.y));
  const far=ground.sort((a,b)=>Math.abs(b.x-7)+Math.abs(b.y-11)-Math.abs(a.x-7)-Math.abs(a.y-11)).find(t=>!start.features?.some(f=>f.cells.some(([x,y])=>x===t.x&&y===t.y))&&!start.npcs.some(n=>Math.hypot(n.x-t.x,n.y-t.y)<3));
  await tap(far);await p.clock.runFor(100);const walking=await paints(500);assert.ok(walking>=26,'each display frame moves the traveller: '+walking);await settled();await p.clock.runFor(100);assert.deepEqual(await at(),far);

  // Nowhere to go: a mark on the ground, no step, no text, then nothing left.
  const wall=[...Array(13)].flatMap((_,y)=>[...Array(13)].map((_,x)=>({x:x+1,y:y+1}))).find(t=>['w','r'].includes(start.tileAt(t.x,t.y)))||{x:0,y:14};
  assert.equal(start.walkable(wall.x,wall.y),false);await tap(wall);await p.clock.runFor(80);
  assert.equal(await busy(),'false');assert.ok(await p.evaluate(()=>window.walkMarks)>0,'an impossible tap is answered where the finger was');
  await p.screenshot({path:`test-results/fixed-walking/${width}x${height}-nowhere.png`});assert.equal(await p.locator('#toast').evaluate(e=>e.classList.contains('show')),false);
  await p.clock.runFor(900);assert.equal(await p.evaluate(()=>window.walkMarks),0);assert.deepEqual(await at(),far);

  // Enter speaks to the person beside the traveller, who turns to them.
  const n=start.npcs[0],beside=[[0,1],[1,0],[-1,0],[0,-1]].map(([x,y])=>({x:n.x+x,y:n.y+y})).filter(t=>start.walkable(t.x,t.y))[0];
  await tap({x:n.x,y:n.y});await until(()=>dialogue.isVisible(),'tapped conversation');assert.equal(await p.locator('#dialogueName').textContent(),n.name);await p.locator('#dialogueClose').click();await p.clock.runFor(300);
  assert.ok(beside);await p.locator('#homeBtn').click();await p.keyboard.press('Enter');await until(()=>dialogue.isVisible(),'conversation by key');assert.equal(await p.locator('#dialogueName').textContent(),n.name);
  await p.clock.runFor(2500);await p.locator('#dialogueClose').click();await p.clock.runFor(200);

  // A direction held from before an exit walks on into the next board; the
  // same journey with a key pressed only during the slide stops inside.
  const next=get(start.connections.S);await tap({x:south.x,y:12});await settled();await p.keyboard.down('ArrowDown');
  // A real keyboard keeps sending repeats, also in the middle of the slide.
  let repeats=0;await until(async()=>{if(repeats<3){const h=await hero();if(Math.abs(h.top-l.y)>2){repeats++;await p.keyboard.down('ArrowDown');}}return await name()===next.name;},'held key crosses the exit');assert.ok(repeats>0,'repeats arrived during the slide');await p.clock.runFor(120);await p.clock.runFor(250);
  const carried=await at();assert.ok(carried.y>1,'the held key keeps walking after the slide: '+JSON.stringify(carried));await p.keyboard.up('ArrowDown');await settled();
  const north=gatePoint('N',next);await tap(north);await until(async()=>{const h=await hero();return await busy()==='true'&&Math.abs(h.top-l.y)>tile;},'slide north',20);
  await p.keyboard.down('ArrowUp');await until(async()=>await name()===start.name,'arrive north');await p.clock.runFor(500);assert.deepEqual(await at(),{x:north.x,y:13},'a key first pressed in the slide does not move anyone');await p.keyboard.up('ArrowUp');

  // Shift pressed between a letter's press and release leaves nothing held.
  await p.keyboard.down('w');await p.clock.runFor(60);await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{key:'W'})));await settled();await p.clock.runFor(900);
  assert.equal(await busy(),'false');assert.equal(await name(),start.name);const rest=await at();await p.clock.runFor(600);assert.deepEqual(await at(),rest);await p.keyboard.up('w');

  // A touch in the second half of a slide belongs to the arriving board, which
  // is painted last here (the lower board stands in front) and still rising.
  await tap(south);await until(async()=>{const h=await hero();const rest=h.top-l.y;return rest>1&&rest<480*l.scale*.2;},'late slide',20);
  assert.equal(await name(),start.name,'still sliding');const offset=(await hero()).top-l.y;
  const goal=[...Array(9)].map((_,i)=>({x:north.x,y:i+2})).filter(t=>next.walkable(t.x,t.y)).at(-1),aim=point(goal);
  await canvas.tap({position:{x:aim.x,y:Math.min(box.height-2,aim.y+offset)}});assert.equal(await name(),start.name);
  await until(async()=>await name()===next.name,'arrive south');await p.clock.runFor(60);assert.equal(await busy(),'true','the early touch is answered on arrival');await settled();await p.clock.runFor(60);
  const reached=await at();assert.ok(Math.abs(reached.x-goal.x)+Math.abs(reached.y-goal.y)<=1,'walks to the place aimed at: '+JSON.stringify({reached,goal}));

  // A distant board on the paper map: out by the next real exit towards it.
  const distant=get('last-headland'),leg=nextWalkingLeg(rooms,next.id,distant.id);await p.locator('#mapBtn').click();const mini=p.locator('#miniMap');await mini.scrollIntoViewIfNeeded();const chart=await mini.boundingBox();
  await mini.tap({position:{x:(distant.col*15+7.5)/150*chart.width,y:(distant.row*15+7.5)/150*chart.height}});await until(async()=>await name()===get(leg.nextId).name,'one board towards the distant place');
  await p.clock.runFor(1500);assert.equal(await name(),get(leg.nextId).name,'only one board is walked at a time');assert.equal(await busy(),'false');
  await p.screenshot({path:`test-results/fixed-walking/${width}x${height}-arrived.png`});
  assert.deepEqual(errors,[]);reports.push({viewport:`${width}x${height}`,standing,walking,carried,reached,goal,leg:leg.nextId});await ctx.close();
 }
 writeFileSync('test-results/fixed-walking/report.json',JSON.stringify(reports,null,1));
 console.log('Fixed walking passed: smooth frames, held keys through exits, late taps, ground marks, talk by key and distant map taps at',reports.map(r=>r.viewport).join(', '));
}
