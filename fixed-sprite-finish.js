// 2026-11-14 (producer: "update the buildings' art too"). The screen-switching
// journey reuses the pilgrimage's building drawings at a closer, steadier
// scale, where they read as flat pastel boxes. This finishing pass gives every
// building, house, piece of equipment and villager on a board what a
// hand-made tile set has: a contact shadow, a material-coloured contour and
// light from the upper left. People retain a stronger contour for legibility.
// Plain painted walls also gain faint weatherboards.
//
// The drawing itself is still painted straight onto the board, exactly as
// before (some drawings blend with the ground beneath them), so the contour is
// laid under it and the light over it. The source drawings are unchanged, and
// the connected world and older modes look as they did.
//
// Still drawings are measured once and cached (trimmed to what they cover). A
// drawing that moves (a windmill's sails, a turning wheel) is trimmed to all it
// sweeps through and redrawn fifteen times a second, body, contour and light
// together: their tips travel under half a pixel in between (2026-12-24).
const RES=2,LIMIT=48,DEFAULT_PADDING=Object.freeze({left:96,right:96,top:420,bottom:40});
// Atlas scenery uses material-coloured, narrower contours. People keep
// the stronger default finish so they remain clear against leaves and stone.
const FINISHES=Object.freeze({
 default:{width:.9,ink:'rgba(32,44,46,.6)',light:1,shadow:.2},
 foliage:{width:.55,ink:'rgba(49,78,57,.38)',light:.75,shadow:.16},
 stone:{width:.55,ink:'rgba(73,87,79,.42)',light:.7,shadow:.15},
 timber:{width:.65,ink:'rgba(79,70,58,.46)',light:.72,shadow:.16}
});
const BEAT=1000/15,SWEEP=24,LIVE_RES=1.5;
const cache=new Map();
let scratch=null,liveScratch=null,maskScratch=null,inkScratch=null;
function canvasOf(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c;}
// live: a canvas that is only ever copied from, never read back pixel by pixel.
function silhouette(box,draw,time,padding,res=RES,live=false){
 const W=Math.ceil((box.w+padding.left+padding.right)*res),H=Math.ceil((box.h+padding.top+padding.bottom)*res);
 let s=live?liveScratch:scratch;
 if(!s||s.width<W||s.height<H){s=canvasOf(Math.max(W,s?.width||0),Math.max(H,s?.height||0));if(live)liveScratch=s;else scratch=s;}
 const g=s.getContext('2d',{willReadFrequently:!live});g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 g.setTransform(res,0,0,res,-(box.x-padding.left)*res,-(box.y-padding.top)*res);draw(g,time);g.setTransform(1,0,0,1,0,0);
 return {g,W,H};
}
function bounds(g,W,H){
 const d=g.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>6){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 if(x1<0)return null;const m=6;return {sx:Math.max(0,x0-m),sy:Math.max(0,y0-m),sw:Math.min(W,x1+m+2)-Math.max(0,x0-m),sh:Math.min(H,y1+m+2)-Math.max(0,y0-m)};
}
function layers(e,draw,time){
 const {box,padding,res}=e,{g,W,H}=silhouette(box,draw,time,padding,res,e.crisp);
 const t=e.trim||(e.trim=bounds(g,W,H));if(!t){e.under=e.over=null;return;}
 const {sx,sy,sw,sh}=t;
 // A cast shadow or a translucent wash is not another solid part. Repeating
 // its alpha eight times used to turn faint rectangular shadows into slabs.
 // A turning drawing without any such part is its own mask: no pixel readback.
 let mask=g.canvas,mx=sx,my=sy;
 if(!e.crisp){
  if(!maskScratch||maskScratch.width<sw||maskScratch.height<sh)maskScratch=canvasOf(Math.max(sw,maskScratch?.width||0),Math.max(sh,maskScratch?.height||0));
  const m=maskScratch.getContext('2d',{willReadFrequently:true});m.clearRect(0,0,sw,sh);m.drawImage(g.canvas,sx,sy,sw,sh,0,0,sw,sh);
  const body=m.getImageData(0,0,sw,sh);for(let i=3;i<body.data.length;i+=4){const a=body.data[i];body.data[i]=a<=96?0:Math.round((a-96)*255/159);}m.putImageData(body,0,0);
  mask=maskScratch;mx=my=0;
 }
 // Under: only the body in material-coloured ink, spread by a board pixel.
 if(!inkScratch||inkScratch.width<sw||inkScratch.height<sh)inkScratch=canvasOf(Math.max(sw,inkScratch?.width||0),Math.max(sh,inkScratch?.height||0));
 const ink=inkScratch,k=ink.getContext('2d');k.globalCompositeOperation='source-over';k.clearRect(0,0,sw,sh);k.drawImage(mask,mx,my,sw,sh,0,0,sw,sh);k.globalCompositeOperation='source-in';k.fillStyle=e.finish.ink;k.fillRect(0,0,sw,sh);
 const under=e.under&&e.under.width===sw&&e.under.height===sh?e.under:canvasOf(sw,sh),u=under.getContext('2d');u.clearRect(0,0,sw,sh);
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]])u.drawImage(ink,0,0,sw,sh,dx*res*e.finish.width,dy*res*e.finish.width,sw,sh);
 // Over: the light, kept inside the silhouette.
 const over=e.over&&e.over.width===sw&&e.over.height===sh?e.over:canvasOf(sw,sh),o=over.getContext('2d');o.clearRect(0,0,sw,sh);
 o.save();o.globalAlpha=e.finish.light;o.translate(-sx,-sy);
 const foot=(padding.top+box.h)*res,top=Math.max(0,padding.top*res-box.h*res*1.6);
 const v=o.createLinearGradient(0,top,0,foot);v.addColorStop(0,'rgba(255,250,232,.16)');v.addColorStop(.55,'rgba(255,250,232,0)');v.addColorStop(.82,'rgba(30,42,44,.06)');v.addColorStop(1,'rgba(30,42,44,.2)');o.fillStyle=v;o.fillRect(sx,sy,sw,sh);
 const left=padding.left*res,right=(padding.left+box.w)*res,s=o.createLinearGradient(left,0,right,0);s.addColorStop(0,'rgba(255,250,232,.06)');s.addColorStop(.6,'rgba(30,42,44,0)');s.addColorStop(1,'rgba(30,42,44,.12)');o.fillStyle=s;o.fillRect(sx,sy,sw,sh);
 // Plain painted walls gain weatherboards: faint courses across the wall only.
 if(e.texture==='boards')for(let y=5;y<box.h-4;y+=6){o.fillStyle='rgba(40,56,58,.08)';o.fillRect(padding.left*res,(padding.top+y)*res,box.w*res,res*.8);o.fillStyle='rgba(255,252,238,.08)';o.fillRect(padding.left*res,(padding.top+y+1)*res,box.w*res,res*.6);}
 o.restore();o.globalCompositeOperation='destination-in';o.drawImage(mask,mx,my,sw,sh,0,0,sw,sh);o.globalCompositeOperation='source-over';
 e.under=under;e.over=over;
}
function moves(box,draw,padding){
 // Compare two moments once: a drawing that changes with time stays live.
 const a=silhouette(box,draw,0,padding),da=a.g.getImageData(0,0,a.W,a.H).data.slice();
 const b=silhouette(box,draw,2345,padding),db=b.g.getImageData(0,0,b.W,b.H).data;
 for(let i=3;i<da.length;i+=16)if(Math.abs(da[i]-db[i])>8||Math.abs(da[i-3]-db[i-3])>12)return true;
 return false;
}
// A broad faint patch (a cast shadow), as opposed to a soft drawn edge.
function hasWash(g,W,H){
 const d=g.getImageData(0,0,W,H).data,faint=(x,y)=>{const a=d[(y*W+x)*4+3];return a>8&&a<=96;};
 for(let y=4;y<H-4;y+=3)for(let x=4;x<W-4;x+=3)if(faint(x,y)&&faint(x-4,y)&&faint(x+4,y)&&faint(x,y-2)&&faint(x,y+2))return true;
 return false;
}
// The union of everything a turning drawing covers over half a minute, longer
// than the slowest quarter turn of the sails.
function sweep(e,draw){
 let all=null;e.crisp=true;
 for(let i=0;i<SWEEP;i++){
  const {g,W,H}=silhouette(e.box,draw,i*1307,e.padding,e.res),b=bounds(g,W,H);if(i%8===0&&hasWash(g,W,H))e.crisp=false;if(!b)continue;
  if(!all){all=b;continue;}
  const x=Math.min(all.sx,b.sx),y=Math.min(all.sy,b.sy);
  all={sx:x,sy:y,sw:Math.max(all.sx+all.sw,b.sx+b.sw)-x,sh:Math.max(all.sy+all.sh,b.sy+b.sh)-y};
 }
 return all;
}
// box: the object's footprint on the board in board pixels {x,y,w,h}.
export function drawFinished(c,key,box,draw,time,{texture=null,shadow=true,finish='default',padding=DEFAULT_PADDING}={}){
 if(typeof document==='undefined'){draw(c,time);return;}
 const material=FINISHES[finish]||FINISHES.default;
 let e=cache.get(key);
 if(!e||e.finish!==material||e.box.w!==box.w||e.box.h!==box.h||e.box.x!==box.x||e.box.y!==box.y||Object.keys(DEFAULT_PADDING).some(k=>e.padding[k]!==padding[k])){e={box:{...box},padding:{...padding},finish:material,texture,animated:moves(box,draw,padding),res:RES,crisp:false,trim:null,under:null,over:null,ready:false,beat:null};if(e.animated){e.res=LIVE_RES;e.trim=sweep(e,draw);}}
 cache.delete(key);cache.set(key,e);
 while(cache.size>LIMIT)cache.delete(cache.keys().next().value);
 if(e.animated){const beat=Math.floor(time/BEAT);time=beat*BEAT;if(e.beat!==beat){layers(e,draw,time);e.beat=beat;}}else if(!e.ready){layers(e,draw,time);e.ready=true;}
 const place=img=>{if(img)c.drawImage(img,box.x-e.padding.left+e.trim.sx/e.res,box.y-e.padding.top+e.trim.sy/e.res,img.width/e.res,img.height/e.res);};
 // A soft contact shadow, a little to the lower right of the footprint.
 // Given the object's real feet, each foot casts its own shadow, so a slim
 // pole or a pair of piers does not sit on one wide dark plate (2026-12-06).
 if(Array.isArray(shadow)){c.save();c.fillStyle=`rgba(28,40,38,${e.finish.shadow})`;c.beginPath();for(const f of shadow){const cx=f.x+f.w/2+4,cy=f.y+f.h-3;c.moveTo(cx+f.w/2+6,cy);c.ellipse(cx,cy,f.w/2+6,Math.min(13,5+f.h*.1),0,0,Math.PI*2);}c.fill();c.restore();}
 else if(shadow){c.save();c.fillStyle=`rgba(28,40,38,${e.finish.shadow})`;c.beginPath();c.ellipse(box.x+box.w/2+5,box.y+box.h-3,box.w/2+9,Math.min(16,6+box.h*.12),0,0,Math.PI*2);c.fill();c.restore();}
 place(e.under);draw(c,time);place(e.over);
}
