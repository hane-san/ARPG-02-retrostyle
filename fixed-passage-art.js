// Local source pixels. Clip the rock faces to the pilgrimage profiles so the
// light, seams and tide marks follow the piers around the open path.
function path(c,points){
 c.beginPath();
 for(const [i,[x,y]] of points.entries()){
  if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
 }
 c.closePath();
}
function facet(c,color,points){path(c,points);c.fillStyle=color;c.fill();}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c,color,x,y,rx,ry){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}

function mountain(c,w,h){
 const peak=w/2;
 const profile=[[-10,0],[peak,-120],[w+10,0],[w,h-64],[w,h],[w-64,h],
  [w-64,45],[64,45],[64,h],[0,h],[0,h-64]];
 facet(c,'#96a29b',profile);
 c.save();c.clip();
 // The left shoulder catches the sky. Bedding planes run obliquely
 // across the peak, then break into shorter shelves on the uprights.
 facet(c,'#aeb6aa',[[-12,1],[peak,-120],[peak+42,-88],[112,-56],[69,-18],[22,4]]);
 facet(c,'#c7c7b2',[[-9,0],[peak,-120],[peak+4,-117],[125,-91],[82,-63],[70,-47],[32,-20]]);
 facet(c,'#83928f',[[peak+5,-115],[w+12,0],[w,h-64],[w-41,115],[w-31,62],[w-65,10],[w-109,2],[w-134,-30]]);
 facet(c,'#a3ada4',[[24,11],[82,-35],[120,-48],[154,-72],[137,-46],[88,-11],[52,0]]);
 facet(c,'#788b89',[[67,14],[121,-10],[170,-23],[198,-42],[187,-26],[157,-9],[110,3]]);
 facet(c,'#b1b6a8',[[39,1],[85,-14],[107,-31],[85,-20],[72,-15],[67,-9]]);
 facet(c,'#748686',[[62,19],[113,21],[153,15],[212,18],[w-40,33],[w-51,58],[61,49]]);
 facet(c,'#929d96',[[64,25],[123,26],[156,23],[208,25],[w-64,31],[w-64,36],[181,31],[116,34],[64,31]]);
 facet(c,'#788b88',[[52,21],[64,25],[64,h],[46,h],[50,150],[41,128],[54,82]]);
 facet(c,'#aab1a2',[[-7,28],[31,9],[50,10],[29,19],[21,40],[-4,50]]);
 facet(c,'#84958d',[[0,85],[47,66],[28,81],[16,83],[6,106],[1,112]]);
 facet(c,'#a9ae9d',[[1,138],[24,128],[40,105],[30,126],[44,123],[23,138],[12,159],[0,166]]);
 facet(c,'#a7aea2',[[w-62,46],[w-31,59],[w-23,76],[w-57,65]]);
 facet(c,'#778887',[[w-61,92],[w-24,103],[w-4,99],[w-4,105],[w-23,112],[w-52,104]]);
 facet(c,'#9aa496',[[w-64,146],[w-40,151],[w-18,143],[w,143],[w,149],[w-32,161],[w-64,155]]);
 c.restore();
}

function cliffRest(c,w,h){
 const sill=h-67,top=h-108;
 for(const x of [0,w-64]){
  rect(c,'#939f9a',x,h-64,64,64);
  facet(c,'#aeb5a8',[[x,sill+7],[x+51,sill+7],[x+43,sill+23],[x+15,sill+31],[x,sill+28]]);
  facet(c,'#798b89',[[x+50,sill+6],[x+64,sill+6],[x+64,h],[x+46,h],[x+51,h-22],[x+46,h-34]]);
  facet(c,'#a6aea0',[[x,h-12],[x+23,h-19],[x+40,h-19],[x+22,h-15],[x+8,h-5],[x,h-5]]);
 }
 rect(c,'#adcbd464',32,top,w-64,40);
 facet(c,'#f2f0da64',[[59,top+1],[76,top+1],[53,sill-3],[40,sill-3]]);
 facet(c,'#e1eeea68',[[w-88,top+1],[w-82,top+1],[w-108,sill-2],[w-113,sill-2]]);
 rect(c,'#d8dfcf',30,top,w-60,2);
 for(const x of [30,w/2,w-30]){
  rect(c,'#738989',x-2,top-2,5,44);
  rect(c,'#c6c7af',x-2,top-2,2,41);
 }
 rect(c,'#788b88',0,sill,w,9);
 rect(c,'#cfcab1',0,sill,w,3);
 // The slats share a single stretcher. Each trestle reaches the seat.
 const seat=h-38;
 rect(c,'#8a7763',21,seat+3,w-43,5);
 for(const x of [28,w/2-5,w-52]){
  rect(c,'#7b786b',x,seat+6,8,19);
  rect(c,'#aba38a',x,seat+6,3,17);
 }
 const plank=(w-40)/3;
 for(let i=0;i<3;i++){
  const x=20+plank*i;
  rect(c,'#ac9377',x,seat-3,plank-2,8);
  rect(c,'#ddc5a0',x,seat-3,plank-2,3);
 }
 oval(c,'#808e87',30,sill,25,7);
 oval(c,'#d5d1b8',30,sill-2,25,6);
 oval(c,'#91b3b6',30,sill-3,19,3);
 rect(c,'#dfe3cc',20,sill-4,11,1);
}

