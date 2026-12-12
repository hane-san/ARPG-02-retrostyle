// Atlas-only plants: coloured silhouettes, broken light and quiet, seeded
// irregularity. No blur or extra solid feet; the older worlds keep their art.
const E=(c,x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
const P=(c,points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();};
const n=(s,i)=>{const v=Math.sin(s*91.7+i*127.1)*43758.5453;return v-Math.floor(v);};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function lobe(c,x,y,rx,ry,col,seed){
 const points=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=.88+n(seed,i)*.19;points.push([x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r]);}P(c,points,col);
}
export function drawLeafCluster(c,x,y,rx,ry,palette,seed=0){
 const [shade,leaf,light]=palette;
 lobe(c,x,y,rx,ry,shade,seed);
 lobe(c,x-rx*.12,y-ry*.16,rx*.88,ry*.8,leaf,seed+2);
 // Broken sprays of leaves catch the light on one side of the bough.
 const sun=mix(leaf,light,.45),half=mix(shade,leaf,.56);
 for(let i=0;i<4;i++){
  const px=x+rx*(-.56+n(seed,i+30)*.78),py=y+ry*(-.58+n(seed,i+50)*.68);
  const w=rx*(.13+n(seed,i+60)*.2),h=Math.max(1,ry*.12);
  P(c,[[px-w,py+h],[px-w*.7,py],[px,py-h],[px+w*.7,py-h],[px+w*.33,py],[px,py+h]],sun);
 }
 R(c,x-rx*.28,y-ry*.46,Math.max(2,rx*.15),1,light);
 R(c,x+rx*.34,y+ry*.23,Math.max(2,rx*.16),1,half);
}
export const atlasTreeKind=kind=>['orchard','willow','pine','cypress','rock'].includes(kind);
export function drawAtlasTreeFeet(c,d){
 const x=d.x*32,y=d.y*32,s=d.seed||0;
 if(d.kind==='rock'){
  const [g,l,,shade]=d.palette;E(c,x+17,y+28,16,4,'#394a451f');
  P(c,[[x+2,y+30],[x+3,y-6],[x+12,y-27-s*12],[x+26,y-11],[x+30,y+29]],mix(shade,g,.35));
  P(c,[[x+3,y-6],[x+12,y-27-s*12],[x+20,y-4],[x+15,y+24],[x+2,y+30]],mix(g,l,.24));
  R(c,x+8,y-7,4,2,mix(l,g,.4));R(c,x+17,y+15,6,1,mix(shade,g,.5));return;
 }
 const wood='#8a7860',lit='#b3a080',dark='#6b6851',lean=(n(s,1)-.5)*7,top=d.kind==='cypress'?-126:d.kind==='pine'?-132:-103;
 E(c,x+17,y+29,18,4.5,'#334b3a26');
 P(c,[[x+7,y+31],[x+11,y-29],[x+14+lean,y+top],[x+22+lean,y+top+7],[x+21,y-25],[x+27,y+31]],wood);
 P(c,[[x+9,y+29],[x+13,y-30],[x+16+lean,y+top+4],[x+18+lean,y+top+4],[x+16,y-25],[x+15,y+28]],lit);
 const tips=d.kind==='cypress'?[[4,-66],[28,-84]]:[[-18,-66],[38,-84]];
 for(const [dx,dy] of tips)P(c,[[x+14,y-32],[x+dx,y+dy+4],[x+dx,y+dy-4],[x+22,y-39]],wood);
 for(let i=0;i<4;i++)R(c,x+17+(i%2)*3,y-18+i*11,2,4,dark);
 P(c,[[x+11,y+24],[x+5,y+31],[x+14,y+29]],wood);P(c,[[x+22,y+25],[x+29,y+31],[x+19,y+29]],wood);
}
function crown(c,d){
 const x=d.x*32+16,y=d.y*32,s=d.seed||0,[g,l,,dark]=d.palette,p=[mix(dark,g,.22),g,mix(l,g,.2)];
 if(d.kind==='pine'){
  for(let j=0;j<4;j++){
   const cy=y-43-j*29+(n(s,j+50)-.5)*6,rx=(47-j*8)*(.93+n(s,j+60)*.14),tip=y-109-j*21,lean=(n(s,j)-.5)*10;
   P(c,[[x-rx,cy],[x-rx*.65,cy-16],[x-rx*.78,cy-14],[x+lean,tip],[x+rx*.65,cy-21],[x+rx*.5,cy-18],[x+rx,cy+2],[x+rx*.57,cy-1],[x+rx*.39,cy+5],[x+rx*.2,cy+2],[x-rx*.05,cy+6],[x-rx*.26,cy+2],[x-rx*.54,cy+8],[x-rx*.6,cy+2]],mix(p[0],p[1],j*.11));
   P(c,[[x+lean,tip+2],[x+rx*.28,cy-16],[x+rx*.07,cy-19],[x-rx*.28,cy+1],[x-rx*.33,cy-5],[x-rx*.83,cy-1],[x-rx*.55,cy-15]],mix(p[0],p[1],.62));
   for(let k=0;k<3;k++){
    const t=(k+1)/4,xx=x+lean*(1-t),yy=tip+(cy-tip)*t,span=rx*t;
    const dx=span*(.38+n(s,j*4+k+12)*.24),dy=4+n(s,j*4+k+28)*5;
    P(c,[[xx,yy-4],[xx+2,yy],[xx-dx*.7,yy+dy],[xx-dx*.68,yy+dy-2],[xx-dx*1.45,yy+dy+3],[xx-dx,yy+3]],mix(p[1],p[2],.12+k*.06));
    R(c,xx-dx,yy+dy,3,1,mix(p[1],p[2],.39));
   }
  }
 }else if(d.kind==='cypress'){
  const lean=(n(s,9)-.5)*12,shape=[[x-9,y-24],[x-20,y-43],[x-24,y-57],[x-22,y-61],[x-27,y-80],[x-25,y-100],[x-22,y-115],[x-23,y-123],[x-15+lean,y-153],[x-3+lean,y-183],[x+8+lean,y-166],[x+9+lean,y-156],[x+16,y-146],[x+20,y-126],[x+19,y-121],[x+26,y-100],[x+23,y-85],[x+25,y-65],[x+19,y-42],[x+9,y-24]];
  P(c,shape,p[0]);c.save();c.beginPath();shape.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.clip();
  lobe(c,x-5,y-104,24,74,p[1],s+30);
  for(let j=0;j<12;j++){
   const t=j/12,side=j%2?1:-1,span=7+Math.sin(t*Math.PI)*11;
   const xx=x+lean*t+side*(1+n(s,j+10)*7),yy=y-46-t*127+n(s,j)*6,tip=15+n(s,j+45)*12;
   P(c,[[xx,yy+6],[xx-side*2,yy-1],[xx+side*span*.45,yy-11],[xx+side*span*.43,yy-7],[xx+side*span,yy-tip],[xx+side*span*.82,yy-6],[xx+side*span*.4,yy+3]],side<0?mix(p[1],p[2],.18):mix(p[0],p[1],.69));
   if(side<0)R(c,xx+side*span*.6,yy-9,2,3,mix(p[1],p[2],.45));
  }
  c.restore();
 }else{
  const orchard=d.kind==='orchard';
  for(let j=0;j<5;j++){const dx=[-34,-12,25,-24,16][j],dy=[-91,-113,-94,-70,-70][j];drawLeafCluster(c,x+dx+(n(s,j)-.5)*8,y+dy,orchard?31:38,orchard?25:29,p,s+j*4);}
  if(!orchard)for(let j=0;j<8;j++){
   const xx=x-57+j*15+n(s,j+10)*6,yy=y-86+n(s,j+20)*14,len=21+n(s,j+30)*27,bend=n(s,j+40)*7-4;
   P(c,[[xx-3,yy],[xx+3,yy],[xx+bend+2,yy+len*.62],[xx+bend-2,yy+len],[xx+bend-4,yy+len+3],[xx+bend-1,yy+len*.48]],j%3?p[1]:p[0]);
   for(let k=1;k<4;k++){const by=yy+len*k*.2;P(c,[[xx+bend,by-4],[xx+bend+3,by-6],[xx+bend+1,by+1],[xx+bend-1,by+3]],mix(p[1],p[2],.35));}
  }
  if(orchard)for(let j=0;j<5;j++)R(c,x-36+n(s,j+15)*73,y-104+n(s,j+10)*32,2,3,j%2?'#c6b37c':'#b89470');
 }
}
export function atlasCanopyCovers(d,p){
 if(d.kind==='rock')return false;
 const dx=(p.x-d.x)*32,dy=(p.y-d.y)*32;
 const width=d.kind==='cypress'?34:d.kind==='pine'?50:83;
 return Math.abs(dx)<width+18&&dy<-16&&dy>(d.kind==='cypress'?-193:-180);
}
// Rasterize a crown once at the atlas textures' resolution. All drawing and
// masking stays in local pixels, including when two boards share a slide.
const crownSprites=new Map();
const crownWidth=160,crownHeight=190,resolution=2;
let maskedCrown;
function crownCanvas(){
 const canvas=document.createElement('canvas');
 canvas.width=crownWidth*resolution;canvas.height=crownHeight*resolution;
 return canvas;
}
function crownSprite(d){
 const key=[d.kind,d.seed,...d.palette].join('|');
 if(crownSprites.has(key))return crownSprites.get(key);
 const canvas=crownCanvas(),g=canvas.getContext('2d');
 g.scale(resolution,resolution);
 crown(g,{...d,x:(crownWidth/2-16)/32,y:crownHeight/32});
 crownSprites.set(key,canvas);
 if(crownSprites.size>32)crownSprites.delete(crownSprites.keys().next().value);
 return canvas;
}
export function drawAtlasTreeCanopy(c,d,people=[],guides=[]){
 const x=d.x*32+16-crownWidth/2,y=d.y*32-crownHeight,sprite=crownSprite(d);
 const openings=people.filter(p=>atlasCanopyCovers(d,p)).map(p=>({x:(p.x+.5)*32,y:(p.y+.5)*32-7,rx:22,ry:29}));
 for(const g of guides)if(g.x+g.rx>x&&g.x-g.rx<x+crownWidth&&g.y+g.ry>y&&g.y-g.ry<y+crownHeight)openings.push(g);
 if(!openings.length){c.drawImage(sprite,x,y,crownWidth,crownHeight);return;}
 maskedCrown??=crownCanvas();
 const g=maskedCrown.getContext('2d');
 g.save();g.clearRect(0,0,maskedCrown.width,maskedCrown.height);g.drawImage(sprite,0,0);
 g.scale(resolution,resolution);g.translate(-x,-y);g.globalCompositeOperation='destination-out';
 // Each band is one filled union. A traveller standing on an exit opens
 // the leaves once, with a translucent centre and a gradual falloff.
 for(let i=0;i<10;i++){
  const radius=1-i*.068;
  g.beginPath();
  for(const p of openings){g.moveTo(p.x+p.rx*radius,p.y);g.ellipse(p.x,p.y,p.rx*radius,p.ry*radius,0,0,Math.PI*2);g.closePath();}
  g.fillStyle=`rgba(0,0,0,${.04+i*.032})`;g.fill();
 }
 g.restore();c.drawImage(maskedCrown,x,y,crownWidth,crownHeight);
}

