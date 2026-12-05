import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {makeFixedRooms} from '../fixed-screens.js';
import {WALKING_DESTINATIONS,nextWalkingLeg} from '../fixed-trails.js';
import {walkFixedBrowser} from './fixed-route.mjs';
export async function checkFixedTrails(browser,origin){
 const rooms=makeFixedRooms(),reports=[];mkdirSync('test-results/fixed-trails',{recursive:true});
 for(const [width,height]of[[320,568],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;proto.fillRect=function(x,y,w,h){if(this.canvas.id==='fixedTerrainCanvas'&&this.fillStyle==='#b8d9dc'&&w===15&&h===3)window.trailActor={x:(x-8)/32,y:(y-13)/32};return fill.call(this,x,y,w,h);};});
  await p.goto(origin);await p.locator('#fixedCanvas').waitFor();await p.clock.install();await p.clock.pauseAt(await p.evaluate(()=>Date.now()+100));await p.clock.runFor(1500);let current='watershed-wheel';
  const settings=await p.locator('#musicToggle,#sfxToggle,#volumeRange,#sfxVolumeRange').evaluateAll(es=>es.map(e=>e.value||e.textContent));await p.screenshot({path:`test-results/fixed-trails/${width}-hub.png`});
  for(const goal of WALKING_DESTINATIONS){
   const visited=[current];while(current!==goal.id){
    const leg=nextWalkingLeg(rooms,current,goal.id);await p.locator('#mapBtn').tap();await p.locator('#fixedDestinations summary').tap();
    const button=p.locator(`[data-fixed-trail="${goal.id}"]`),box=await button.boundingBox();assert.ok(box.width>=44&&box.height>=44);
    await button.tap();assert.equal(await p.locator('#mapPanel').isVisible(),false);
    const next=rooms.find(r=>r.id===leg.nextId);let arrived=false;for(let i=0;i<220;i++){await p.clock.runFor(100);if(await p.locator('#zoneName').textContent()===next.name){arrived=true;break;}}
    assert.ok(arrived,current+' '+leg.direction+' '+next.id);await p.clock.runFor(800);assert.equal(await p.locator('#fixedCanvas').getAttribute('aria-busy'),'false');current=next.id;visited.push(current);
    const actor=await p.evaluate(()=>window.trailActor);assert.ok(next.walkable(Math.round(actor.x),Math.round(actor.y)),'safe normal landing');assert.equal(await p.locator('#trackSelect').inputValue(),next.cue);
   }
   await p.clock.runFor(1500);await p.screenshot({path:`test-results/fixed-trails/${width}-${goal.id}.png`});
   await p.locator('#mapBtn').tap();await p.locator('#fixedDestinations summary').tap();const card=p.locator(`[data-walking-destination="${goal.id}"]`);assert.ok((await card.textContent()).includes(goal.arrival));assert.equal(await card.locator('button').count(),0);await card.scrollIntoViewIfNeeded();await p.screenshot({path:`test-results/fixed-trails/${width}-${goal.id}-map.png`});await p.locator('#mapPanel [data-close]').tap();
   await walkFixedBrowser(p,'watershed-wheel',current);current='watershed-wheel';await p.clock.runFor(900);reports.push({width,goal:goal.id,visited,returned:current});console.log(`Walking destination ${width}: ${goal.id}, arrival, return and safe landings passed.`);
  }
  assert.deepEqual(await p.locator('#musicToggle,#sfxToggle,#volumeRange,#sfxVolumeRange').evaluateAll(es=>es.map(e=>e.value||e.textContent)),settings);
  await p.locator('#helpBtn').tap();await p.locator('#fixedReturn').tap();await p.clock.runFor(1000);assert.equal(await p.locator('#fixedCanvas').isVisible(),false);assert.equal(await p.locator('#fixedDestinations').count(),0,'the paper guide does not leak into the connected world');assert.deepEqual(errors,[]);await ctx.close();
 }
 const wide=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});await wide.goto(origin);await wide.locator('#fixedCanvas').waitFor();await wide.locator('#mapBtn').click();await wide.locator('#fixedDestinations summary').click();assert.equal(await wide.locator('[data-fixed-trail]').count(),3);await wide.locator('#mapPanel [data-close]').click();await wide.close();
 writeFileSync('test-results/fixed-trails/routes.json',JSON.stringify(reports,null,2));console.log('Optional walking destinations: portrait journeys, return, arrival copy, settings, wide map and mode cleanup passed.');
}
