import {sceneryRetouch,drawRetouchedCourtGround,retouchedCourtColumns,drawRetouchedCourtColumn} from './fixed-retouch.js';
import {fixedObjectPadding,fixedObjectNeedsContactShadow} from './fixed-object-art.js';
import {drawFixedSky,FIXED_SKIES,drawSkyAir,drawNightLights,gradeLand,CLEAR_SKY,skyFloor} from './fixed-sky.js';
import {journeyMaterial,journeyTile,journeySite,journeyBackground} from './fixed-journey-art.js';
import {atlasTreeKind,drawAtlasTreeFeet,drawAtlasTreeCanopy} from './fixed-nature-art.js';
import {WEST_STUDIES} from './western-world.js';
import {drawWesternTile,drawWesternSite} from './western-art.js';
import {drawLandscapeSky,skyGeometry} from './landscape-sky.js';
import {drawLandscapeFeet} from './landscape-objects.js';
import {drawRegionalGroundDetail} from './regional-detail.js';
import {drawTraveller} from './fixed-traveller.js';
import {drawVillager} from './sprite-villager.js';
import {fixedLayout,fixedExitMarker,fixedGuideLayout} from './fixed-screens.js';
import {drawFeatureGround,featureObjects,drawPondRim} from './fixed-feature-art.js';
import {drawFinished,releaseFinished} from './fixed-sprite-finish.js';
import {cultureOf,drawRegionalBuilding,drawRegionalVillager,dwellingRole,smokePoints} from './fixed-culture.js';
import {drawJourneyGround} from './fixed-landmarks.js';
import {drawFlavourGround,drawFlavourAir} from './fixed-flavour.js';
import {drawSurroundings,surroundingsLayer,drawPanorama,drawGround,groundLayer,drawCliffFace,groundStyle,drawEdgeLand,nearLandColour} from './fixed-backdrop.js';