// The two authored waterside trees keep their original occupied columns and
// bench. Only this atlas rendition replaces their flat umbrella-like crowns.
export function drawWoodlandSite(c,s){
 if(!['west-lane','west-impression','west-dots'].includes(s.form))return false;
 const x=s.x*32,y=s.y*32,w=s.w*32,base=y+s.h*32;
 const palette=['#78936f','#bbc99c','#8cb0b0','#486c55'];
 for(const [i,xx] of [x+16,x+w-16].entries()){
  E(c,xx,base-6,23,6,'#405d4026');
  P(c,[[xx-10,base],[xx-8,y-38],[xx-4,y-63],[xx+4,y-65],[xx+8,y-36],[xx+10,base]],'#817c60');
  P(c,[[xx-8,base-4],[xx-5,y-35],[xx-1,y-60],[xx+1,y-60],[xx-1,base-3]],'#b1a47f');
  P(c,[[xx-4,y-30],[xx-26,y-58],[xx-25,y-66],[xx+3,y-37]],'#817c60');
  crown(c,{x:(xx-16)/32,y:(y+40)/32,kind:s.form==='west-lane'?'orchard':'willow',palette,seed:.23+i*.31});
 }
 E(c,x+w/2+3,base,47,5,'#50443426');
 for(const dx of [-34,28]){
  R(c,x+w/2+dx,base-31,6,31,'#796350');
  R(c,x+w/2+dx,base-14,2,14,'#ad926b');
 }
 R(c,x+w/2-42,base-33,84,8,'#ad916b');
 R(c,x+w/2-42,base-33,84,2,'#d7bd89');
 R(c,x+w/2-45,base-17,90,9,'#a68c6c');R(c,x+w/2-43,base-17,86,2,'#cbbb95');
 for(let i=0;i<4;i++)R(c,x+w/2-31+i*19,base-14,8,1,'#87795e');
 return true;
}
