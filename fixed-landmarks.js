// Authored sightlines in the existing atlas; no discovery flags or route state.
// Coordinates/bearings are map north-up. A southern valley is drawn on the
// board's lower edge, never relocated into the northern sky.
import {drawAtlasMill} from './fixed-mill-art.js';
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
const P=(c,p,col)=>{c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const L=(c,x,y,X,Y,col,width=1)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
export const GLASS_ROOF=Object.freeze([[0,0],[.46,-.28],[1,0]]);
export const SNOW_PROFILE=Object.freeze([[0,0],[.24,-.72],[.43,-.26],[.62,-.42],[.76,-1],[1,0]]);
export const LANDMARK_ROUTES=[
 ['watershed-wheel','empty-basin','glass-reflection','wet-stairs','wet-temple','glass-court','terraced-fields'],
 ['watershed-wheel','flour-bags','white-flower-road','cairn-turn','mountain-sill','glacier-rest'],
 ['watershed-wheel','canal-bend','glass-reflection','empty-basin','glass-reflection','wet-stairs','dry-stairs','wet-stairs','wet-temple','dry-temple','salt-boats']
];
export function landmarkSightline(id,hero){
 if(id==='glass-reflection')return {glass:'peek',bearing:'N',distance:3};
 if(id==='glass-court')return {glass:'arrival',bearing:'N',distance:0};
 if(id==='terraced-fields')return {glass:'valley',bearing:'S',distance:1};
 if(id==='flour-bags')return {snow:'far',bearing:'E',distance:4};
 if(id==='white-flower-road')return {snow:hero?.py<=4?'reveal':'hidden',bearing:'E',distance:3};
 if(id==='cairn-turn')return {snow:'near',bearing:'E',distance:2};
 if(id==='mountain-sill')return {snow:'near',bearing:'E',distance:1};
 if(id==='glacier-rest')return {snow:'arrival',mill:'far',bearing:'W',distance:4};
 return {};
}
// One six-pane roof, offset peak, and short vent on its eastern slope, at
// every distance including the full-sized original greenhouse.
export function drawGlassRoof(c,x,y,w,haze=0){
 c.save();c.translate(x,y);c.globalAlpha*=1-haze;
 P(c,GLASS_ROOF.map(([a,b])=>[a*w,b*w]),'#9bc8cc');
 for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6;P(c,[[a*w,0],[.46*w,-.28*w],[b*w,0]],i%2?'#c8e4d8aa':'#eff2d288');}
 for(let i=0;i<=6;i++)L(c,i*w/6,0,.46*w,-.28*w,'#607f7c',Math.max(1,w*.009));
 L(c,0,0,.46*w,-.28*w,'#e1d8b4',Math.max(1,w*.018));L(c,.46*w,-.28*w,w,0,'#e1d8b4',Math.max(1,w*.018));
 R(c,w*.67,-w*.19,w*.07,w*.09,'#668985');R(c,w*.655,-w*.21,w*.1,w*.025,'#e1d8b4');
 c.restore();
}
function mountains(c,x,y,w,h){
 P(c,SNOW_PROFILE.map(([a,b])=>[x+a*w,y+b*h]),'#738f9e');
 P(c,[[x+.12*w,y-.36*h],[x+.24*w,y-.72*h],[x+.35*w,y-.46*h],[x+.27*w,y-.49*h],[x+.23*w,y-.44*h]],'#e5eee5');
 P(c,[[x+.64*w,y-.56*h],[x+.76*w,y-h],[x+.89*w,y-.46*h],[x+.78*w,y-.65*h],[x+.73*w,y-.61*h]],'#f1f0df');
 L(c,x+.43*w,y-.26*h,x+.62*w,y-.42*h,'#a9bdc1',2);
}
// Invoked inside the existing panorama callback, before the middle hills.
export function drawJourneyLandmarks(c,room,w,l,feet,time){
 const v=landmarkSightline(room.id,room.viewpoint),s=l.scale;
 if(v.glass==='peek'){
  const rw=90*s,x=w*.48-rw/2,y=feet-9*s;
  drawGlassRoof(c,x,y,rw,.14);
  // Near orchard shoulder hides the body and most of the eaves.
  P(c,[[x-30*s,feet+12*s],[x-14*s,y-2*s],[x+rw*.24,y-9*s],[x+rw,y-3*s],[x+rw+30*s,feet+12*s]],'#849d8b');
 }
 if(v.snow&&v.snow!=='hidden'){
  const size=(v.snow==='far'?110:v.snow==='reveal'?133:v.snow==='arrival'?205:168)*s;
  c.save();if(room.id==='white-flower-road')c.globalAlpha*=Math.max(0,Math.min(1,(5-(room.viewpoint?.py??11))/2));
  mountains(c,w*.71-size*.45,feet+8*s,size,(v.snow==='far'?60:92)*s);c.restore();
 }
 if(room.id==='white-flower-road'){
  // One real foreground shoulder: below the upper-tip detour it occludes
  // the peaks entirely. Above it the same eastern saddle comes back.
  P(c,[[w*.42,feet+18*s],[w*.51,feet-3*s],[w*.62,feet-15*s],[w*.71,feet-32*s],[w*.79,feet-29*s],[w*.88,feet-17*s],[w,feet+18*s]],'#8c9f98');
 }

}
// A westward hill is in front of the middle ridge. Painting both hill and
// mill together here keeps the tiny sails attached to their real footing.
export function drawHomewardMill(c,room,w,l,midBase,time){
 if(room.id!=='glacier-rest')return;
 const s=l.scale,x=w*.15,y=midBase+4*s;
 c.save();c.translate(x,y);c.scale(s*.25,s*.25);
 P(c,[[-120,100],[-64,30],[0,-4],[70,7],[140,42],[240,100]],'#98aa88');
 drawAtlasMill(c,{x:0,y:-4,w:5,h:4,chapter:13,form:'west-windmill'},time);c.restore();
}
// Valley under the south-east lip of the northern terrace; keep it outside
// floor cells and under the real rock edge, behind equipment and the hero.
export function drawJourneyGround(c,room,time,active=false){
 if(room.id==='terraced-fields'&&active){
  c.save();c.beginPath();let any=false;
  for(let y=11;y<15;y++)for(let x=10;x<15;x++)if(room.tileAt(x,y)===' '){c.rect(x*32,y*32,32,32);any=true;}
  if(any){c.clip();P(c,[[320,352],[480,352],[480,480],[320,480]],'#71928c');
   P(c,[[320,360],[390,398],[480,380],[480,480],[320,480]],'#9eb3a0');
   R(c,363,432,65,17,'#84a8a1');drawGlassRoof(c,363,432,65,.08);
   L(c,352,457,438,451,'#b6cfbf',2);}
  c.restore();
  // A lit stone lip and its dark face make the overlook a drop, not floor.
  for(let y=11;y<15;y++)for(let x=10;x<15;x++)if(room.tileAt(x,y)===' '){
   if(room.walkable(x,y-1)){R(c,x*32,y*32,32,9,'#596f67');R(c,x*32,y*32,32,2,'#d2d3ad');}
   if(room.walkable(x-1,y)){R(c,x*32,y*32,6,32,'#596f67');R(c,x*32,y*32,2,32,'#bfc9a6');}
  }
 }
 if(room.id==='glass-reflection'){
  // Reflected roof clipped to physical water, never a false traversable lane.
  c.save();c.beginPath();for(let y=2;y<9;y++)for(let x=0;x<15;x++)if(room.tileAt(x,y)==='w')c.rect(x*32,y*32,32,32);c.clip();c.globalAlpha*=.74;c.translate(0,107);c.scale(1,-.88);drawGlassRoof(c,322,0,60);c.restore();
 }
 if(!WATER_STUDIES.has(room.id))return;
 for(let y=0;y<15;y++)for(let x=0;x<15;x++){
  const t=room.tileAt(x,y);if(t!=='w'&&t!=='d')continue;
  const X=x*32,Y=y*32;
  // A single trough even around a bend. Stepping stones sit in the
  // water. Only exposed banks carry a lip and the old three level marks.
  for(const side of [-1,1]){
   const next=room.tileAt(x+side,y);
   if(next===t||(t==='w'&&next==='k'))continue;
   const xx=X+(side<0?1:29);
   R(c,xx,Y,2,32,'#63766ce0');R(c,xx+side,Y,1,32,'#e4dbb8');
   if((y+x)%3===0)for(let i=0;i<3;i++)R(c,xx-1,Y+8+i*6,4,1.5,'#eee3bf');
  }
  if(t==='w'){
   // Offset drifting glints by channel, fading out before each wraps.
   const phase=((time/180+x*19+y*13)%32)/32;
   const xx=X+11+5*Math.sin(x*4+y*12),yy=Y+2+phase*26;
   c.save();c.globalAlpha*=Math.sin(phase*Math.PI);
   L(c,xx,yy,xx+5,yy+1.7,'#deefe3',1.5);
   L(c,xx+5,yy+1.7,xx+12,yy-.5,'#deefe3',1.5);
   c.restore();
  }
 }
 // Repeated open, shallow basin motif beside an existing seven-step landing.
 // Only painted on floor so it never claims to block the walking route.
 const p=room.stairs?.find(([x,y])=>room.walkable(x,y))||(room.id==='watershed-wheel'?[7,10]:null);
 if(p){
  const x=p[0]*32,y=p[1]*32;
  c.save();c.translate(x,y);
  P(c,[[3,10],[7,6],[25,6],[29,10],[29,21],[25,25],[7,25],[3,21]],'#677d75');
  P(c,[[3,10],[7,5],[25,5],[29,10],[29,17],[25,21],[7,21],[3,17]],'#dad2ae');
  P(c,[[6,10],[9,8],[23,8],[26,10],[26,16],[23,18],[9,18],[6,16]],room.dry?'#ab9c80':'#83b9b6');
  R(c,9,11,12,1.5,room.dry?'#d1c6aa':'#d2efda');
  for(let i=0;i<3;i++)R(c,7+i*8,5,2,4,'#788776');
  c.restore();
 }
 if(room.id==='salt-boats'){for(let y=7;y<13;y++)if(room.walkable(10,y)){R(c,323,y*32,22,32,'#c0b69c');L(c,324,y*32,324,y*32+32,'#8f8b77',2);L(c,344,y*32,344,y*32+32,'#e2dac1',2);}}
 if(room.id==='salt-boats')for(let i=0;i<3;i++){const X=220+i*14;L(c,X,310,X+10,350,'#826e52',5);L(c,X-1,310,X+9,350,'#d5bc8e',2);}
}
const WATER_STUDIES=new Set(['watershed-wheel','canal-bend','glass-reflection','wet-stairs','wet-temple','empty-basin','dry-stairs','dry-temple','salt-boats']);
// Sources follow actual water / dry channels and exposed ridge lines. IDs are
// stable across board changes; the director still caps events at two sources.
export function fixedAmbientSources(rooms){
 return rooms.flatMap(r=>{
  const kind=r.dry?'stone':r.quiet?'echo':r.land==='forest'?'wood':r.land==='ridge'?'wind':r.water?'drip':null;
  if(!kind)return [];
  let points=[];
  if(r.water&&!r.quiet&&r.land!=='forest'&&r.land!=='ridge'){
   for(let y=0;y<15;y+=3)for(let x=0;x<15;x++)if(['w','d'].includes(r.tileAt(x,y)))points.push([x,y]);
  }else if(kind==='wind')points=[[3,5],[8,5],[12,7]];
  if(!points.length)points=[[9,7]];
  return points.map(([x,y],i)=>({id:'fixed-ambient-'+r.id+'-'+i,kind,x:r.col*15+x,y:r.row*15+y}));
 });
}
// Interpolate across the same shared edge used by the visual slide. Water or
// wind stays spatial through the crossing rather than switching off for 560ms.
export function fixedListeningPosition(state){
 const at=(r,p)=>({x:r.col*15+p.x,y:r.row*15+p.y});
 if(!state.transition)return at(state.room,{x:state.hero.px,y:state.hero.py});
 const t=state.transition,a=at(t.from,t.hero),b=at(t.to,t.landing),u=Math.max(0,Math.min(1,t.elapsed/t.duration));
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
}
