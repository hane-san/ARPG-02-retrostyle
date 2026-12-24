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
// 2026-12-24: every finished drawing is also kept as one picture at the
// screen's own pixels, on the board's own pixel phase, so an unmoving house
// costs one image copy per frame instead of its whole drawing, contour and
// light. A drawing that moves (a windmill's sails, a turning wheel) renews only
// the rectangle its moving parts sweep, fifteen times a second. The picture is
// the same as painting shadow, contour, drawing and light in turn.
const RES=2,LIMIT=176,BUDGET=36e6,TICK=1000/15,DEFAULT_PADDING=Object.freeze({left:96,right:96,top:420,bottom:40});
// Atlas scenery uses material-coloured, narrower contours. People keep
// the stronger default finish so they remain clear against leaves and stone.
const FINISHES=Object.freeze({
 default:{width:.9,ink:'rgba(32,44,46,.6)',light:1,shadow:.2},
 foliage:{width:.55,ink:'rgba(49,78,57,.38)',light:.75,shadow:.16},
 stone:{width:.55,ink:'rgba(73,87,79,.42)',light:.7,shadow:.15},
 timber:{width:.65,ink:'rgba(79,70,58,.46)',light:.72,shadow:.16}
});
const cache=new Map();
let probe=null,scratch=null;
function canvasOf(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c;}
const sizedScratch=(old,w,h)=>old&&old.width>=w&&old.height>=h?old:canvasOf(Math.max(w,old?.width||0),Math.max(h,old?.height||0));
// What the drawing covers, and which part of that moves, in board pixels. A
// half-size probe at several moments is enough to find both.
const MOMENTS=[0,2345,211],TURN=[37,907,5003,7919,12007,16013,19013,23011,27011,31013];
function measure(box,draw,padding){
 const K=.5,ox=box.x-padding.left,oy=box.y-padding.top,W=Math.ceil((box.w+padding.left+padding.right)*K),H=Math.ceil((box.h+padding.top+padding.bottom)*K);
 probe=sizedScratch(probe,W,H);const g=probe.getContext('2d',{willReadFrequently:true});
 const at=time=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.setTransform(K,0,0,K,-ox*K,-oy*K);draw(g,time);g.setTransform(1,0,0,1,0,0);return g.getImageData(0,0,W,H).data;};
 const whole=[W,H,-1,-1],moving=[W,H,-1,-1],grow=(r,x,y)=>{if(x<r[0])r[0]=x;if(x>r[2])r[2]=x;if(y<r[1])r[1]=y;if(y>r[3])r[3]=y;};
 let first=null;const scan=time=>{const d=at(time);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){if(d[i+3]>2)grow(whole,x,y);if(first&&(Math.abs(d[i+3]-first[i+3])>8||d[i+3]>8&&(Math.abs(d[i]-first[i])>10||Math.abs(d[i+1]-first[i+1])>10||Math.abs(d[i+2]-first[i+2])>10)))grow(moving,x,y);}first??=d.slice();};
 MOMENTS.forEach(scan);if(moving[2]>=0)TURN.forEach(scan);
 const rect=(r,m)=>r[2]<0?null:{x0:Math.max(ox,ox+r[0]/K-m),y0:Math.max(oy,oy+r[1]/K-m),x1:Math.min(ox+W/K,ox+(r[2]+1)/K+m),y1:Math.min(oy+H/K,oy+(r[3]+1)/K+m)};
 return {whole:rect(whole,5),moving:rect(moving,5)};
}
// The body's outline in material-coloured ink: eight copies spread by a little
// over a pixel, laid over each other. Only the rim is worked out; inside the
// solid drawing all eight copies meet, which is one constant shade.
let solidA=new Uint8Array(0),near=new Uint8Array(0);
function outline(body,rw,rh,ink,reach){
 // Alpha alone, with an empty border of two pixels all round.
 const W=rw+4,n=W*(rh+4),a=body.data,out=new ImageData(rw,rh),o=out.data,[r,g,b,strength]=ink.match(/[\d.]+/g).map(Number),q=strength/255;
 if(solidA.length<n){solidA=new Uint8Array(n);near=new Uint8Array(n);}else{solidA.fill(0,0,n);near.fill(0,0,n);}
 const A=solidA,N=near;
 for(let y=0,i=3,j=2*W+2;y<rh;y++,j+=4)for(let x=0;x<rw;x++,i+=4,j++){const v=a[i];if(v){A[j]=v;N[j-2]=N[j-1]=N[j]=N[j+1]=N[j+2]=1;}}
 // The spread lies between one and two pixels: p of the farther, m of the nearer.
 const p=reach-1,m=1-p,V=2*W,inner=Math.round((1-(1-strength)**8)*255);
 for(let y=0,j=V+2,k=0;y<rh;y++,j+=4)for(let x=0;x<rw;x++,j++,k+=4){
  if(!(N[j]|N[j-W]|N[j+W]|N[j-V]|N[j+V]))continue;
  if(A[j]===255&&(A[j-1]&A[j+1]&A[j-W-1]&A[j-W]&A[j-W+1]&A[j+W-1]&A[j+W]&A[j+W+1])===255){o[k]=r;o[k+1]=g;o[k+2]=b;o[k+3]=inner;continue;}
  const l0=A[j-1]*m+A[j-2]*p,r0=A[j+1]*m+A[j+2]*p;
  const u1=j-W,u2=j-V,d1=j+W,d2=j+V;
  const up=A[u1]*m+A[u2]*p,down=A[d1]*m+A[d2]*p;
  const ul=(A[u1-1]*m+A[u1-2]*p)*m+(A[u2-1]*m+A[u2-2]*p)*p,ur=(A[u1+1]*m+A[u1+2]*p)*m+(A[u2+1]*m+A[u2+2]*p)*p;
  const dl=(A[d1-1]*m+A[d1-2]*p)*m+(A[d2-1]*m+A[d2-2]*p)*p,dr=(A[d1+1]*m+A[d1+2]*p)*m+(A[d2+1]*m+A[d2+2]*p)*p;
  const clear=(1-l0*q)*(1-r0*q)*(1-up*q)*(1-down*q)*(1-ul*q)*(1-ur*q)*(1-dl*q)*(1-dr*q);
  if(clear<.998){o[k]=r;o[k+1]=g;o[k+2]=b;o[k+3]=(1-clear)*255+.5;}
 }
 return out;
}
// The light over a rectangle of the drawing, before it is kept to the body.
function lightField(e,rx,ry,rw,rh){
 const {box,padding}=e,image=canvasOf(rw,rh),o=image.getContext('2d',{willReadFrequently:true});o.globalAlpha=e.finish.light;o.translate(-rx,-ry);
 const foot=(padding.top+box.h)*RES,top=Math.max(0,padding.top*RES-box.h*RES*1.6);
 const v=o.createLinearGradient(0,top,0,foot);v.addColorStop(0,'rgba(255,250,232,.16)');v.addColorStop(.55,'rgba(255,250,232,0)');v.addColorStop(.82,'rgba(30,42,44,.06)');v.addColorStop(1,'rgba(30,42,44,.2)');o.fillStyle=v;o.fillRect(rx,ry,rw,rh);
 const left=padding.left*RES,right=(padding.left+box.w)*RES,s=o.createLinearGradient(left,0,right,0);s.addColorStop(0,'rgba(255,250,232,.06)');s.addColorStop(.6,'rgba(30,42,44,0)');s.addColorStop(1,'rgba(30,42,44,.12)');o.fillStyle=s;o.fillRect(rx,ry,rw,rh);
 // Plain painted walls gain weatherboards: faint courses across the wall only.
 if(e.texture==='boards')for(let y=5;y<box.h-4;y+=6){o.fillStyle='rgba(40,56,58,.08)';o.fillRect(padding.left*RES,(padding.top+y)*RES,box.w*RES,RES*.8);o.fillStyle='rgba(255,252,238,.08)';o.fillRect(padding.left*RES,(padding.top+y+1)*RES,box.w*RES,RES*.6);}
 return image;
}
// The contour and the light, at RES pixels per board pixel, of a rectangle of
// the drawing (in those pixels): all of it, or what the moving parts sweep.
function layers(e,draw,time,{x:rx,y:ry,w:rw,h:rh},into={}){
 const {box,padding}=e;
 scratch=sizedScratch(scratch,rw,rh);
 const g=scratch.getContext('2d',{willReadFrequently:true});g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(0,0,rw,rh);g.clip();g.clearRect(0,0,rw,rh);
 g.setTransform(RES,0,0,RES,-(box.x-padding.left)*RES-rx,-(box.y-padding.top)*RES-ry);draw(g,time);g.restore();
 // A cast shadow or a translucent wash is not another solid part. Repeating
 // its alpha eight times used to turn faint rectangular shadows into slabs.
 const body=g.getImageData(0,0,rw,rh);for(let i=3;i<body.data.length;i+=4){const a=body.data[i];if(a!==255)body.data[i]=a<=96?0:Math.round((a-96)*255/159);}
 const soft={willReadFrequently:true},under=into.under||canvasOf(rw,rh),over=into.over||canvasOf(rw,rh),light=into.light||lightField(e,rx,ry,rw,rh);
 under.getContext('2d',soft).putImageData(outline(body,rw,rh,e.finish.ink,RES*e.finish.width),0,0);
 // Over: the light, kept inside the silhouette.
 const o=over.getContext('2d',soft);o.putImageData(body,0,0);o.globalCompositeOperation='source-in';o.drawImage(light,0,0);o.globalCompositeOperation='source-over';
 return {under,over,light,x:rx,y:ry,w:rw,h:rh};
}
// A soft contact shadow, a little to the lower right of the footprint.
// Given the object's real feet, each foot casts its own shadow, so a slim
// pole or a pair of piers does not sit on one wide dark plate (2026-12-06).
function contact(c,e){
 const {box,shadow}=e;if(!shadow)return;
 c.save();c.fillStyle=`rgba(28,40,38,${e.finish.shadow})`;c.beginPath();
 if(Array.isArray(shadow))for(const f of shadow){const cx=f.x+f.w/2+4,cy=f.y+f.h-3;c.moveTo(cx+f.w/2+6,cy);c.ellipse(cx,cy,f.w/2+6,Math.min(13,5+f.h*.1),0,0,Math.PI*2);}
 else c.ellipse(box.x+box.w/2+5,box.y+box.h-3,box.w/2+9,Math.min(16,6+box.h*.12),0,0,Math.PI*2);
 c.fill();c.restore();
}
function paintAll(c,e,draw,time,l){
 const place=img=>c.drawImage(img,0,0,l.w,l.h,e.box.x-e.padding.left+l.x/RES,e.box.y-e.padding.top+l.y/RES,l.w/RES,l.h/RES);
 contact(c,e);place(l.under);draw(c,time);place(l.over);
}
// The finished picture at the board's scale and pixel phase. Where parts move,
// the picture stays open and a small patch of its own is laid into it.
function picture(e,draw,time,k,phase){
 const {box,padding,trim,moving:m}=e,x0=box.x-padding.left+trim.x/RES,y0=box.y-padding.top+trim.y/RES;
 const lo=[Math.min(x0,box.x-14),Math.min(y0,box.y)],hi=[Math.max(x0+trim.w/RES,box.x+box.w+16),Math.max(y0+trim.h/RES,box.y+box.h+16)];
 const X=Math.floor(lo[0]*k.a+phase.x)-1,Y=Math.floor(lo[1]*k.d+phase.y)-1,W=Math.ceil(hi[0]*k.a+phase.x)+1-X,H=Math.ceil(hi[1]*k.d+phase.y)+1-Y;
 const f={image:canvasOf(W,H),X,Y,a:k.a,d:k.d,px:phase.x,py:phase.y,smooth:k.smooth,patch:null},g=f.image.getContext('2d');
 const ready=(g,X,Y)=>{g.setTransform(f.a,0,0,f.d,f.px-X,f.py-Y);g.imageSmoothingEnabled=f.smooth;};
 ready(g,X,Y);paintAll(g,e,draw,time,layers(e,draw,time,trim));
 if(m){
  const x=Math.floor(m.x0*f.a+f.px),y=Math.floor(m.y0*f.d+f.py),w=Math.ceil(m.x1*f.a+f.px)-x,h=Math.ceil(m.y1*f.d+f.py)-y,image=canvasOf(w,h),q=image.getContext('2d',{willReadFrequently:true}),ox=(box.x-padding.left)*RES,oy=(box.y-padding.top)*RES;
  // Two board pixels more around it, so its rim samples the same neighbours.
  const px=Math.max(trim.x,Math.floor((m.x0-2)*RES-ox)),py=Math.max(trim.y,Math.floor((m.y0-2)*RES-oy)),part={x:px,y:py,w:Math.min(trim.x+trim.w,Math.ceil((m.x1+2)*RES-ox))-px,h:Math.min(trim.y+trim.h,Math.ceil((m.y1+2)*RES-oy))-py};
  f.patch={image,x,y,layers:{},turn(time){this.layers=layers(e,draw,time,part,this.layers);q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,w,h);ready(q,x,y);paintAll(q,e,draw,time,this.layers);}};
  f.patch.turn(time);g.setTransform(1,0,0,1,0,0);g.clearRect(x-X,y-Y,w,h);
 }
 return f;
}
// Safari keeps the memory of a dropped canvas until it is made empty.
let held=0;
const canvases=f=>f?[f.image,f.patch?.image,...Object.values(f.patch?.layers||{})].filter(v=>v?.getContext):[],bytes=f=>canvases(f).reduce((n,v)=>n+v.width*v.height*4,0);
function emptyPicture(f){held-=bytes(f);for(const v of canvases(f))v.width=v.height=0;}
const sameShadow=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((f,i)=>f.x===b[i].x&&f.y===b[i].y&&f.w===b[i].w&&f.h===b[i].h);
// box: the object's footprint on the board in board pixels {x,y,w,h}.
// phase: the board's sub-pixel origin at rest, shared by everything on it, so
// a sliding board moves by whole pixels and never re-renders its pictures.
export function drawFinished(c,key,box,draw,time,{texture=null,shadow=true,finish='default',padding=DEFAULT_PADDING,phase=null}={}){
 if(typeof document==='undefined'){draw(c,time);return;}
 const material=FINISHES[finish]||FINISHES.default,k=c.getTransform();k.smooth=c.imageSmoothingEnabled;
 let e=cache.get(key);
 if(!e||e.finish!==material||e.box.w!==box.w||e.box.h!==box.h||e.box.x!==box.x||e.box.y!==box.y||!sameShadow(e.shadow,shadow)||Object.keys(DEFAULT_PADDING).some(k=>e.padding[k]!==padding[k])){
  e={box:{...box},padding:{...padding},finish:material,texture,shadow,moving:null,trim:null,flat:null,time};
  const {whole,moving}=measure(box,draw,padding);e.moving=moving;
  if(whole){const ox=(box.x-padding.left)*RES,oy=(box.y-padding.top)*RES,x=Math.max(0,Math.floor(whole.x0*RES-ox)),y=Math.max(0,Math.floor(whole.y0*RES-oy));e.trim={x,y,w:Math.max(1,Math.ceil(whole.x1*RES-ox)-x),h:Math.max(1,Math.ceil(whole.y1*RES-oy)-y)};}
 }
 cache.delete(key);cache.set(key,e);
 while(cache.size>LIMIT||held>BUDGET&&cache.size>1){const [old,v]=cache.entries().next().value;emptyPicture(v.flat);cache.delete(old);}
 if(!e.trim){contact(c,e);draw(c,time);return;}
 if(k.b||k.c||!(k.a>0&&k.d>0)){paintAll(c,e,draw,time,layers(e,draw,time,e.trim));return;}
 const p=phase||{x:k.e-Math.floor(k.e),y:k.f-Math.floor(k.f)},f=e.flat;
 if(!f||f.a!==k.a||f.d!==k.d||Math.abs(f.px-p.x)>1e-3||Math.abs(f.py-p.y)>1e-3||f.smooth!==k.smooth){emptyPicture(f);e.flat=picture(e,draw,time,k,p);e.time=time;held+=bytes(e.flat);}
 else if(f.patch&&Math.abs(time-e.time)>=TICK){f.patch.turn(time);e.time=time;}
 const {image,X,Y,patch}=e.flat,dx=Math.round(k.e-p.x),dy=Math.round(k.f-p.y);
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(image,dx+X,dy+Y);if(patch)c.drawImage(patch.image,dx+patch.x,dy+patch.y);c.restore();
}
export const releaseFinished=()=>{for(const e of cache.values())emptyPicture(e.flat);cache.clear();};
