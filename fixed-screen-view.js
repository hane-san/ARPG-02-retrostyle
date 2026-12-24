import {WALKING_DESTINATIONS,nextWalkingLeg} from './fixed-trails.js';
import {createFixedJourney,fixedLayout,gatePoint,fixedExitTarget,fixedExitMarker,fixedChartSize,FIXED_DIRECTIONS} from './fixed-screens.js';
import {drawFixedRoom,releaseFixedArt,warmFixedRoom} from './fixed-screen-art.js';
import {FACING} from './fixed-walking.js';
import {keySteps,sideAsked} from './fixed-walk.js';
import {fixedSource} from './fixed-journey-data.js';
import {pickJourneyTap} from './journey-tap.js';
import {fixedAmbientSources,fixedListeningPosition} from './fixed-landmarks.js';
import {createAmbienceDirector} from './journey-ambience.js';
import {createAreaPlaylists,areaPieceSeconds} from './fixed-areas.js';
import {buildTrack} from './music.js';
import {featureAt} from './fixed-features.js';

// Own canvas and room-local state: the original world stays intact and paused.
export function createFixedScreenView({stage,paused,audible,onAmbient,onPlace,onTalk,onReturn,onStep,onRead,onCue,onPrepare=()=>{},onRotate=()=>{},listening=()=>false}){
 const canvas=document.createElement('canvas');canvas.id='fixedCanvas';canvas.width=canvas.height=1;canvas.hidden=true;canvas.tabIndex=0;canvas.setAttribute('aria-label','画面切替の旅');canvas.setAttribute('aria-busy','false');stage.append(canvas);
 const c=canvas.getContext('2d',{alpha:false});let screen={w:1,h:1,dpr:1},last=null,paintAt=-Infinity,wasMoving=false,queued=null,enteredAt=-Infinity,contact=null,multiple=false,lastCue=null,lastQuiet=false;
 const marks=[],contacts=new Set(),held=new Set(),latched=new Set(),cancelled=new Set();
 const dirs={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0],w:[0,-1],d:[1,0],s:[0,1],a:[-1,0]};
 // Letters count the same with Shift or Caps Lock, so letting go of one after
 // the other never leaves a direction stuck down.
 const keyOf=e=>e.key.length===1?e.key.toLowerCase():e.key;
 // The held keys as one heading: the newest key of each axis counts, so two
 // keys walk a diagonal and an older key never pulls against a newer opposite
 // one. Where the newest way is blocked, the other axis carries on, and the
 // turn is taken as soon as the way opens (2026-12-24).
 function heading(){let x=0,y=0,first=null;for(const k of held){const d=dirs[k];if(!d||latched.has(k))continue;if(d[0]){x=d[0];first='x';}else{y=d[1];first='y';}}return first&&{x,y,first};}
 const follow=(path,led)=>{const hero=state.hero;hero.arrival=null;hero.path=path;hero.led=led;hero.moving=true;};
 // A held heading queues its next cell just before the current one is reached,
 // so walking stays continuous.
 function steer(){
  if(state.transition||paused()||state.hero.arrival||!held.size)return;const way=heading();if(!way)return;
  const hero=state.hero,base=hero.path.length?hero.path[0]:{x:hero.x,y:hero.y};if(hero.path.length>1)return;
  if(hero.path.length===1&&Math.hypot(base.x-hero.px,base.y-hero.py)>.45)return;
  if(hero.path.length&&state.room.gateAt(base.x,base.y))return;
  // Append rather than re-route, so a turn never doubles back mid-tile.
  const next=keySteps(state.room,base,way);if(next.length)follow([...hero.path,...next],next.length>1);
 }
 // A finger (or the mouse) kept down leads the traveller: toward it, around
 // whatever is in the way, and on through an exit for as long as it stays. A
 // short press is still a tap, and letting go stops at the next cell.
 const HOLD_MS=220,TAP_MS=450;
 function lead(now){
  if(!contact||multiple)return;contact.at??=now;
  if(!contact.hold){if(now-contact.at<HOLD_MS&&!contact.dragged||contact.generation!==state.generation)return;contact.hold=true;}
  if(paused()){letGo();contact=null;return;}
  if(state.transition||now-(contact.asked??-Infinity)<90)return;contact.asked=now;
  const l=layout(),hero=state.hero,p={x:(contact.nowX-l.x)/(32*l.scale)-.5,y:(contact.nowY-l.y)/(32*l.scale)-.5};
  // Under the finger is far enough, unless it points out past an edge.
  if(!sideAsked(p)&&Math.hypot(p.x-hero.px,p.y-hero.py)<.7){state.stop();return;}
  state.walkToward(p);
 }
 function letGo(){if(contact?.hold)state.stop();}
 // A direction held since before an exit walks on into the next board. Every
 // other key, and any key pressed during the slide, has to be pressed again.
 function carryKeys(){const go=state.transition&&FIXED_DIRECTIONS[state.transition.direction];held.forEach(k=>{const d=dirs[k];if(!go||!d||d[0]!==go.dx||d[1]!==go.dy)latched.add(k);});}
 // The next board's music is asked for as the slide begins, so its loop is
 // prepared and crossfaded while the screen moves rather than after it.
 // While walking out through an exit, the destination's loop is prepared.
 let prepared=null;
 // Music belongs to an area of neighbouring boards. Inside one area, board
 // changes never change the piece. The one-cue playlist also keeps that
 // representative playing after prolonged listening without restarting it.
 const playlists=createAreaPlaylists(),loopSeconds=new Map();let lastArea=null,areaClock=0;
 const areaCue=r=>playlists.cue(r.area)||r.cue;
 const pieceSeconds=cue=>{if(!loopSeconds.has(cue)){const [id,phase]=cue.split(':').map(Number);loopSeconds.set(cue,buildTrack(id,phase).seconds);}return loopSeconds.get(cue);};
 // The board being walked to: the end of the route, or straight ahead of the
 // held key.
 function exitAhead(){
  const hero=state.hero;if(state.transition||!hero.path.length)return null;
  const end=hero.path.at(-1),[dx,dy]=FACING[hero.face];let gate=state.room.gateAt(end.x,end.y);
  if(!gate&&held.size)for(let x=end.x,y=end.y;!gate&&state.room.walkable(x,y);x+=dx,y+=dy)gate=state.room.gateAt(x,y);
  return gate?state.rooms.find(r=>r.id===gate.to):null;
 }
 // The next boards are prepared in small steps while the traveller is still on
 // this one: first the one walked to, then the nearest exits, so neither the
 // walk nor the slide has to wait for a first picture (2026-12-24). A slow
 // device rests several times as long as each step took.
 const warmed=new Set();let warming=null,warmId=null,warmNext=0;
 function prepareBoards(now,to){
  if(state.transition||now<warmNext)return;
  const hero=state.hero,links=state.room.connections,reach=d=>{const m=fixedExitMarker(d,state.room);return links[d]===to?.id?-1:Math.hypot(m.x-hero.px,m.y-hero.py);};
  const next=Object.keys(links).filter(d=>!warmed.has(links[d])).sort((a,b)=>reach(a)-reach(b))[0];
  if(!next){warmNext=now+500;return;}const id=links[next],began=performance.now();
  if(warmId!==id){const v=FIXED_DIRECTIONS[next],landing={px:v.dx?v.dx>0?1:13:hero.px,py:v.dy?v.dy>0?1:13:hero.py};warmId=id;warming=warmFixedRoom(c,state.rooms.find(r=>r.id===id),state.rooms,screen,landing,now);}
  if(warming.next().done){warmed.add(id);warmId=warming=null;}
  const took=performance.now()-began;warmNext=now+Math.min(400,Math.max(20,took*(to?2:hero.moving?7:4)));
 }
 function forgetBoards(){warmed.clear();warmId=warming=null;warmNext=0;}
 function prepareExit(to){if(!to||areaCue(to)===lastCue&&!!to.quiet===lastQuiet||prepared===to.id)return;prepared=to.id;onPrepare(areaCue(to),!!to.quiet);}
 const cue=r=>{prepared=null;if(r.area!==lastArea){lastArea=r.area;areaClock=0;}const next=areaCue(r);if(next!==lastCue||!!r.quiet!==lastQuiet){lastCue=next;lastQuiet=!!r.quiet;onCue(next,lastQuiet);}};
 function rotate(dt){
  if(!state.active||state.transition||paused()||lastQuiet||!listening()||!lastArea)return;
  areaClock+=dt;if(areaClock<areaPieceSeconds(pieceSeconds(lastCue)))return;
  areaClock=0;const next=playlists.advance(lastArea);if(next&&next!==lastCue){lastCue=next;onRotate(next);}
 }
 const state=createFixedJourney({onRoom:r=>{enteredAt=performance.now();forgetBoards();marks.length=0;canvas.setAttribute('aria-label','画面切替の旅：'+r.name);onPlace(r);cue(r);paintAt=-Infinity;const q=queued;queued=null;if(q&&!paused())tap(q.x,q.y);},onTalk,onReturn,
  onStep:(d,t)=>onStep(d,t==='b'?'+':t==='s'||state.room.land==='stone'||state.room.land==='ridge'?'study-stone':state.room.land==='salt'||state.room.land==='shore'||state.room.dry?'study-silt':t==='g'?'g':'='),onTransition:()=>{carryKeys();if(!contact?.hold)cancel();if(state.transition)cue(state.transition.to);}});
 const water=createAmbienceDirector(fixedAmbientSources(state.rooms));
 const layout=()=>fixedLayout(screen.w,screen.h),project=p=>{const l=layout();return {x:l.x+(p.x+.5)*32*l.scale,y:l.y+(p.y+.5)*32*l.scale};};
 const centre=s=>s.w?{x:s.x+s.w/2-.5,y:s.y+s.h/2-.5}:null;
 function inspect(item,kind){const p=item.entrance||item;return state.walkTo(p,{kind,name:item.name,lines:item.lines,at:centre(item)});}
 function npc(n){const steps=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:n.x+dx,y:n.y+dy})).filter(p=>state.room.walkable(p.x,p.y)).sort((a,b)=>Math.hypot(a.x-state.hero.x,a.y-state.hero.y)-Math.hypot(b.x-state.hero.x,b.y-state.hero.y));return steps.some(p=>state.walkTo(p,{kind:'talk',name:n.name,lines:n.lines,at:{x:n.x,y:n.y}}));}
 // A signpost is read from a neighbouring cell; a glint is stepped onto.
 function read(found){
  const hero=state.hero,room=state.room,at=found.cells?{x:found.cells[0][0],y:found.cells[0][1]}:null,arrival={kind:'talk',name:found.name,lines:found.lines,at};
  if(found.kind==='glint')return state.walkTo({x:found.x,y:found.y},arrival);
  const [fx,fy]=found.cells[0],steps=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:fx+dx,y:fy+dy})).filter(q=>room.walkable(q.x,q.y)).sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));
  return steps.some(q=>state.walkTo(q,arrival));
 }
 const homeOf=house=>({...house,name:house.landmark?'青い屋根の家':'窓の開いた家',lines:[house.landmark?'下から見ていた屋根の下に、洗った器が並んでいる。窓の向こうを、風が通り抜ける。':'軒下には、干したばかりの布が揺れている。']});
 // Every tap is answered on the ground at once: a ring settling where the
 // walk will end, or a small mark where nobody can go. No words, no HUD.
 const MARK_MS={go:260,no:620,here:900};
 function mark(kind,x,y){for(let i=marks.length-1;i>=0;i--)if(marks[i].kind===kind)marks.splice(i,1);marks.push({kind,x,y,at:performance.now()});paintAt=-Infinity;}
 function tap(x,y){
  if(paused()){onRead();return;}if(state.transition)return;
  paintAt=-Infinity;const l=layout(),bx=(x-l.x)/l.scale,by=(y-l.y)/l.scale;
  if(choose(x,y)){const end=state.hero.path.at(-1);if(end)mark('go',end.x*32+16,end.y*32+16);return;}
  if(by<0||by>480)return;// the sky, or the strip under the board
  mark('no',bx,by);state.look(bx/32-.5-state.hero.x,by/32-.5-state.hero.y);
 }
 function choose(x,y){
  const l=layout(),room=state.room,hero=state.hero;
  const pick=pickJourneyTap({tap:{x,y},toScreen:(x,y)=>project({x,y}),npcs:room.npcs,hero:{px:hero.px,py:hero.py,walking:hero.path.length>0},zoom:l.scale,tile:32});
  if(pick?.kind==='stop'){state.stop();return true;}if(pick?.kind==='npc')return npc(pick.item);
  if(room.returnStone){const p=project(room.returnStone),h=project({x:hero.px,y:hero.py}),d=Math.hypot(x-p.x,y-p.y),onStone=hero.x===room.returnStone.x&&hero.y===room.returnStone.y;if(d<=22&&(onStone||d+1<Math.hypot(x-h.x,y-h.y)))return inspect(room.returnStone,'return');}
  const self=project({x:hero.px,y:hero.py});if(!hero.path.length&&Math.hypot(x-self.x,y-self.y)<Math.min(14,32*l.scale*.45))return true;
  const p={x:Math.floor((x-l.x)/(32*l.scale)),y:Math.floor((y-l.y)/(32*l.scale))};
  const found=featureAt(room,p.x,p.y);if(found&&read(found))return true;
  if(room.tileAt(p.x,p.y)==='h'){const site=[room.site,...room.props||[]].filter(Boolean).filter(s=>p.x>=s.x&&p.x<s.x+s.w&&p.y>=s.y&&p.y<s.y+s.h).sort((a,b)=>a.w-b.w)[0];if(site)return inspect(site,'talk');}
  const house=room.house;
  if(house&&p.x>=house.x&&p.x<house.x+house.w&&p.y>=house.y&&p.y<house.y+house.h)return inspect(homeOf(house),'talk');
  const exit=fixedExitTarget(room,x,y,l);if(exit)return state.walkTo(exit);
  if(state.walkTo(p))return true;
  // A tap on a bush, a rock, a tree, a wall or the surrounding land walks up
  // to the nearest open ground beside it, like stepping up to an obstacle.
  // Water stays a plain collision surface, and the outer edge cells stay
  // inert, so a blocked edge never becomes an exit.
  if(p.x<1||p.y<1||p.x>13||p.y>13||!['o','h','t',' '].includes(room.tileAt(p.x,p.y)))return;
  const near=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const q={x:p.x+dx,y:p.y+dy};if((dx||dy)&&room.walkable(q.x,q.y)&&!room.gateAt(q.x,q.y))near.push(q);}
  near.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));
  return near.some(q=>state.walkTo(q));
 }
 // Enter or Space: the person, sign or door the traveller is facing, or else
 // one within reach. Buttons that hold the focus keep their own keys.
 function act(){
  const hero=state.hero,room=state.room;if(state.transition||hero.path.length)return false;
  const [fx,fy]=FACING[hero.face],reach=(x,y)=>{const d=Math.abs(x-hero.x)+Math.abs(y-hero.y);return d>1?Infinity:x===hero.x+fx&&y===hero.y+fy?0:d||.5;},options=[];
  for(const n of room.npcs)options.push([reach(n.x,n.y),()=>npc(n)]);
  for(const [dx,dy] of [[0,0],[0,1],[1,0],[-1,0],[0,-1]]){const f=featureAt(room,hero.x+dx,hero.y+dy);if(f)options.push([reach(hero.x+dx,hero.y+dy)+.1,()=>read(f)]);}
  for(const site of [room.site,...room.props||[],room.house&&homeOf(room.house)].filter(Boolean))if(site.lines&&site.entrance)options.push([reach(site.entrance.x,site.entrance.y)+.2,()=>inspect(site,'talk')]);
  return options.filter(o=>o[0]<2).sort((a,b)=>a[0]-b[0]).some(o=>o[1]());
 }
 function cancel(){const ids=[...contacts];letGo();contact=null;queued=null;contacts.clear();multiple=false;for(const id of ids){cancelled.add(id);if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}while(cancelled.size>32)cancelled.delete(cancelled.values().next().value);}
 document.addEventListener('pointerdown',e=>cancelled.delete(e.pointerId),true);
 window.addEventListener('click',e=>{if(cancelled.delete(e.pointerId)){e.preventDefault();e.stopImmediatePropagation();}},true);
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);contacts.add(e.pointerId);if(contacts.size>1){multiple=true;letGo();contact=null;return;}const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,t=state.transition;
  contact={id:e.pointerId,x,y,nowX:x,nowY:y,generation:state.generation+(t?1:0),pressed:performance.now(),at:null,hold:false,dragged:false,early:false,next:null};
  if(!t)return;
  // In the second half of a slide the arriving board is what the finger aims
  // at: remember that place on it and answer as soon as the slide ends.
  // Earlier touches still belong to the board that is leaving: as taps they do
  // nothing, and only a finger that stays down leads on after the arrival.
  if(t.elapsed<t.duration*.5){contact.early=true;return;}
  const u=t.elapsed/t.duration,rest=1-u*u*u*(u*(u*6-15)+10),stride=480*layout().scale,d=FIXED_DIRECTIONS[t.direction];
  contact.next={x:x-d.dx*rest*stride,y:y-d.dy*rest*stride};});
 canvas.addEventListener('pointermove',e=>{if(contact?.id!==e.pointerId)return;const r=canvas.getBoundingClientRect();contact.nowX=e.clientX-r.left;contact.nowY=e.clientY-r.top;if(Math.hypot(contact.nowX-contact.x,contact.nowY-contact.y)>14)contact.dragged=true;});
 canvas.addEventListener('pointerup',e=>{
  const a=contact,r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;contacts.delete(e.pointerId);
  const soon=!!a?.next&&!!state.transition&&state.generation+1===a.generation;
  const tapped=a&&!multiple&&a.id===e.pointerId&&(soon||a.generation===state.generation)&&!a.early&&!a.dragged&&Math.hypot(x-a.x,y-a.y)<=9&&(!a.hold||performance.now()-a.pressed<TAP_MS);
  if(!tapped)letGo();contact=null;if(!contacts.size)multiple=false;if(!tapped)return;
  if(soon)queued=a.next;else if(a.next)tap(a.next.x,a.next.y);else tap(x,y);
 });
 canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',e=>{if(contacts.has(e.pointerId))cancel();});canvas.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('blur',()=>{cancel();held.clear();latched.clear();});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();held.clear();latched.clear();}});
 window.addEventListener('keyup',e=>{const k=keyOf(e);held.delete(k);latched.delete(k);});
 const view={
  get active(){return state.active;},get areaCue(){return lastCue;},get room(){return state.room;},get transitioning(){return !!state.transition;},canvas,
  enter(){cancel();held.clear();latched.clear();marks.length=0;lastCue=null;lastQuiet=false;lastArea=null;areaClock=0;state.enter();canvas.hidden=false;document.body.classList.add('fixed-sample');const r=stage.getBoundingClientRect();view.resize({...screen,w:r.width,h:r.height});last=null;paintAt=-Infinity;canvas.focus({preventScroll:true});},
  leave(){document.getElementById('fixedDestinations')?.remove();forgetBoards();releaseFixedArt(c);state.leave();water.update({x:0,y:0},performance.now(),false);onAmbient([],[]);cancel();held.clear();latched.clear();canvas.hidden=true;canvas.setAttribute('aria-busy','false');canvas.width=canvas.height=1;document.body.classList.remove('fixed-sample');},
  resize(value){screen={...value};cancel();forgetBoards();if(state.active){canvas.width=Math.max(1,Math.round(screen.w*screen.dpr));canvas.height=Math.max(1,Math.round(screen.h*screen.dpr));state.finishTransition();}paintAt=-Infinity;},
  projectHero(){return project({x:state.hero.px,y:state.hero.py});},
  key(e){
   if(e.key==='Enter'||e.key===' '){
    if(e.repeat||e.target?.closest?.('button,a,input,select,summary,textarea'))return;
    const stone=state.room.returnStone;
    if(e.key==='Enter'&&stone&&Math.hypot(state.hero.x-stone.x,state.hero.y-stone.y)<1.6){e.preventDefault();inspect(stone,'return');return;}
    if(act())e.preventDefault();return;
   }
   const k=keyOf(e),d=dirs[k];if(!d||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();if(state.transition){if(!held.has(k)){held.add(k);latched.add(k);}return;}
   // Auto-repeat is ignored: a held key is continued in frame() without the
   // stop-start of waiting for the next repeat event at every tile.
   if(e.repeat)return;held.delete(k);held.add(k);
   // Mid-step, finish the current tile and turn from there (or turn straight
   // back), instead of snapping back to the last tile to re-route.
   const hero=state.hero,base=hero.path[0],way=heading();if(!way)return;
   // The second key of a diagonal, pressed as the first step begins, makes the
   // whole step slant from the start.
   if(base&&way.x&&way.y&&Math.hypot(hero.px-hero.x,hero.py-hero.y)<.35){const next=keySteps(state.room,{x:hero.x,y:hero.y},way);if(next.length>1){follow(next,true);return;}}
   // Stepping out through an exit can still be taken back.
   if(base&&state.room.gateAt(base.x,base.y)){if(base.x-hero.x===-d[0]&&base.y-hero.y===-d[1])follow([{x:hero.x,y:hero.y}],false);return;}
   if(base){const next=keySteps(state.room,base,way),back=next.length===1&&next[0].x===hero.x&&next[0].y===hero.y;follow(back?next:[base,...next],next.length>1);return;}
   const next=keySteps(state.room,{x:hero.x,y:hero.y},way);
   // A blocked direction is still looked at; an older held key may carry on.
   if(next.length)follow(next,next.length>1);else state.look(d[0],d[1]);
  },
  // "自分へ" has no camera to move here: a soft ring shows where one stands,
  // and goes along with a traveller who is walking.
  locate(){canvas.focus({preventScroll:true});if(!state.transition)mark('here');},
  frame(now,reduced){
   const dt=last===null?0:(now-last)/1000;last=now;let to=null;if(state.active){lead(now);steer();to=exitAhead();prepareExit(to);rotate(Math.min(dt,.25));}state.update(dt,{paused:paused(),reduced});
   if(!state.active)return;
   const sound=water.update(fixedListeningPosition(state),now,!paused()&&audible());onAmbient(sound.levels,sound.events);
   canvas.setAttribute('aria-busy',String(!!state.transition||state.hero.path.length>0));
   // Every display frame while something travels (at most about 100 a second),
   // the frame on which it stops, and a calm 24 a second otherwise.
   for(let i=marks.length-1;i>=0;i--)if(now-marks[i].at>MARK_MS[marks[i].kind])marks.splice(i,1);
   const moving=!!state.transition||state.hero.moving||marks.length>0&&!reduced,rest=moving||wasMoving?10:1000/24-2;if(now-paintAt<rest){prepareBoards(now,to);return;}paintAt=now;wasMoving=moving;
   c.setTransform(screen.dpr,0,0,screen.dpr,0,0);c.fillStyle='#b6d5d7';c.fillRect(0,0,screen.w,screen.h);
   // Exit names rise on arrival and near their exit, then settle away.
   const since=now-enteredAt,end=state.hero.path.at(-1),gate=end&&state.room.gateAt(end.x,end.y),stone=state.hero.arrival?.kind==='return';
   const labels={arrival:reduced?(since<2600?1:0):Math.max(0,Math.min(1,1-(since-1800)/900)),target:gate?gate.direction:stone?'stone':null};
   const hero=state.hero,figure=state.transition||reduced?hero:{...hero,px:hero.px+hero.lean.x,py:hero.py+hero.lean.y};
   drawFixedRoom(c,state.room,figure,screen,reduced?0:now,{rooms:state.rooms,transition:state.transition,destination:contact?.hold?null:state.hero.path.at(-1),labels,live:{clock:now},marks:marks.map(m=>({...m,...m.kind==='here'&&{x:figure.px*32+16,y:figure.py*32+24},t:reduced?null:Math.max(0,Math.min(1,(now-m.at)/MARK_MS[m.kind]))}))});
   if(state.hero.moving)prepareBoards(now,to);
  },
  drawMap(mini,zoneList){
   const chart=fixedChartSize();mini.width=810;mini.height=mini.width*chart.h/chart.w;mini.style.aspectRatio=String(chart.w/chart.h);mini.style.setProperty('--atlas-aspect',chart.w/chart.h);const g=mini.getContext('2d'),s=mini.width/chart.w;g.clearRect(0,0,mini.width,mini.height);g.fillStyle='#c9dce0';g.fillRect(0,0,mini.width,mini.height);
   const mapWidth=Math.max(1,mini.getBoundingClientRect().width),fontScale=mini.width/mapWidth,font=Math.min(11,Math.max(8,(mapWidth/10-3)/2));
   // Terrain first, then a light veil over boards that are not one walk away,
   // so the current board and its exits read before the other 95 names.
   const near=new Set([state.room.id,...Object.values(state.room.connections)]);
   for(const r of state.rooms){const palette=fixedSource(r.sourceIndex??23).palette;for(let y=0;y<15;y++)for(let x=0;x<15;x++){const t=r.tileAt(x,y);if(t===' ')continue;g.fillStyle=t==='r'?'#496875':t==='w'?palette[2]:['h','t','d','o'].includes(t)?palette[3]:['=','s','b'].includes(t)?palette[1]:palette[0];g.fillRect((r.col*15+x)*s,(r.row*15+y)*s,s+.3,s+.3);}if(!near.has(r.id)){g.fillStyle='#e9eee666';g.fillRect(r.col*15*s,r.row*15*s,15*s,15*s);}}
   for(const id of near){const r=state.rooms.find(a=>a.id===id),current=id===state.room.id;g.lineWidth=(current?3:1.5)*fontScale;g.strokeStyle=current?'#2f5a62':'#6f938cbb';const inset=g.lineWidth/2;g.strokeRect(r.col*15*s+inset,r.row*15*s+inset,15*s-inset*2,15*s-inset*2);}
   for(const r of state.rooms){if(mapWidth<220&&r.id!==state.room.id)continue;const strong=near.has(r.id),size=font*fontScale;g.font=`${strong?'700 ':''}${size}px system-ui`;g.textAlign='center';g.textBaseline='top';g.lineWidth=2.5*fontScale;g.strokeStyle='#edf0e1';const label=r.chartName.slice(0,2),half=g.measureText(label).width/2+2*fontScale,labelX=Math.max(half,Math.min(mini.width-half,(r.col*15+7.5)*s)),labelY=r.row*15*s+2*fontScale;g.strokeText(label,labelX,labelY);g.fillStyle=strong?'#24474e':'#3d646ccc';g.fillText(label,labelX,labelY);}
   g.textBaseline='alphabetic';
   const hx=(state.room.col*15+state.hero.px+.5)*s,hy=(state.room.row*15+state.hero.py+.5)*s;g.fillStyle='#fae5a1';g.strokeStyle='#395f6b';g.lineWidth=2*fontScale;g.beginPath();g.arc(hx,hy,5*fontScale,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#395f6b';g.beginPath();g.arc(hx,hy,1.6*fontScale,0,Math.PI*2);g.fill();
   // Exits in compass order, with an arrow; the room name is never split from it.
   const arrows={N:'↑',E:'→',S:'↓',W:'←'};zoneList.replaceChildren();for(const d of ['N','E','S','W'].filter(d=>state.room.connections[d])){const id=state.room.connections[d],b=document.createElement('button');b.dataset.fixedExit=d;b.textContent=arrows[d]+' '+state.rooms.find(r=>r.id===id).name;b.setAttribute('aria-label',{N:'北',E:'東',S:'南',W:'西'}[d]+'、'+state.rooms.find(r=>r.id===id).name+'へ歩く');b.addEventListener('click',()=>{state.walkTo(gatePoint(d,state.room));document.querySelector('#mapPanel [data-close]').click();});zoneList.append(b);}
   document.getElementById('fixedDestinations')?.remove();
   const guide=document.createElement('details');guide.id='fixedDestinations';guide.className='fixed-destinations';
   const heading=document.createElement('summary');heading.textContent='旅の行き先';guide.append(heading);
   const intro=document.createElement('p');intro.textContent='遠くの景色を選んで、まずはひとつ隣の土地へ。道中の寄り道も、ご自由に。';guide.append(intro);
   for(const goal of WALKING_DESTINATIONS){
    const leg=nextWalkingLeg(state.rooms,state.room.id,goal.id),card=document.createElement('section'),title=document.createElement('h3'),text=document.createElement('p');
    card.dataset.walkingDestination=goal.id;title.textContent=goal.title;text.textContent=leg.arrived?goal.arrival:goal.promise;card.append(title,text);
    if(leg.arrived){const here=document.createElement('span');here.textContent='この景色に到着';card.append(here);}
    else{const button=document.createElement('button'),next=state.rooms.find(r=>r.id===leg.nextId);button.dataset.fixedTrail=goal.id;button.textContent={N:'北',E:'東',S:'南',W:'西'}[leg.direction]+'・'+next.name+'から';button.setAttribute('aria-label',goal.title+'、まず'+button.textContent+'歩く');button.addEventListener('click',()=>{state.walkTo(gatePoint(leg.direction,state.room));document.querySelector('#mapPanel [data-close]').click();});card.append(button);}
    guide.append(card);
   }
   zoneList.after(guide);
  },
  mapTap(x,y,mini){const r=mini.getBoundingClientRect(),chart=fixedChartSize(),wx=(x-r.left)/r.width*chart.w,wy=(y-r.top)/r.height*chart.h,col=Math.floor(wx/15),row=Math.floor(wy/15),target=state.rooms.find(a=>a.col===col&&a.row===row);if(!target)return;
   const room=state.room;
   if(target===room){
    // The chart is small: a tap on this board goes to the nearest open ground.
    const p={x:Math.floor(wx)%15,y:Math.floor(wy)%15};if(state.walkTo(p))return;
    const near=[];for(let y=1;y<14;y++)for(let x=1;x<14;x++)if(room.walkable(x,y)&&!room.gateAt(x,y))near.push({x,y});
    near.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).some(q=>state.walkTo(q));return;
   }
   // Any other board: walk out by the next real exit towards it, one board at
   // a time, like the destinations of the paper map. Nothing is remembered.
   const d=Object.keys(room.connections).find(d=>room.connections[d]===target.id)||nextWalkingLeg(state.rooms,room.id,target.id).direction;
   if(d)state.walkTo(gatePoint(d,room));
  }
 };
 return view;
}
