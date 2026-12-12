// A small atlas-only material pass (#142). Existing footprints, bowls, columns,
// steps and building roles stay in place; no new symbols or collision data.
import {fixedSource} from './fixed-journey-data.js';
import {drawPilgrimPlay} from './pilgrimage-play.js';
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
const L=(c,x,y,X,Y,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
const P=(c,p,col)=>{c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const STONE=Object.freeze({finish:'stone',kind:'court'}),WHEEL=Object.freeze({finish:'stone',kind:'wheel'});
const HOUSE=(palette,ink)=>Object.freeze({finish:'timber',building:Object.freeze({palette:Object.freeze(palette),ink})});
const styles=Object.freeze({
 'watershed-wheel':WHEEL,'wet-temple':STONE,'dry-temple':STONE,
 'lantern-inn':HOUSE({wall:'#e5e0d0',frame:'#b5ad97',roof:'#87958e',roofDark:'#626f6b',trim:'#6b8990',accent:'#b49c72'},'#54605b'),
 'orchard-window':HOUSE({wall:'#e7e2d0',frame:'#b7ac93',roof:'#a47f69',roofDark:'#79695c',trim:'#758f91',accent:'#bd9a83'},'#625f50'),
 'river-port':HOUSE({wall:'#c8b795',frame:'#827561',trim:'#708d86',accent:'#b39b6f'},'#56655f')
});
export const sceneryRetouch=room=>styles[room.id]||null;
function basin(c,x,y,w,h,wet){
 const rim=wet?'#82958b':'#999a84',light='#d2d2b9',dark='#708176';
 P(c,[[x+2,y],[x+w-3,y],[x+w,y+3],[x+w-1,y+h],[x+2,y+h],[x,y+3]],rim);
 R(c,x+4,y+4,w-8,h-8,wet?'#8fb5ad':'#c5baa0');
 L(c,x+3,y+1,x+w-4,y+1,light,1.4);L(c,x+w-2,y+4,x+w-2,y+h-1,dark,1);
 L(c,x+4,y+h-3,x+w-3,y+h-3,dark,1.2);
 for(let i=0;i<3;i++)R(c,x+w*.3+i*w*.18,y+1,Math.max(1,w*.035),2,'#798b7d');
 if(wet){L(c,x+7,y+7,x+w-9,y+7,'#d6e6d5',1);L(c,x+w*.35,y+h-7,x+w*.64,y+h-7,'#bfd4c1',.8);}
 else{L(c,x+7,y+6,x+w-8,y+6,'#e2d7b9',1);L(c,x+w*.6,y+7,x+w*.56,y+h-5,'#a7a48a',.8);}
}
function pier(c,x,y,h,w,wet){
 R(c,x,y,w,h,wet?'#a2b19e':'#b5b39b');R(c,x+w-3,y,3,h,'#819282');
 for(let yy=13;yy<h-5;yy+=15){L(c,x+2,y+yy,x+w-2,y+yy,'#899b87',.7);R(c,x+3+(yy%2)*3,y+yy-7,2,1,'#cbd0b7');}
 P(c,[[x-3,y-4],[x+w+2,y-4],[x+w+4,y-2],[x+w+3,y+3],[x-4,y+3]],'#bec5ad');
 L(c,x-2,y-3,x+w+1,y-3,'#e1ddc5',1);R(c,x-4,y+h-5,w+8,7,'#8d9f89');
 L(c,x-3,y+h-5,x+w+2,y+h-5,'#c7ceb4',1);
}

// All three small originals are 4 × 3 source tiles. Keep the low cast
// shadows separate from the solid outlines, including at half size.
function stoneBowl(c,wet){
 P(c,[[11,88],[104,86],[125,95],[111,103],[25,104],[9,99]],'#485f5b25');
 P(c,[[16,67],[110,67],[104,92],[93,96],[32,96],[20,90]],'#7d8b7e');
 P(c,[[9,45],[118,45],[111,73],[95,85],[32,85],[14,73]],'#a4ad94');
 P(c,[[91,60],[118,45],[111,73],[95,85]],'#819486');
 P(c,[[8,35],[26,20],[99,20],[119,34],[119,56],[96,70],[29,70],[8,56]],'#d7d4b8');
 P(c,[[16,37],[30,26],[96,26],[111,37],[111,51],[93,62],[31,62],[16,51]],'#6d847a');
 P(c,[[17,43],[33,35],[91,35],[110,42],[110,51],[93,61],[31,61],[17,51]],wet?'#8cbcb4':'#c9bb9e');
 L(c,12,35,28,22,'#f4e8c7',3);
 R(c,32,41,21,3,wet?'#d5ead7':'#e0d3b7');R(c,67,51,25,3,wet?'#c1daca':'#aa9e84');
 for(let i=0;i<3;i++)R(c,45+13*i,65,5,9,'#778c80');
 L(c,33,86,86,86,'#c5c8a6',2);
}
function waterGauge(c){
 // The single solid strip runs from 64 to 96 in the source drawing.
 P(c,[[60,88],[96,88],[111,99],[74,101],[59,97]],'#485f5b25');
 R(c,68,2,24,84,'#d9cfaf');R(c,84,2,8,84,'#89988b');
 R(c,68,56,16,28,'#a7b7a2');R(c,68,53,16,3,'#ebe3c6');
 for(let i=0;i<7;i++)R(c,68,11+i*10,i%2?7:13,4,'#65776e');
 P(c,[[64,4],[64,-3],[73,-9],[87,-9],[96,-3],[96,4]],'#9a9d85');
 L(c,66,-3,91,-3,'#e5d9b4',3);
 P(c,[[68,79],[92,79],[97,87],[97,96],[63,96],[63,87]],'#819384');
 R(c,64,86,29,4,'#bdc4a5');
}
function restingBoat(c){
 P(c,[[14,88],[100,85],[123,96],[105,101],[30,102],[14,98]],'#485f5b25');
 for(const x of [31,85])R(c,x,80,13,16,'#8a775f');
 // Raised ends, a hollow interior and two thwarts behind the near rail.
 P(c,[[4,48],[34,49],[88,45],[123,36],[104,66],[20,71]],'#86725f');
 for(const x of [30,84])L(c,x,49,x+6,65,'#d0ac7d',6);
 L(c,13,51,57,6,'#ab9678',2);
 R(c,55,1,5,65,'#896f53');R(c,55,3,2,54,'#dac097');
 P(c,[[60,6],[89,23],[106,40],[78,40],[60,46]],'#faf0d2');
 P(c,[[60,6],[85,26],[92,38],[60,46],[78,44],[108,42],[92,24]],'#d9caa7');
 P(c,[[4,48],[35,60],[79,59],[104,51],[123,36],[116,61],[103,78],[91,89],[35,89],[18,76]],'#8b7460');
 P(c,[[7,51],[35,59],[79,58],[104,50],[123,36],[115,58],[96,71],[36,75],[15,66]],'#e0d3b4');
 P(c,[[20,76],[36,79],[96,75],[110,65],[104,74],[94,81],[37,84],[25,81]],'#bb946d');
 L(c,36,61,78,60,'#fff0c9',3);L(c,17,63,37,69,'#789281',3);L(c,37,69,91,66,'#789281',3);
}
function distributionWheel(c,w,h){
 const cx=w/2,cy=h-59,rx=w*.23,ry=23;
 P(c,[[39,h-16],[w-39,h-16],[w-21,h+3],[w-49,h+9],[55,h+8],[31,h+1]],'#485f5b32');
 P(c,[[37,h-39],[55,h-58],[w-56,h-58],[w-37,h-39],[w-37,h-7],[w-48,h],[48,h],[37,h-7]],'#b7bca3');
 R(c,37,h-39,w-74,30,'#a0ad96');R(c,37,h-40,w-74,4,'#e0ddbd');
 for(const x of [61,123,w-122,w-69])R(c,x,h-35,2,26,'#839380');
 R(c,40,h-22,w-80,2,'#8b9c87');
 // A shallow bronze rim, lifted above the water by its axle.
 const oval=(y,a,b,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(cx,y,a,b,0,0,Math.PI*2);c.fill();};
 oval(cy+8,rx+7,ry+6,'#677d72');oval(cy,rx+7,ry+6,'#bcad86');
 oval(cy,rx,ry+1,'#718e84');oval(cy+3,rx-9,ry-5,'#91bcb0');
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;
  L(c,cx,cy,x,y,'#887962',8);L(c,cx,cy-2,x,y-2,'#ded0a3',4);
  R(c,x-4,y-8,8,12,'#8c8369');R(c,x-4,y-9,8,4,'#f0d9a7');
 }
 oval(cy,17,10,'#6d7c6f');oval(cy-7,16,8,'#c6a673');oval(cy-9,8,4,'#f5e2ae');
 for(let i=-1;i<=1;i++){
  const x=cx+i*40;
  R(c,x-5,h-30,10,13,'#72978e');R(c,x-3,h-29,4,12,'#d6e8d7');
  basin(c,x-15,h-19,29,19,true);
 }
}
export function drawRetouchedSite(c,s,style,{columns=true}={}){
 if(['bowl','boat','gauge'].includes(s.form)){
  c.save();
  if(s.form==='bowl')stoneBowl(c,!s.dry&&s.chapter<6);
  else if(s.form==='boat')restingBoat(c);
  else waterGauge(c);
  c.restore();return true;
 }
 if(style?.kind!=='court'&&style?.kind!=='wheel')return false;
 const p=fixedSource(s.chapter).palette,w=s.w*32,h=s.h*32,cx=w/2,wet=s.chapter===2;
 c.save();
 if(style.kind==='court'){
  // This is the old low courtyard surface, not a vertical wall. Broken joints
  // and a gently worn lip leave the open lane and the equipment readable.
  P(c,[[0,h],[17,20],[w-17,20],[w,h]],wet?'#b4c0ab':'#c0bda4');
  L(c,18,21,w-18,21,'#d5d7be',2);
  for(let row=0;row<7;row++){
   const yy=43+row*31,inset=16*(1-yy/h);
   for(const [a,b] of [[inset+17,cx-50],[cx+50,w-inset-17]])if(b>a){L(c,a,yy,b,yy,wet?'#98aa94':'#a9aa90',.7);L(c,a+12+(row%2)*23,yy-17,a+12+(row%2)*23,yy,wet?'#a5b39b':'#b0b098',.7);}
  }
  // The source's exact bowl/column positions and stepped approach survive.
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const xx=side<0?13:w-32,yy=21+i*(h-56)/4;
   basin(c,xx+(side<0?25:-42),yy+37,44,27,wet);if(columns)pier(c,xx,yy,58,15,wet);
  }
  basin(c,cx-38,34,76,34,wet);
  L(c,cx,68,cx,h-11,wet?'#819e91':'#a29f85',8);
  L(c,cx-2,70,cx-2,h-14,wet?'#b8d1bd':'#d0c5a5',1.4);
  for(const side of [-1,1])for(let i=0;i<3;i++)basin(c,cx+side*(48+i*22)-9,h-28,18,14,wet);
  for(let i=0;i<5;i++){R(c,cx-28-i*3,h-7+i*18/5,56+i*6,18/5+1,i%2?'#b2bba2':'#cbd0b5');L(c,cx-28-i*3,h-7+(i+1)*18/5,cx+28+i*3,h-7+(i+1)*18/5,'#81927e',1);}
 }else distributionWheel(c,w,h);
 drawPilgrimPlay(c,s,p);c.restore();return true;
}

const courtColumns=new WeakMap();
export function retouchedCourtColumns(site){
 if(courtColumns.has(site))return courtColumns.get(site);
 const out=[],w=site.sourceW*32,h=site.sourceH*32,s=site.scale;
 for(const side of [-1,1])for(let i=0;i<4;i++)out.push({x:site.x*32+(side<0?13:w-32)*s,y:site.y*32+(21+i*(h-56)/4)*s,w:15*s,h:58*s,scale:s,wet:site.chapter===2});
 courtColumns.set(site,out);return out;
}
export function drawRetouchedCourtGround(c,site){
 c.save();c.translate(site.x*32,site.y*32);c.scale(site.scale,site.scale);
 drawRetouchedSite(c,{...site,x:0,y:0,w:site.sourceW,h:site.sourceH},STONE,{columns:false});c.restore();
}
export function drawRetouchedCourtColumn(c,col){
 c.save();c.translate(col.x,col.y);c.scale(col.scale,col.scale);pier(c,0,0,58,15,col.wet);c.restore();
}