export const FIXED_SOURCE=WEST_STUDIES.find(z=>z.key==='village');
const P=(c,p,col)=>{c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
const tag=t=>({g:'west-ground','=':'=',s:'west-stair',b:'west-bridge',w:'L',t:'west-ground',h:'west-ground','#':'west-wall'}[t]||'west-sky');
const renderData=new WeakMap(),featureKeys=new WeakMap();
const TIMBER_SITES=new Set(['boat','shore-bench','fallen-cedar','se-pier','se-shelter','se-kitchen','forest-wheel','forest-cloth','forest-carver','forest-tea','tea','se-home','west-home','west-windmill','se-waterwheel','wheel','pier']);
const siteMaterial=site=>dwellingRole(site)||TIMBER_SITES.has(site.form)?'timber':'stone';
// The real solid feet of a drawing, in board pixels (source tiles x scale).
const siteFeet=site=>{const k=site.scale||1,feet=(site.solid||[]).map(a=>({x:(site.x+a.x*k)*32,y:(site.y+a.y*k)*32,w:a.w*k*32,h:a.h*k*32}));return feet.length?feet:true;};
// Each seam's shared ground and road colours (the two boards' midpoints).
function seamTints(room,rooms){const mine=groundStyle(room);return Object.keys(room.seams).flatMap(d=>{const nb=rooms.find(r=>r.id===room.connections[d]);if(!nb)return [];const theirs=groundStyle(nb);return [{d,natural:mixHex(mine.base,theirs.base,.5),road:mixHex(mine.path,theirs.path,.5)}];});}
const mix=(a,b,t)=>{const c=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));return '#'+c(a).map((v,i)=>Math.round(v+(c(b)[i]-v)*Math.max(0,Math.min(1,t))).toString(16).padStart(2,'0')).join('');};
export function fixedClimate(x,y){const east=Math.max(0,Math.min(1,x/45)),south=Math.max(0,Math.min(1,y/45));return {ground:mix(mix('#b8bdad','#a5c4b7',east),mix('#c4c8a7','#b0c8b0',east),south),road:mix('#d4d1ba','#ede0b9',south),sky:mix('#9fc4d4','#c0d7cf',south),stone:mix('#a3b4b4','#d1cbb4',south)};}
function materialWorld(room){
 if(room.sourceIndex!==undefined)return journeyMaterial(room);
 if(renderData.has(room))return renderData.get(room);
 const sx=130+room.col*30,sy=382+room.row*14;
 const proxy={tileAt:(x,y)=>tag(room.tileAt(x-sx,y-sy)),walkable:(x,y)=>room.walkable(x-sx,y-sy),zoneAt:()=>FIXED_SOURCE};
 const p=FIXED_SOURCE.palette,leafy=[mixHex(p[0],'#6f9a63',.7),mixHex(p[1],'#c2d9a0',.6),p[2],mixHex(p[3],'#3f6a4a',.72)];
 const trees={landscapeObjects:room.trees.map(([x,y],i)=>({x,y,kind:'cypress',seed:.2+i*.1,solid:true,palette:leafy})),npcs:room.npcs};
 const data={sx,sy,proxy,trees};renderData.set(room,data);return data;
}
export function drawFixedHouse(c,house){
 drawWesternSite(c,{...house,form:'west-home',chapter:23},0);
 if(house.landmark){const x=house.x*32,y=house.y*32,w=house.w*32;P(c,[[x-7,y+2],[x+w*.5,y-35],[x+w+7,y+2]],'#92adb9');R(c,x+w*.7,y-25,12,24,'#b8c9c8');R(c,x+w*.7-2,y-28,16,5,'#78959f');}
}
function background(c,room,w,h,layout,time){
 if(room.sourceIndex!==undefined)return journeyBackground(c,room,w,h,layout,time);
 const {scale:s,y}=layout,source=FIXED_SOURCE,g=skyGeometry(source),horizon=y+32*s*2.6;
 const authored=drawFixedSky(c,room,w,h,layout,time);
 if(!authored){R(c,0,0,w,h,'#a6cad2');
 const zoom=s*.9,camera={x:(source.cx+.5)*32+(room.col-1)*85,y:g.horizon-(horizon-h/2)/zoom,zoom};
 c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-camera.x,-camera.y);drawLandscapeSky(c,source,camera,{w,h},0,time);c.restore();drawSkyAir(c,CLEAR_SKY,w,skyFloor(layout),s,time,room.col,room.row);}
 // The blue roof seen from the hamlet keeps its bearing on the far land,
 // standing behind the middle land like the other distant houses.
 const away=Math.hypot(room.col-2,room.row);
 drawPanorama(c,room,w,h,layout,time,away>.01?(g,feet)=>{
  const dx=2*15+11-(room.col*15+7),dy=4-(room.row*15+7),d=Math.hypot(dx,dy),size=s/(1+d/18),x=w/2+dx*4.2*s;
  g.save();g.globalAlpha*=Math.min(.9,.45+22/(d+30))*Math.min(1,away);g.translate(x,feet);g.scale(size,size);drawFixedHouse(g,{x:-2.5,y:-3,w:5,h:3,landmark:true});g.restore();
 }:null);
}
// Everything on a board that never moves: surroundings, cliffs, the fault, floor
// and road. Drawn in board pixels; boardStill() keeps it as one picture.
function stillGround(c,room,rooms){
 const {sx,sy,proxy}=materialWorld(room),left=0,right=14,top=0,bottom=14;
 // The land's own surroundings lie behind the walkable board (2026-11-12).
 drawSurroundings(c,room);
 // Cliff faces remain only where a drop is natural: the fault, the ridges and
 // the northern rim's open sky. Elsewhere the land simply continues.
 const drop=(x,y)=>room.tileAt(x,y+1)==='r'||room.tileAt(x,y+1)===' '&&(room.land==='ridge'||room.skyline&&y+1<3);
 for(let y=bottom;y>=top;y--)for(let x=left;x<=right;x++)if(![' ','w','r'].includes(room.tileAt(x,y))&&drop(x,y)&&!(y===14&&room.connections.S&&room.gateAt(x,y)))drawCliffFace(c,room,x,y);
 // 2026-12-06: the fault reads as one crevice instead of dark tiles: its
 // outer corners round off (corners where it continues diagonally stay
 // joined). The same cells stay blocked; nothing is bridged.
 const isR=(x,y)=>room.tileAt(x,y)==='r',crevice=new Path2D(),cells=[];
 for(let yy=top;yy<=bottom;yy++)for(let xx=left;xx<=right;xx++)if(isR(xx,yy)){
  const k=10,L=!isR(xx-1,yy),Rr=!isR(xx+1,yy),U=!isR(xx,yy-1),D=!isR(xx,yy+1),radii=[L&&U&&!isR(xx-1,yy-1)?k:0,Rr&&U&&!isR(xx+1,yy-1)?k:0,Rr&&D&&!isR(xx+1,yy+1)?k:0,L&&D&&!isR(xx-1,yy+1)?k:0];
  if(crevice.roundRect)crevice.roundRect(xx*32,yy*32,32,32,radii);else crevice.rect(xx*32,yy*32,32,32);cells.push([xx,yy]);
 }
 if(cells.length){c.save();c.clip(crevice);
  // Broken rock shoulders fill the blocked cells; one dark fissure runs
  // through them from cell to cell, diagonals included.
  const gx0=room.col*15,gy0=room.row*15,n=(x,y,k)=>{const v=Math.sin((gx0+x)*127.1+(gy0+y)*311.7+k*74.7)*43758.5453;return v-Math.floor(v);};
  for(const [xx,yy] of cells){const sh=c.createLinearGradient(0,yy*32,0,yy*32+32);sh.addColorStop(0,'#9aa196');sh.addColorStop(1,'#7c857c');R(c,xx*32,yy*32,32,32,sh);
   for(let i=0;i<4;i++){const px=xx*32+4+n(xx,yy,i)*24,py=yy*32+4+n(xx,yy,i+4)*24,r=1.6+n(xx,yy,i+8)*2.4;c.fillStyle='#5f685f88';c.beginPath();c.ellipse(px+.6,py+.8,r+.6,r*.7,0,0,Math.PI*2);c.fill();c.fillStyle='#c3c8b9';c.beginPath();c.ellipse(px,py,r,r*.7,0,0,Math.PI*2);c.fill();}}
  // Each cell joins the points where the fissure crosses its sides (or
  // corners, for a diagonal step) with one curve, so turns are smooth.
  const ports=(x,y)=>{const p=[];
   if(isR(x-1,y))p.push([x*32,y*32+16+(n(x-1,y,40)-.5)*8]);if(isR(x+1,y))p.push([x*32+32,y*32+16+(n(x,y,40)-.5)*8]);
   if(isR(x,y-1))p.push([x*32+16+(n(x,y-1,41)-.5)*8,y*32]);if(isR(x,y+1))p.push([x*32+16+(n(x,y,41)-.5)*8,y*32+32]);
   for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]])if(isR(x+dx,y+dy)&&!isR(x+dx,y)&&!isR(x,y+dy))p.push([x*32+(dx>0?32:0),y*32+(dy>0?32:0)]);return p;};
  const crack=(w,col,oy=0)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();
   for(const [xx,yy] of cells){const cx=xx*32+16+(n(xx,yy,20)-.5)*6,cy=yy*32+16+(n(xx,yy,21)-.5)*6+oy,p=ports(xx,yy).map(([x,y])=>[x,y+oy]);
    if(p.length===2){c.moveTo(...p[0]);c.quadraticCurveTo(cx,cy,...p[1]);}else if(!p.length){c.moveTo(cx-3,cy);c.lineTo(cx+3,cy);}else for(const q of p){c.moveTo(...q);c.lineTo(cx,cy);}}
   c.stroke();};
  crack(17,'#6a7268');crack(13,'#2f4250');crack(6,'#18252e');crack(1.4,'#dfe3d2a0',-7.5);
  c.restore();}
 c.save();c.translate(-sx*32,-sy*32);
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const t=room.tileAt(x,y);if(t===' '||t==='r')continue;
  if(room.sourceIndex!==undefined)journeyTile(c,room,x,y);else{drawWesternTile(c,x+sx,y+sy,tag(t),proxy);drawRegionalGroundDetail(c,x+sx,y+sy,tag(t),proxy);}
 }
 c.restore();
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const t=room.tileAt(x,y),gx=room.col*15+x,gy=room.row*15+y,p=room.sourceIndex===undefined?fixedClimate(gx,gy):null;
  if(room.sourceIndex===undefined&&['g','=','s','b'].includes(t)){
   R(c,x*32,y*32,32,32,(t==='g'?p.ground:p.road)+'99');
   if(t==='g'&&gy<15&&Math.sin(gx*.31+gy*.17)+Math.sin(gx*.11-gy*.41)>.55){const n=(gx*13+gy*7)%9;P(c,[[x*32+3+n/2,y*32+24],[x*32+10+n,y*32+10+n/2],[x*32+25-n/2,y*32+22]],p.stone);R(c,x*32+8,y*32+24,18,1,'#edf0d255');}
   else if(t==='g'){for(let i=0;i<3;i++){const xx=x*32+5+(gx*7+gy*11+i*9)%23,yy=y*32+7+i*7;R(c,xx,yy,1,4,'#6f98726a');if((gx+gy+i)%5===0)R(c,xx-1,yy,3,2,gy>30?'#e9d5a5':'#dae8ce');}}
   if(t==='s')for(let j=0;j<4;j++)R(c,x*32,y*32+j*8,32,1,'#768c8c88');
   if(t==='b')for(let j=0;j<4;j++)R(c,x*32+j*8,y*32,1,32,'#7b8e8188');
  }
 }
 // Open ground and roads as the land itself (2026-11-13), over the older cell art.
 // Across a seam both boards lean towards the same shared ground and road
 // colour, inside the ground's own rounded shapes (2026-12-06).
 drawGround(c,room,FIXED_SKIES[room.sky],seamTints(room,rooms));
 // A courtyard is a floor. Its standing columns join the depth-sorted objects.
 if(sceneryRetouch(room)?.kind==='court'){c.save();c.beginPath();for(let y=0;y<15;y++)for(let x=0;x<15;x++)if(room.walkable(x,y))c.rect(x*32,y*32,32,32);c.clip();drawRetouchedCourtGround(c,room.site);c.restore();}
}
// People, buildings, equipment and solid landforms with their depth.
function boardObjects(c,room,time,phase){
 // Villagers share the contour, so people read clearly against any ground.
 const objects=room.npcs.map(n=>({y:n.y+.5,paint:()=>drawFinished(c,n,{x:n.x*32,y:n.y*32,w:32,h:32},g=>drawRegionalVillager(g,n.x*32,n.y*32,n,cultureOf(room)),time,{phase,shadow:false})}));
 // Buildings and equipment get a shadow, a contour and light (2026-11-14).
 // Dwellings are re-drawn in the board's regional culture (2026-11-14 experiment),
 // keeping each place's role; landmarks keep their own drawings.
 const culture=cultureOf(room);
 for(const site of [room.site,...room.props||[]].filter(Boolean)){
  const role=dwellingRole(site),retouch=site===room.site?sceneryRetouch(room):null;
  if(retouch?.kind==='court'){
   for(const col of retouchedCourtColumns(site))objects.push({y:(col.y+col.h)/32,paint:()=>drawFinished(c,col,col,g=>drawRetouchedCourtColumn(g,col),time,{phase,finish:'stone'})});
  }else objects.push({y:site.y+site.h,paint:()=>drawFinished(c,site,{x:site.x*32,y:site.y*32,w:site.w*32,h:site.h*32},role?(g,t)=>drawRegionalBuilding(g,{x:site.x*32,y:site.y*32,w:site.w*32,h:site.h*32},culture,role,t,retouch?.building):(g,t)=>journeySite(g,site.form==='bowl'?{...site,dry:room.dry}:site,t,retouch),time,{phase,finish:retouch?.finish||siteMaterial(site),padding:fixedObjectPadding(site),shadow:fixedObjectNeedsContactShadow(site,{role,retouch})&&(role||retouch?true:siteFeet(site))})});
 }

 // Solid landforms share the contour too; a glint and reeds stay soft.
 for(const f of room.features||[]){
  const parts=featureObjects(c,room,f,time),solid=['bush','boulder','cairn','stump','sign','hut'].includes(f.kind),keys=featureKeys.get(f)||featureKeys.set(f,f.cells.map(()=>({}))).get(f),size=f.kind==='hut'?64:32;
  parts.forEach((o,i)=>{const [cx,cy]=f.cells[i];objects.push(solid?{y:o.y,paint:()=>drawFinished(c,keys[i],{x:cx*32,y:cy*32,w:size,h:size},g=>featureObjects(g,room,f,time)[i].paint(),time,{phase,shadow:f.kind==='hut',finish:f.kind==='bush'?'foliage':['boulder','cairn'].includes(f.kind)?'stone':['stump','sign','hut'].includes(f.kind)?'timber':'default'})}:o);});
 }
 if(room.house)objects.push({y:room.house.y+room.house.h,paint:()=>{drawFinished(c,room.house,{x:room.house.x*32,y:room.house.y*32,w:room.house.w*32,h:room.house.h*32},room.house.landmark?g=>drawFixedHouse(g,room.house):(g,t)=>drawRegionalBuilding(g,{x:room.house.x*32,y:room.house.y*32,w:room.house.w*32,h:room.house.h*32},cultureOf(room),'home',t),time,{phase,finish:'timber'});if(!room.house.landmark){c.strokeStyle='#8c9e92';c.lineWidth=1;c.beginPath();c.moveTo(2*32,8*32);c.lineTo(5.5*32,8*32);c.stroke();for(let i=0;i<4;i++)R(c,(2.2+i*.7)*32,8*32,14,19,['#b8c9c3','#dfc9ab','#a7bac0'][i%3]);}}});
 return objects;
}
function terrain(c,room,hero,screen,time,{destination=null,offsetX=0,offsetY=0,guides=false,labels=null,rooms=[room],marks=[]}={}){
 const {w,h}=screen,l=fixedLayout(w,h),{trees}=materialWorld(room),s=l.scale,phase=restPhase(l,screen.dpr||1);
 c.save();c.translate(offsetX,offsetY);
 c.save();c.translate(l.x,l.y);c.scale(s,s);c.imageSmoothingEnabled=false;
 for(const [x,y] of waterCells(room))R(c,x*32+5,y*32+15+Math.sin(time/1600+x)*2,17,1,'#dbe6db88');
 for(const f of room.features||[]){drawFeatureGround(c,room,f,time);drawPondRim(c,room,f);}
 // Small ambient life on the board in view (2026-11-14): grass, water light, cloud shadows.
 if(guides)drawFlavourGround(c,room,time);
 drawJourneyGround(c,room,time,guides);
 if(room.house?.landmark){R(c,6*32,5*32,5*32,4,'#e1dcc2');for(let i=0;i<4;i++)R(c,(6+i)*32,5*32+4,2,24,'#b7c5af');}
 if(room.returnStone){const {x,y}=room.returnStone;c.strokeStyle='#f1e6c5';c.lineWidth=3;c.beginPath();c.ellipse((x+.5)*32,(y+.5)*32,20,10,0,0,Math.PI*2);c.stroke();P(c,[[x*32+16,y*32+7],[x*32+22,y*32+16],[x*32+16,y*32+23],[x*32+10,y*32+16]],'#77a7ae');const g=fixedGuideLayout(room,s).stone,a=guides?nearAlpha(hero,x,y,labels,'stone'):0;if(a>.01){c.save();c.globalAlpha*=a;c.font=`600 ${g.font}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';nameTag(c,g.x,g.y,g.w,g.h);c.fillStyle='#2f5a62';c.fillText('帰りの道標',g.x,g.y+1);c.restore();}}
 const artTree=d=>room.sourceIndex===1?{...d,kind:'orchard'}:d;
 for(const d of trees.landscapeObjects)if(atlasTreeKind(d.kind))drawAtlasTreeFeet(c,artTree(d));
 drawLandscapeFeet(c,{...trees,landscapeObjects:trees.landscapeObjects.filter(d=>!atlasTreeKind(d.kind))},{left:0,right:14,top:0,bottom:14});
 // Open the canopy only at the actual marks, including split exits.
 const guidePoints=guides?exitStones(room,hero,labels):[];
 const objects=boardObjects(c,room,time,phase);
 let reveal;
 // The traveller stays solid through a slide: only the land fades in.
 if(hero)objects.push({y:hero.py+.7,paint:()=>{c.save();c.globalAlpha=1;c.beginPath();c.rect(0,0,480,480);c.clip();drawTraveller(c,hero,{still:time===0});c.restore();
  const ahead=a=>a&&a.y+a.h>hero.py+.7;
  if(ahead(room.site)||ahead(room.house)||room.props?.some(ahead)||room.features?.some(f=>f.kind==='hut'&&f.cells[0][1]+2>hero.py+.7))reveal=keepTraveller(c,hero);
 }});

 // A crown takes its place in depth by its trunk's foot (2026-12-06): a mill
 // or a house standing in front of a tree is no longer overlapped by leaves,
 // and a person in front of the trunk walks in front of its crown.
 const openings=[...(hero?[{x:hero.px,y:hero.py}]:[]),...room.npcs];
 for(const d of trees.landscapeObjects)if(atlasTreeKind(d.kind)&&d.kind!=='rock')objects.push({y:d.y+.95,paint:()=>drawAtlasTreeCanopy(c,artTree(d),openings,guidePoints)});
 objects.sort((a,b)=>a.y-b.y);objects.forEach(o=>o.paint());
 // Show the route through projecting roofs. A traveller at the same spot
 // still takes precedence over the mark.
 drawExitStones(c,guidePoints,openings);
 if(reveal)reveal();
 if(guides){
  // Creatures, leaves, snow, birds, and smoke from chimneys, tents and kitchens.
  const smoke=[],cul=cultureOf(room);
  for(const site of [room.site,...room.props||[]].filter(Boolean)){const role=dwellingRole(site);if(role)smoke.push(...smokePoints({x:site.x*32,y:site.y*32,w:site.w*32,h:site.h*32},cul,role));}
  if(room.house&&!room.house.landmark)smoke.push(...smokePoints({x:room.house.x*32,y:room.house.y*32,w:room.house.w*32,h:room.house.h*32},cul,'home'));
  for(const f of room.features||[])if(f.kind==='hut')smoke.push(...smokePoints({x:f.cells[0][0]*32,y:f.cells[0][1]*32,w:64,h:64},cul,'hut'));
  drawFlavourAir(c,room,time,smoke);
 }
 if(destination){for(const [col,lw] of [['#4f7a76cc',4],['#fff6d8',2]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.ellipse((destination.x+.5)*32,(destination.y+.5)*32,11,6.5,0,0,Math.PI*2);c.stroke();}}
 drawMarks(c,marks);
 // A small edge gap reads as the continuing road, without a development HUD.
 c.restore();c.restore();
}

// Answers to a touch, on the ground itself (2026-12-24): a ring settling where
// the walk will end, a small cross where nobody can go, and a wide ring around
// the traveller for "where am I". t runs 0..1; null is Reduced Motion.
function drawMarks(c,marks){
 for(const {kind,x,y,t} of marks){
  const u=t??.35;c.save();
  const ring=(r,alpha)=>{c.globalAlpha=alpha;for(const [col,w] of [['#4f7a76cc',4],['#fff6d8',2]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,r,r*.59,0,0,Math.PI*2);c.stroke();}};
  if(kind==='go'){if(t!==null)ring(11+13*(1-u)**2,.9*(1-u));}
  else if(kind==='here')ring(15+(t===null?5:16*u),t===null?.9:(1-u)**.7);
  else{
   // Two short strokes, shaken once from side to side, then gone.
   const dx=t===null?0:Math.sin(u*Math.PI*5)*3*(1-u),k=5;c.globalAlpha=Math.min(1,(1-u)*2.2);c.lineCap='round';
   for(const [col,w] of [['#fff6d8',4.6],['#a4604f',2.2]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x+dx-k,y-k*.7);c.lineTo(x+dx+k,y+k*.7);c.moveTo(x+dx+k,y-k*.7);c.lineTo(x+dx-k,y+k*.7);c.stroke();}
  }
  c.restore();
 }
}


// Preserve a small, feathered patch at the traveller's actual depth. Where
// a roof or lintel is painted in front, the traveller still shows through.
// Copy device pixels 1:1, without reading back the full board or redrawing
// the actor. Each half of a slide retains its original board clip.
let travellerPatch;
function keepTraveller(c,hero){
 const {a,d,e,f}=c.getTransform(),r=Math.ceil(23*a),size=r*2;
 const x=Math.round(e+(hero.px+.5)*32*a)-r,y=Math.round(f+(hero.py+.48)*32*d)-r;
 if(x+size<=0||y+size<=0||x>=c.canvas.width||y>=c.canvas.height)return;
 travellerPatch??=document.createElement('canvas');
 if(travellerPatch.width!==size)travellerPatch.width=travellerPatch.height=size;
 const g=travellerPatch.getContext('2d');
 g.clearRect(0,0,size,size);
 g.drawImage(c.canvas,x,y,size,size,0,0,size,size);
 const mask=g.createRadialGradient(r,r,0,r,r,r);
 mask.addColorStop(0,'#000e');mask.addColorStop(.52,'#000d');mask.addColorStop(1,'#0000');
 g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,size,size);g.globalCompositeOperation='source-over';
 return ()=>{c.save();c.resetTransform();c.drawImage(travellerPatch,x,y);c.restore();};
}

// Low road chevrons belong to the walkable ground and are the only sign of an
// exit (producer 2026-11-13): no "…へ" name sits on the scenery, so the land
// itself says where the road goes. They brighten when the traveller arrives,
// comes near, or walks towards them. Only the return waystone keeps a quiet
// name tag, because its diamond alone would not say what it does.
function nearAlpha(hero,x,y,labels,key){
 const d=hero?Math.hypot(hero.px-x,hero.py-y):Infinity,near=Math.max(0,Math.min(1,(3.6-d)/1.4));
 return Math.max(near,labels?.arrival??0,labels?.target===key?1:0);
}
function nameTag(c,x,y,w,h){
 const r=h*.5;c.save();c.shadowColor='#1d2f3240';c.shadowBlur=6;c.shadowOffsetY=1.5;c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-h/2,w,h,r);else c.rect(x-w/2,y-h/2,w,h);c.fillStyle='#f7f2e2e6';c.fill();c.restore();
}
function exitAlpha(room,d,hero,labels){const m=fixedExitMarker(d,room);return nearAlpha(hero,m.x,m.y,labels,d);}
function exitStones(room,hero,labels){
 const openings=[];
 for(const [d] of Object.entries(room.connections)){
  const m=fixedExitMarker(d,room),a=d==='N'?-Math.PI/2:d==='S'?Math.PI/2:d==='W'?Math.PI:0,lit=exitAlpha(room,d,hero,labels);
  for(const [lo,hi]of room.seams[d].bands){const j=(lo+hi)/2,mark={x:d==='N'||d==='S'?j:m.x,y:d==='E'||d==='W'?j:m.y};
   // On four southern approaches the inner arrow would open the return
   // stone or a conversation. Place both on the existing outer exit strip,
   // 54 board pixels farther out, with the tip still inside the board.
   const nearby=p=>p&&Math.hypot(p.x-mark.x,p.y-mark.y)<2;
   const push=nearby(room.returnStone)||room.npcs.some(nearby)?54:0;
   const x=(mark.x+.5)*32,y=(mark.y+.5)*32,along=push+7,vertical=d==='N'||d==='S';
   openings.push({x:x+along*Math.cos(a),y:y+along*Math.sin(a),rx:vertical?13:23,ry:vertical?23:13,a,lit});
  }
 }
 return openings;
}
function drawExitStones(c,points,people){
 for(const {x,y,a,lit} of points){
  c.save();c.translate(x,y);c.rotate(a);c.translate(-7,0);
  for(const step of [0,15]){
   const dx=step*1.2-7;
   let opacity=.86+.14*lit;
   for(const p of people){
    const d=Math.hypot((p.x+.5)*32-x-dx*Math.cos(a),(p.y+.5)*32-y-dx*Math.sin(a));
    opacity=Math.min(opacity,Math.max(0,(d-12)/14));
   }
   c.save();c.globalAlpha*=opacity;
   const K=pts=>pts.map(([x,y])=>[(step+x)*1.2,y*1.2]);
   P(c,K([[-7,-7],[3,0],[-7,7],[-3,0]]),'#fff4d7d9');
   P(c,K([[-6,-5.5],[1.5,0],[-6,5.5],[-3,0]]),'#4f7a76ed');
   c.restore();
  }
  c.restore();
 }
}
// A northern exit belongs to this board: a short path recedes into its own
// landscape, without a full-size slice of the next board's steps or buildings.
// 2026-12-06: drawn as a road seen running away — it narrows towards the
// horizon, drifts in a gentle curve, takes on the air's colour and fades,
// with darker worn edges, instead of a straight-sided beam of light.
function drawNorthApproach(c,room,l,ox,oy,weight,rooms){
 const seam=room.seams?.N;if(!seam)return;
 const s=l.scale,base=l.y+oy,depth=76*s,tile=32*s,land=nearLandColour(room);
 const strip=(lo,hi,col,rim)=>{
  const x0=l.x+ox+lo*tile,x1=l.x+ox+(hi+1)*tile,mid=(x0+x1)/2,half0=(x1-x0)*.46,bend=(x1-x0)*.09,seed=room.col*1.7+room.row*.9+lo*.37,steps=Math.max(16,Math.round(depth/(1.25*s)));
  for(let i=0;i<steps;i++){
   const t=i/steps,y=base-depth*t,h=depth/steps+.6,ease=t*(1.25-.25*t),half=half0*(1-.62*t),x=mid+Math.sin(seed+t*2.2)*bend*ease,edge=1.2*s*(1-t*.6);
   c.globalAlpha=weight*.78*Math.pow(1-t,2);
   R(c,x-half-edge,y-h,edge,h,mixHex(rim,land,t*.5));R(c,x+half,y-h,edge,h,mixHex(rim,land,t*.5));R(c,x-half,y-h,half*2,h,mixHex(col,land,t*.7));
  }
 };
 c.save();
 // A broad grass landing is open country, not an eleven-tile road. Only
 // the actual road, bridge or stair at the edge recedes into the landscape.
 const path=groundStyle(room).path,road=[];for(let x=0;x<15;x++)if(['=','s','b'].includes(room.tileAt(x,0))&&seam.bands.some(([lo,hi])=>x>=lo&&x<=hi))road.push(x);
 for(let i=0;i<road.length;i++){const lo=road[i];while(road[i+1]===road[i]+1)i++;strip(lo,road[i],path,mixHex(path,'#5d5038',.22));}
 const next=rooms.find(r=>r.id===room.connections.N),channels=[];
 for(let x=0;x<15;x++)if(['w','d'].includes(room.tileAt(x,0))&&next?.tileAt(x,14)===room.tileAt(x,0))channels.push(x);
 if(channels.length<=3)for(const x of channels){const col=room.tileAt(x,0)==='d'?'#b6a88c':'#7fa8ab';strip(x,x,col,mixHex(col,'#2f4f55',.3));}
 c.restore();
}
// 2026-12-24: whatever does not change is painted once at the screen's own
// pixels and then only copied: each board's ground with its fading edges and
// northern road, the sky behind it, and the closing grade. People, sails,
// water, creatures and marks are still drawn every frame. The composition is
// unchanged; walking and sliding cost a fraction of the drawing.
const layers=new WeakMap(),boards=new Map(),grades=new Map(),waters=new WeakMap();
const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c;};
// Safari keeps the memory of a dropped canvas until it is made empty.
const empty=v=>{const image=v.image||v;image.width=image.height=0;},emptyAll=map=>{map.forEach(empty);map.clear();};
const keep=(map,key,value,limit)=>{const old=map.get(key);if(old&&(old.image||old)!==(value.image||value))empty(old);map.delete(key);map.set(key,value);while(map.size>limit){const [k,v]=map.entries().next().value;empty(v);map.delete(k);}return value;};
function layerSet(c){
 let set=layers.get(c);
 if(!set){set={front:canvasOf(1,1),back:canvasOf(1,1),skies:new Map(),backSign:'',backTime:0};set.front.id='fixedTerrainCanvas';set.back.id='fixedNeighbourCanvas';layers.set(c,set);}
 return set;
}
export function releaseFixedArt(c){const set=layers.get(c);if(set){for(const layer of [set.front,set.back])layer.width=layer.height=1;emptyAll(set.skies);set.backSign='';}emptyAll(boards);emptyAll(grades);releaseFinished();}
// A board at rest always lies on the same sub-pixel phase.
const restPhase=(l,dpr)=>({x:l.x*dpr-Math.floor(l.x*dpr),y:l.y*dpr-Math.floor(l.y*dpr)});
function waterCells(room){let cells=waters.get(room);if(!cells){cells=[];for(let y=0;y<15;y++)for(let x=0;x<15;x++)if(['w','k'].includes(room.tileAt(x,y)))cells.push([x,y]);waters.set(room,cells);}return cells;}
function boardStill(room,rooms,l,screen){
 const dpr=screen.dpr||1,{sides,below}=fixedNeighbourVisibility(l,screen),portrait=screen.h>=screen.w,key=[room.id,rooms.length,l.scale,l.x,l.y,dpr,sides,below,portrait].join(':');
 const known=boards.get(key);if(known)return keep(boards,key,known,portrait?7:14);
 const s=l.scale,X=Math.floor((l.x-66*s)*dpr),Y=Math.floor((l.y-78*s)*dpr),image=canvasOf(Math.ceil((l.x+l.width+66*s)*dpr)-X,Math.ceil((l.y+l.height+66*s)*dpr)-Y),g=image.getContext('2d');
 g.setTransform(dpr,0,0,dpr,-X,-Y);
 // Where no neighbouring board is drawn, the board's own land runs on past its
 // edges and fades, roads and water included (2026-12-06); a northern road
 // then recedes into the landscape.
 drawEdgeLand(g,room,l,0,0,1,{W:!sides,E:!sides,S:!below,N:portrait},FIXED_SKIES[room.sky],seamTints(room,rooms));
 if(portrait)drawNorthApproach(g,room,l,0,0,1,rooms);
 g.save();g.beginPath();g.rect(l.x-1e4,l.y-1e4,2e4,1e4+l.height);g.clip();g.translate(l.x,l.y);g.scale(s,s);g.imageSmoothingEnabled=false;stillGround(g,room,rooms);g.restore();
 return keep(boards,key,{image,X,Y},portrait?7:14);
}
// Copy a board's picture by whole pixels. A side it shares with the board
// passing beside it is cut at the seam: the edge belongs to the boards.
function placeStill(c,still,l,dpr,ox,oy,shut={}){
 const {image,X,Y}=still,x0=shut.W?Math.round(l.x*dpr)-X:0,x1=shut.E?Math.round((l.x+l.width)*dpr)-X:image.width,y0=shut.N?Math.round(l.y*dpr)-Y:0,y1=shut.S?Math.round((l.y+l.height)*dpr)-Y:image.height;
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(image,x0,y0,x1-x0,y1-y0,X+Math.round(ox*dpr)+x0,Y+Math.round(oy*dpr)+y0,x1-x0,y1-y0);c.restore();
}
// The far world drifts slowly, so its picture is renewed a few times a second
// (more often where stars twinkle or the far mill turns), and never mid-slide.
function skyStill(set,room,viewpoint,l,screen,time,{hold=false,moving=false,clock=time}={}){
 const dpr=screen.dpr||1,near=room.id==='white-flower-road'&&viewpoint?Math.round(Math.min(5.2,viewpoint.py)*5):'',sign=[screen.w,screen.h,dpr,near].join(':');
 const e=set.skies.get(room.id),span=room.id==='glacier-rest'?1000/15:(FIXED_SKIES[room.sky]?.stars?125:250)*(moving?2:1);
 if(e&&e.sign===sign&&!time===!e.time&&(hold||!time||Math.abs(clock-e.clock)<span))return keep(set.skies,room.id,e,3).image;
 const W=Math.round(screen.w*dpr),H=Math.round(screen.h*dpr),image=e?.image.width===W&&e.image.height===H?e.image:canvasOf(W,H),g=image.getContext('2d');
 g.setTransform(dpr,0,0,dpr,0,0);background(g,{...room,viewpoint},screen.w,screen.h,l,time);drawNightLights(g,room,screen.w,screen.h,l,time);
 return keep(set.skies,room.id,{image,sign,time,clock},3).image;
}
function gradeStill(room,l,w,h){
 const key=[room.sky||'',l.scale,l.y,w,h].join(':'),known=grades.get(key);if(known)return keep(grades,key,known,6);
 const image=canvasOf(Math.ceil(w),Math.ceil(h));gradeLand(image.getContext('2d'),room,w,h,l);return keep(grades,key,image,6);
}
// Whether side and lower neighbours have room to read as land (two tiles).
export function fixedNeighbourVisibility(l,screen){const sliver=64*l.scale;return {sides:l.x>=sliver,below:screen.h-(l.y+l.height)>=sliver};}
const TURNING=new Set(['west-windmill','wonder-wheel','se-waterwheel']);
const turns=r=>[r.site,...r.props||[]].some(s=>s&&TURNING.has(s.form));
// live.clock is the travelling view's own clock: the kept pictures of the far
// world age by it. Without it they age by the painted time.
export function drawFixedRoom(c,room,hero,screen,time,{destination=null,rooms=[room],transition=null,labels=null,live=null,marks=[]}={}){
 const l=fixedLayout(screen.w,screen.h),stride=480*l.scale,dpr=screen.dpr||1,set=layerSet(c),{w,h}=screen,clock=live?live.clock:time;
 const u=transition?Math.min(1,transition.elapsed/transition.duration):0,p=u*u*u*(u*(u*6-15)+10);
 const cx=room.col+(transition?transition.to.col-room.col:0)*p,cy=room.row+(transition?transition.to.row-room.row:0)*p;
 // The whole world moves by whole screen pixels, both boards together.
 const snap=v=>Math.round(v*dpr)/dpr,shiftX=snap((room.col-cx)*stride),shiftY=snap((room.row-cy)*stride),offset=r=>[shiftX+(r.col-room.col)*stride,shiftY+(r.row-room.row)*stride];
 const full=image=>c.drawImage(image,0,0,image.width/dpr,image.height/dpr);
 // One sky dissolves into the next while both lean a little against the walk,
 // as far things do; each meets its resting picture exactly at its own end.
 if(!transition)full(skyStill(set,room,hero,l,screen,time,{moving:!!hero?.moving,clock}));
 else{
  const lean=24*l.scale,dx=Math.sign(transition.to.col-room.col),sky=(r,view,k)=>{const image=skyStill(set,r,view,l,screen,time,{hold:true,clock});c.drawImage(image,dx*k<0?-lean*Math.abs(k):0,0,image.width/dpr+(dx?lean*Math.abs(k):0),image.height/dpr);};
  if(p<1)sky(room,hero,-p);
  if(p>0){c.save();c.globalAlpha=p;sky(transition.to,transition.landing,1-p);c.restore();}
 }
 const sized=layer=>{if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);}const g=layer.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return g;};
 const ground=sized(set.front);ground.clearRect(0,0,w,h);
 // 2026-11-13: the walkable board(s) are drawn in front of the neighbours and
 // are never dissolved by the neighbours' fog, so a tall tower, windmill or
 // gate keeps its whole silhouette against the sky. Neighbouring boards fade
 // into the distant land behind it.
 // During a slide the arriving board rises out of the distance as the
 // leaving one sinks into it: each is drawn behind (faded, as a neighbour) and
 // in front with the slide's own weight, so nothing pops at either end.
 // The lower board is drawn last, so its tall towers and sails stand in front
 // of the board above them while both are on screen.
 const front=(transition?[[transition.to,p],[room,1-p]].filter(([,a])=>a>0):[[room,1]]).sort((a,b)=>a[0].row-b[0].row);
 // 2026-12-06: the two boards of a slide stay (nearly) solid while they pass,
 // instead of both turning half transparent and showing the sky through the
 // land; each still fades in or out at the far end of the slide. 2026-12-24:
 // solid from a quarter of the way, so a road is whole across the edge while
 // the traveller steps over it.
 const solid=v=>{const t=Math.min(1,v*4);return t*t*(3-2*t);};
 const behindOnly=r=>!transition?r.id!==room.id:r.id===room.id?p>0:r.id===transition.to.id?p<1:true;
 // A neighbour that would show only as a thin strip beside or below the board
 // reads as a frame, not as land: it is left out, and the land's own
 // surroundings continue there instead (2026-11-13). Wide screens still show
 // the side boards as continuing country.
 const {sides,below}=fixedNeighbourVisibility(l,screen);
 const visible=h>=w?[]:rooms.filter(r=>{const dx=r.col-cx,dy=r.row-cy;if(Math.abs(dx)>1.01||Math.abs(dy)>1.01||!behindOnly(r))return false;if(Math.abs(dx)>.5&&!sides)return false;if(dy>.5&&!below)return false;return true;});
 if(visible.length){
  const sign=[room.id,w,h,dpr].join(':');
  if(transition||set.backSign!==sign||!time!==!set.backTime||time&&Math.abs(clock-set.backClock)>=(visible.some(turns)?1000/15:250)){
   const behind=sized(set.back);behind.clearRect(0,0,w,h);
   const veilOf=r=>mixHex('#dce6e1',FIXED_SKIES[r.sky]?.colors?.[3]||'#dce6e1',.45),veil=transition?mixHex(veilOf(room),veilOf(transition.to),p):veilOf(room);
   const clipL=Math.min(l.x-64*l.scale,0),clipR=Math.max(l.x+l.width+64*l.scale,w);
   behind.save();behind.beginPath();behind.rect(clipL,l.y-150*l.scale,clipR-clipL,l.height+214*l.scale);behind.clip();
   for(const r of visible){const [ox,oy]=offset(r);
    behind.save();behind.beginPath();behind.rect(l.x+ox,l.y+oy-150*l.scale,l.width,l.height+150*l.scale);behind.clip();
    const person=transition&&[room.id,transition.to.id].includes(r.id)?transitionTraveller(room,transition,r,p):null;
    placeStill(behind,boardStill(r,rooms,l,screen),l,dpr,ox,oy,{W:true,E:true,N:true,S:true});
    terrain(behind,r,person,screen,time,{offsetX:ox,offsetY:oy,rooms});
    // Neighbouring boards stay visible as continuing land under the sky's own
    // light haze, so the walkable board reads first.
    behind.globalAlpha=.2;behind.fillStyle=veil;behind.fillRect(l.x+ox,l.y+oy-150*l.scale,l.width,l.height+150*l.scale);behind.globalAlpha=1;
    behind.restore();
   }
   behind.restore();
   behind.save();behind.globalCompositeOperation='destination-in';const fog=behind.createLinearGradient(0,l.y-150*l.scale,0,l.y-36*l.scale);fog.addColorStop(0,'#0000');fog.addColorStop(.55,'#0007');fog.addColorStop(1,'#000');behind.fillStyle=fog;behind.fillRect(0,0,w,h);
   // In wide viewports the neighbouring boards end inside the screen: let them
   // dissolve into the distant land instead of stopping on a hard vertical cut.
   const x0=l.x-stride,x1=l.x+l.width+stride,band=72*l.scale;
   if(x0>-band||x1<w+band){const side=behind.createLinearGradient(x0,0,x1,0),f=band/(x1-x0);side.addColorStop(0,'#0000');side.addColorStop(f,'#000');side.addColorStop(1-f,'#000');side.addColorStop(1,'#0000');behind.fillStyle=side;behind.fillRect(0,0,w,h);}
   behind.restore();
   set.backSign=transition?'':sign;set.backTime=time;set.backClock=clock;
  }
  full(set.back);
 }
 for(const [r,weight] of front){const [ox,oy]=offset(r),shut={};
  // Edges the two boards of a slide share are left to the boards themselves.
  if(front.length>1){const o=front.find(([q])=>q!==r)[0];if(o.col<r.col)shut.W=true;if(o.col>r.col)shut.E=true;if(o.row<r.row)shut.N=true;if(o.row>r.row)shut.S=true;}
  // The feet and traveller still use board coordinates. Elevated art may
  // extend past its board edge until the actual viewport edge.
  // One picture carries the whole ground, so it gathers its body sooner than
  // the single objects on it: no sky shines through the land at the seam.
  ground.save();ground.globalAlpha=1-(1-solid(weight))**3;placeStill(ground,boardStill(r,rooms,l,screen),l,dpr,ox,oy,shut);ground.globalAlpha=solid(weight);
  ground.beginPath();ground.rect(0,-h,w,h+l.y+oy+l.height);ground.clip();
  const person=transition?transitionTraveller(room,transition,r,p):hero,arriving=transition&&r===transition.to;
  // The arriving board brings its own marks and small life with it, so
  // nothing appears all at once when the slide ends.
  terrain(ground,r,person,screen,time,{offsetX:ox,offsetY:oy,destination:r===room?destination:null,guides:true,labels:arriving?{arrival:1,target:null}:labels,rooms,marks:r===room?marks:[]});
  ground.restore();
 }
 full(set.front);
 const grade=(r,a)=>{c.save();c.globalAlpha=a;const image=gradeStill(r,l,w,h);c.drawImage(image,0,0);c.restore();};
 if(transition){if(p<1)grade(room,1-p);if(p>0)grade(transition.to,p);}else grade(room,1);
}
// Prepare a neighbouring board in small steps while the traveller is still on
// this one, so crossing into it never waits for its first drawing.
let workbench=null;
export function* warmFixedRoom(c,room,rooms,screen,landing,time){
 const l=fixedLayout(screen.w,screen.h),dpr=screen.dpr||1,set=layerSet(c);
 surroundingsLayer(room);yield;
 groundLayer(room,FIXED_SKIES[room.sky],seamTints(room,rooms));yield;
 boardStill(room,rooms,l,screen);yield;
 workbench??=canvasOf(1,1);const g=workbench.getContext('2d');
 for(const o of boardObjects(g,room,time,restPhase(l,dpr))){g.setTransform(dpr*l.scale,0,0,dpr*l.scale,l.x*dpr,l.y*dpr);g.imageSmoothingEnabled=false;o.paint();yield;}
 gradeStill(room,l,screen.w,screen.h);yield;
 skyStill(set,room,landing,l,screen,time);
}
const mixHex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');

// Both board clips paint portions of the same traveller at one world position,
// always solid: only the land fades in, never the half already across the edge.
export function transitionTraveller(from,transition,room,p){
 const a=transition.hero,b=transition.landing,to=transition.to;
 const x=from.col*15+a.px+(to.col*15+b.x-from.col*15-a.px)*p-room.col*15;
 const y=from.row*15+a.py+(to.row*15+b.y-from.row*15-a.py)*p-room.row*15;
 // The traveller keeps walking through the slide instead of gliding still.
 const walked=Math.hypot(to.col*15+b.x-from.col*15-a.px,to.row*15+b.y-from.row*15-a.py)*p;
 return {...a,x,y,px:x,py:y,moving:p>0&&p<1,stride:(a.stride||0)+walked*Math.PI/18};
}