function seaStone(c,w,h,rise){
 facet(c,'#b9c5ba',[[6,-rise/2],[88,-rise],[w-100,-rise-19],[w-66,-rise+23],
  [w*.66,-rise+5],[w*.47,-rise+19],[w*.33,-rise+16],[99,-rise+32],[41,-rise*.48]]);
 facet(c,'#d8d6bf',[[8,-rise/2],[86,-rise-4],[w-100,-rise-23],[w-112,-rise-13],
  [w*.55,-rise+1],[w*.34,-rise+5],[90,-rise+9],[37,-rise*.61]]);
 facet(c,'#8caaa9',[[7,-rise*.45],[111,-rise*.58],[w*.47,-rise*.62],[w*.67,-rise*.65],
  [w-103,-rise*.61],[w-52,-6],[w-34,164],[w-65,133],[w-112,-rise*.48],[110,-rise*.44],[50,97],[36,96],[55,0]]);
 facet(c,'#82999a',[[w-100,-rise-19],[w-10,-rise*.42],[w,h-64],[w,h],[w-20,h],
  [w-30,158],[w-23,84],[w-43,27],[w-39,-43],[w-76,-rise*.65]]);
 facet(c,'#b1beb6',[[5,-77],[44,-97],[78,-109],[62,-89],[41,-85],[28,-40],[4,-23]]);
 facet(c,'#a4b5b0',[[w*.32,-147],[w*.47,-161],[w*.57,-159],[w*.62,-167],[w*.58,-154],[w*.46,-152]]);
 facet(c,'#aec0b8',[[w-93,-60],[w-74,-52],[w-45,-10],[w-38,29],[w-57,-6]]);
 // A damp foot and broken pale rim record the reach of the water.
 facet(c,'#829c9d',[[-2,h-51],[21,h-42],[53,h-48],[91,h-40],[w-75,h-32],
  [w-31,h-43],[w+1,h-41],[w+1,h+1],[-2,h+1]]);
 facet(c,'#beccc0',[[0,h-53],[22,h-45],[53,h-51],[67,h-47],[49,h-47],[23,h-40],[0,h-48]]);
 facet(c,'#acbfb6',[[w-65,h-37],[w-43,h-39],[w-33,h-45],[w-5,h-43],[w-29,h-41],[w-41,h-35],[w-65,h-33]]);
 for(const [x,y,rx] of [[21,39,8],[32,32,4],[16,88,5],[w-47,103,7],[w-38,96,4],[w-35,161,5]]){
  oval(c,'#c1c7b5',x-1,y+2,rx,rx*.48);
  oval(c,'#879d9c',x,y,rx,rx*.46);
 }
}

function sandstone(c,w,h,rise){
 facet(c,'#ddbc97',[[8,-rise/2],[85,-rise-6],[w-100,-rise-24],[w-66,-rise+22],
  [w*.64,-rise+10],[w*.37,-rise+32],[95,-rise+29],[48,-rise*.57]]);
 facet(c,'#b6907a',[[68,-rise*.68],[143,-rise*.74],[w*.57,-rise*.83],[w-88,-rise*.79],
  [w-68,-rise*.72],[w*.64,-rise*.71],[w*.40,-rise*.61],[108,-rise*.59],[72,-rise*.53]]);
 facet(c,'#a58172',[[47,-rise*.45],[110,-rise*.55],[w*.55,-rise*.58],[w-107,-rise*.63],
  [w-54,-56],[w-35,75],[w-47,h],[w-64,h],[w-64,34],[w-110,-rise*.48],[111,-rise*.44],[64,34],[64,h],[42,h],[50,102],[37,78],[63,-23]]);
 facet(c,'#ab8874',[[w-100,-rise-19],[w-10,-rise*.42],[w,h],[w-14,h],[w-23,206],
  [w-17,111],[w-29,26],[w-26,-32],[w-72,-rise*.63]]);
 // Wind-exposed ledges taper out across the face instead of striping it uniformly.
 facet(c,'#dfbf9c',[[-3,-68],[55,-88],[90,-111],[142,-116],[111,-107],[90,-102],[55,-80],[20,-69]]);
 facet(c,'#dec0a3',[[w*.34,-rise*.7],[w*.59,-rise*.77],[w*.71,-rise*.765],[w*.61,-rise*.746],[w*.48,-rise*.70]]);
 facet(c,'#c2a387',[[w-93,-72],[w-80,-62],[w-35,-65],[w-8,-58],[w-42,-60],[w-76,-54]]);
 for(const [x,y,span,drop] of [[0,14,54,-12],[0,62,39,-5],[16,108,52,-9],[0,190,51,-8],
  [8,h-46,61,-5],[w-65,58,57,8],[w-60,134,45,6],[w-62,235,62,8],[w-59,h-25,53,4]]){
  facet(c,'#d4b496',[[x,y],[x+span*.38,y+drop*.6-3],[x+span,y+drop],[x+span*.58,y+drop*.5+2],[x+span*.2,y+4]]);
 }
}

function erodedArch(c,w,h,sea){
 const rise=sea?185:215;
 const profile=[[0,h],[0,h-64],[9,-rise*.5],[88,-rise],[w-100,-rise-19],[w-12,-rise*.42],
  [w,h-64],[w,h],[w-64,h],[w-64,34],[w-110,-rise*.48],[111,-rise*.44],[64,34],[64,h]];
 facet(c,sea?'#a4b5b1':'#c3a088',profile);
 c.save();c.clip();
 if(sea)seaStone(c,w,h,rise);else sandstone(c,w,h,rise);
 c.restore();
}

export function drawAtlasPassage(c,s){
 const w=s.w*32,h=s.h*32;
 switch(s.form){
  case 'west-mountain': mountain(c,w,h);break;
  case 'west-cliff': cliffRest(c,w,h);break;
  case 'se-seaarch': erodedArch(c,w,h,true);break;
  case 'se-windarch': erodedArch(c,w,h,false);break;
  default:return false;
 }
 return true;
}
