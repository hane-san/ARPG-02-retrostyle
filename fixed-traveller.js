// The atlas traveller, seen from the side they are walking to (2026-12-24).
// Same size, colours, hood, scarf and carried blade as the shared SRPG figure
// this grew out of (sprite-srpg.js, unchanged); only this rendition turns and
// takes steps. Drawn in plain board pixels: no scaling, no mirrored canvas.
const INK='#21323d',BLUE='#376ec0',LIGHT='#9ed6f1',SKIN='#efd6a4',METAL='#e0e8d8',WOOD='#a57648',GOLD='#edc577',DEEP='#2c579b',SCARF='#b8d9dc',TAIL='#7dbac5';
// Four poses to every two tiles: together, one foot, together, the other.
export const travellerPose=hero=>hero.moving?Math.floor((hero.stride||0)*18/Math.PI*2+1e-6)%4:0;
export function drawTraveller(c,hero,{still=false}={}){
 const X=hero.px*32,Y=hero.py*32,face=hero.face||'down',pose=still?0:travellerPose(hero),left=pose===1,right=pose===3,stepping=left||right;
 // Passing poses ride a pixel higher; the feet and the shadow stay down.
 const lift=!still&&hero.moving&&!stepping?-1:0,flip=face==='left';
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(X+(flip?32-x-w:x),Y+y,w,h);},B=(x,y,w,h,col)=>R(x,y+lift,w,h,col);
 const side=face==='left'||face==='right';
 R(side?8:face==='up'?4:7,26,side?17:21,3,'#19363866');
 if(side){
  // Feet apart on a step, one lifted behind the other in between.
  if(stepping){R(left?18:9,left?24:23,4,4,INK);R(left?9:18,left?23:24,4,4,INK);}
  else{R(14,24,4,4,INK);if(hero.moving&&!still)R(11,23,3,3,INK);else R(12,24,3,4,INK);}
  // The blade rides at the back, behind the cape.
  B(6,5,3,16,INK);B(6,6,2,14,METAL);B(4,20,7,2,GOLD);B(7,22,2,4,WOOD);
  B(11,4,10,10,INK);B(15,6,6,7,SKIN);B(11,3,10,4,BLUE);B(11,7,4,6,BLUE);B(14,3,5,2,LIGHT);B(18,8,1,2,INK);
  B(10,13,12,11,INK);B(12,13,8,10,BLUE);B(12,14,3,8,LIGHT);
  // The arm swings against the feet.
  B(left?14:right?18:16,17,3,5,DEEP);
 }else{
  const up=face==='up';
  // The nearer foot reaches lower on the board, the other one lifts.
  R(11,left?25:right?23:24,4,right?3:4,INK);R(19,right?25:left?23:24,4,left?3:4,INK);
  if(!up){B(25,3,3,18,INK);B(25,4,2,16,METAL);B(22,20,8,2,GOLD);B(25,22,2,5,WOOD);}
  B(11,4,10,10,INK);
  if(up){B(12,4,8,9,BLUE);B(11,3,10,4,BLUE);B(13,3,5,2,LIGHT);B(12,10,8,2,DEEP);}
  else{B(12,6,8,7,SKIN);B(11,3,10,4,BLUE);B(13,3,5,2,LIGHT);B(10,3,4,7,METAL);B(14,9,1,2,INK);B(18,9,1,2,INK);}
  B(10,13,13,11,INK);B(12,13,9,10,BLUE);B(up?18:12,14,3,8,LIGHT);
  if(up){B(4,3,3,18,INK);B(5,4,2,16,METAL);B(2,20,8,2,GOLD);B(5,22,2,5,WOOD);}
 }
 // The pale scarf is the figure's fixed mark, from every side.
 c.fillStyle=SCARF;c.fillRect(X+8,Y+13+lift,15,3);
 if(face==='up')B(14,16,5,stepping?7:6,TAIL);
 else if(face==='down')B(7,16,5,7,TAIL);
 else{B(8,16,4,5,TAIL);if(hero.moving&&!still)B(stepping?4:5,stepping?14:15,4,3,TAIL);}
}
