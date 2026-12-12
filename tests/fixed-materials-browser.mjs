import assert from 'node:assert/strict';

// Draw into detached canvases. The separate journey tests walk the live game.
export async function checkFixedMaterials(browser,origin){
 const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
 // Capture the inner southern chevron in the actual terrain layer. The
 // return stone used to win this tap even though the outer gate worked.
 await p.addInitScript(()=>{
  const proto=CanvasRenderingContext2D.prototype,fill=proto.fill;
  proto.fill=function(...args){
   if(this.canvas.id==='fixedTerrainCanvas'&&String(this.fillStyle).startsWith('rgba(79, 122, 118')){
    const m=this.getTransform();
    if(m.b>0.1&&Math.abs(m.a)<.01)window.southGuide={x:m.e,y:m.f};
   }
   return fill.apply(this,args);
  };
 });
 await p.goto(origin);await p.locator('#fixedCanvas').waitFor();
 await p.clock.install();await p.clock.pauseAt(await p.evaluate(()=>Date.now()+100));
 await p.clock.runFor(600);
 const south=await p.evaluate(()=>window.southGuide);
 const result=await p.evaluate(async()=>{
  const {makeFixedRooms,fixedLayout}=await import('./fixed-screens.js');
  const {drawFixedRoom}=await import('./fixed-screen-art.js');
  const {drawJourneyGround}=await import('./fixed-landmarks.js');
  const rooms=makeFixedRooms(),get=id=>rooms.find(r=>r.id===id);
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
  const people=[],guides=[];
  const changed=(a,b)=>{
   let count=0;
   for(let i=0;i<a.length;i+=4)if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))>18)count++;
   return count;
  };
  for(const [w,h] of [[320,477],[390,753],[844,316]]){
   canvas.width=w;canvas.height=h;
   const l=fixedLayout(w,h),t=32*l.scale;
   const crop=(x,y)=>g.getImageData(Math.floor(l.x+x*t),Math.floor(l.y+y*t),Math.floor(t),Math.floor(t)).data;
   const draw=(room,hero)=>drawFixedRoom(g,room,hero,{w,h,dpr:1},1600,{rooms});
   for(const [id,x,y] of [['glass-court',6,2],['mountain-sill',5,1],['answer-wall',4,0],['terraced-fields',3,3],['windmill-hill',5,1],['forest-market',6,3]]){
    const r=get(id);
    draw(r,null);const empty=crop(x,y);
    draw(r,{px:x,py:y,x,y,stride:0});
    people.push({id,x,y,w,floor:r.walkable(x,y),pixels:changed(empty,crop(x,y))});
   }
   // The north marker used to disappear behind the glass roof.
   const room=get('glass-court'),{N,...others}=room.connections;
   draw({...room,connections:others},null);const roof=crop(7,2);
   draw(room,null);guides.push({w,pixels:changed(roof,crop(7,2))});
  }
  canvas.width=canvas.height=480;
  const banks=[];
  for(const [id,x,y] of [['glass-reflection',10,2],['dry-stairs',9,6]]){
   g.clearRect(0,0,480,480);drawJourneyGround(g,get(id),1600);
   const alpha=dx=>g.getImageData(x*32+dx,y*32+4,1,1).data[3];
   banks.push({id,left:alpha(1),right:alpha(61),inside:alpha(29)+alpha(33)});
  }
  return {people,guides,banks};
 });
 const canvas=p.locator('#fixedCanvas');
 assert.ok(south,'painted south guide');
 await canvas.tap({position:south});
 const mill=await p.evaluate(async()=>(await import('./fixed-screens.js')).makeFixedRooms().find(r=>r.id==='flour-bags').name);
 for(let i=0;i<180;i++){
  await p.clock.runFor(100);
  if(await p.locator('#zoneName').textContent()===mill)break;
 }
 assert.equal(await p.locator('#zoneName').textContent(),mill,'painted arrow reaches the mill');
 await p.close();
 for(const sample of result.people)assert.ok(sample.floor&&sample.pixels>40,'visible traveller '+JSON.stringify(sample));
 for(const guide of result.guides)assert.ok(guide.pixels>4,'visible north guide '+JSON.stringify(guide));
 for(const bank of result.banks)assert.ok(bank.left&&bank.right&&!bank.inside,'banks only on the outside '+JSON.stringify(bank));
 console.log('Atlas materials: visible travellers and glasshouse marker at three sizes, continuous wet/dry channels.');
}
