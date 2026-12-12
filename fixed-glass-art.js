// Both 12 × 5 glass houses use the same six bays as the roof seen from
// the pond and the terraces. Local coordinates are pilgrimage source pixels.
import {drawGlassRoof} from './fixed-landmarks.js';

function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function facet(c,points,color){
 c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
 for(const point of points.slice(1))c.lineTo(...point);
 c.closePath();c.fill();
}

// Each frond curves back to its own stem, even on the smallest plants.
function plant(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size,Math.abs(size));
 for(const [dx,dy,color] of [[-25,-69,'#49775f'],[9,-85,'#699363'],[34,-49,'#517e62'],[-35,-30,'#95ad66'],[17,-55,'#8dae70'],[29,-18,'#789656']]){
  const bow=dx*.28;
  c.fillStyle=color;c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(dx*.5-bow,dy,dx,dy);
  c.quadraticCurveTo(dx+bow,dy*.57,0,0);c.fill();
  c.strokeStyle='#f4e6a46b';c.lineWidth=1.7;c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(dx*.57,dy*.69,dx*.9,dy*.94);c.stroke();
 }
 c.restore();
}

function pot(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size,size);
 plant(c,0,-16,.42);
 facet(c,[[-12,-16],[12,-16],[8,0],[-8,0]],'#be815e');
 facet(c,[[3,-16],[12,-16],[8,0],[1,0]],'#946454');
 rect(c,-14,-19,28,6,'#deaa76');rect(c,-12,-19,12,2,'#f9db9b');
 oval(c,0,-19,11,1.8,'#735c4c');c.restore();
}

export function drawAtlasGlass(c,site){
 const w=site.w*32,h=site.h*32,bay=w/6;
 drawGlassRoof(c,0,10,w);
 // Light through the open middle two bays falls on the real path.
 rect(c,bay*2,31,bay*2,21,'#577c761c');
 for(const east of [false,true]){
  c.save();
  if(east){c.translate(w,0);c.scale(-1,1);}
  const end=2*bay,canal=east&&site.landmarkGlass,sill=canal?h-35:h;
  rect(c,32,29,end-32,sill-29,'#82b6b241');
  plant(c,65,h-40,east?-.66:1);
  plant(c,98,h-43,east?1:-.72);
  plant(c,82,h-34,.5);
  rect(c,36,h-44,end-39,9,'#68816d');
  // Reflected sky on just the glass, leaving the centre and ground clear.
  rect(c,32,29,end-32,sill-29,'#b9ded53d');
  facet(c,[[35,32],[64,32],[end-5,112],[end-5,sill-3]],'#e6f4dd4f');
  facet(c,[[78,32],[89,32],[end-6,77],[end-6,90]],'#fffce05a');
  for(const x of [bay,end]){
   const foot=x===bay?sill:h;
   rect(c,x-3,27,6,foot-27,'#70968b');rect(c,x-3,28,3,foot-29,'#d3d6b0');
  }
  rect(c,32,65,end-32,4,'#bfd2b3');
  // The two masonry posts occupy the original single-tile side feet.
  rect(c,0,28,32,h-28,'#709386');rect(c,4,32,17,h-54,'#9eaf91');
  rect(c,4,34,3,h-59,'#cdc99e');rect(c,12,36,5,h-66,'#8ea689');
  for(const y of [29,h-24]){
   rect(c,0,y,32,11,'#b6b79a');rect(c,0,y,32,3,'#e2d9ad');
  }
  rect(c,1,h-13,30,13,'#879887');
  // The garden's eastern bed spans running water. Fix the shelf to the
  // frame there, keeping the channel visible below it without bench legs.
  if(canal){
   rect(c,32,sill-6,end-32,9,'#a67c59');rect(c,32,sill-6,end-32,3,'#e4bb80');
   pot(c,77,sill-6,.77);
  }else{
   for(const x of [45,86])rect(c,x,h-24,6,24,'#805f47');
   rect(c,39,h-31,58,9,'#a67c59');rect(c,39,h-31,58,3,'#e4bb80');
   pot(c,east?77:55,h-31,east?.77:1);
  }
  pot(c,112,h,east?1.05:.83);
  if(site.landmarkGlass){
   oval(c,107,h+3,23,5,'#4c89754c');oval(c,80,h+10,7,3,'#649d913f');
   rect(c,105,h+3,13,2,'#e4efd6a3');
  }else pot(c,east?50:82,h-31,.62);
  c.restore();
 }
 // Eaves cover the joins at the top of the frame.
 rect(c,0,10,w,22,'#7b9b8f');rect(c,0,10,w,5,'#e5d9af');
 for(let i=0;i<6;i++){
  const x=i*bay;
  rect(c,x+3,15,bay-6,12,'#b6d4c8');
  rect(c,x+3,15,bay-6,3,'#93baba');
  rect(c,x+bay/2-1,15,3,12,'#809e93');
 }
 rect(c,0,27,w,4,'#d3c7a2');
}
