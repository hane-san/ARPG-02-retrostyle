import {CORE_SKY_STUDIES,drawLandscapeSky} from './landscape-sky.js';
import {createFixedScreenView} from './fixed-screen-view.js';
import {FIXED_START_CUE} from './fixed-screens.js';
import {TRIAL_WAYSTONE,createTrialBag,placeTrialTraveller} from './trial-travel.js';
import {drawLandscapeFeet,drawLandscapeCanopies} from './landscape-objects.js';
import {westernAt} from './western-world.js';
import {createWesternLight,drawWesternSky,drawWesternWeather} from './western-art.js';
import {createPilgrimTrails,drawPilgrimTrails,pilgrimStepTile} from './pilgrimage-ground.js';
import {turnPilgrimPlay,pilgrimPlayHandle} from './pilgrimage-play.js';
import {turnPilgrimToy} from './pilgrimage-toys.js';
import {drawForestCanopies} from './forest-market-art.js';
import {makePilgrimageWorld,pilgrimFloor,pilgrimQuiet,pilgrimSiteOpacity,pilgrimArtHit} from './pilgrimage-world.js';
import {drawPilgrimTile,drawPilgrimSite,drawPilgrimDecor,drawPilgrimOutlook,pilgrimTileColor} from './pilgrimage-art.js';
import {imperialResponse,imperialPhase,createImperialListening,imperialWalkableFloor} from './journey-imperial.js';
import {drawImperialOutlook} from './journey-imperial-art.js';
import {W as TIDAL_W,H as TIDAL_H,TILE,ZONES as TIDAL_ZONES,SITES as TIDAL_SITES,NPCS as TIDAL_NPCS,BRIDGES as TIDAL_BRIDGES,START,makeWorld,findPath,nearestWalkable,routeWalk} from './world.js';
import {SILK_W,SILK_H,SILK_ZONES,SILK_SITES,SILK_NPCS,SILK_BRIDGES,makeSilkWorld,silkPath} from './silk-world.js';
import {drawSilkTile,drawSilkSite,SILK_PALETTE} from './silk-art.js';
import {SILK_TALK,SILK_ASIDES} from './silk-dialogue.js';
import {MUSIC_LIBRARY,createMusic} from './music.js';
import {createAudio} from './audio.js';
import {drawSrpgUnit} from './sprite-srpg.js';
import {drawVillager} from './sprite-villager.js';
import {limitCamera,easeEdgeCamera,smoothPanCamera,PAN_SENSITIVITY,JOURNEY_PAN_SENSITIVITY} from './camera-limits.js';
import {pickZoneTrack} from './zone-music.js';
import {TALK,SITE_ASIDES} from './dialogue-data.js';
import {makePrototypeWorld} from './prototype-world.js';
import {makeJourneyWorld,routeJourneyWalk} from './journey-world.js';
import {activateRuinsDevice} from './journey-ruins.js';
import {drawJourneyTile,drawJourneySite,drawJourneyAtmosphere,JOURNEY_PALETTE} from './journey-art.js';
import {createJourneyMusicDirector,pickJourneyTrack,pickJourneyArrivalTrack} from './journey-music.js';
import {createJourneyView} from './journey-view.js';
import {installJourneyUI} from './journey-ui.js';
import {createJourneyFoley} from './journey-foley.js';
import {journeySoundSources} from './journey-curios.js';
import {createAmbienceDirector} from './journey-ambience.js';
import {resolveGameMode,useComposedCamera,useFixedDefault} from './game-mode.js';
import {createJourneyCamera,journeyCameraScene,easeJourneyCamera,easeJourneyFollowCamera,createPilgrimageFollower} from './journey-camera.js';
import {createDeadzonePilgrimageFollower} from './journey-deadzone-camera.js';
import {createTyper} from './dialogue-typer.js';
import {walkSpeed} from './walk-speed.js';
import {pickJourneyTap} from './journey-tap.js';
import {createMazeTrial} from './journey-maze-trial.js';

const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('worldCanvas'),ctx=canvas.getContext('2d',{alpha:false});
const gameMode=resolveGameMode(window.location.search);
const JOURNEY_MODE=gameMode==='journey';
const modeParams=new URLSearchParams(window.location.search);
const PREVIOUS_ATLAS=modeParams.get('atlas')==='previous'||modeParams.get('maze')==='turns';
const PILGRIMAGE_MODE=JOURNEY_MODE&&!PREVIOUS_ATLAS;
// #108 adopts the composed follower; ?camera=directional keeps the former one.
const DEADZONE_CAMERA_TRIAL=PILGRIMAGE_MODE&&useComposedCamera(window.location.search);
// 2026-11-12: the screen-switching atlas is the default entrance (?walk=1 keeps
// the connected pilgrimage). The connected world stays loaded underneath it.
const FIXED_DEFAULT=PILGRIMAGE_MODE&&useFixedDefault(window.location.search);
const mazeTrial=JOURNEY_MODE?createMazeTrial(PILGRIMAGE_MODE?'':window.location.search):null;
const PROTOTYPE_MODE=gameMode==='prototype';
const worlds={tidal:JOURNEY_MODE?null:PROTOTYPE_MODE?makePrototypeWorld():makeWorld(),silk:null,journey:JOURNEY_MODE?(PILGRIMAGE_MODE?makePilgrimageWorld():makeJourneyWorld()):null};
let currentWorldId=JOURNEY_MODE?'journey':'tidal',world=worlds[currentWorldId];
// Small art pieces are things to inspect, not places: they never inflate the discovery count (Issue #51).
const isCurio=site=>site.kind==='art'||site.kind==='trial';
const DISCOVERY_TOTAL=JOURNEY_MODE||PROTOTYPE_MODE?world.sites.filter(s=>!isCurio(s)).length:TIDAL_SITES.length+SILK_SITES.length;
let W=world.w,H=world.h,ZONES=world.zones,SITES=world.sites,NPCS=world.npcs,BRIDGES=world.bridges;
const storage={
 getItem(k){try{return localStorage.getItem('tidal-atlas:'+k);}catch{return null;}},
 setItem(k,v){try{localStorage.setItem('tidal-atlas:'+k,v);}catch{}}
};
const music=createMusic(storage),sfx=JOURNEY_MODE?createJourneyFoley(storage):createAudio(storage);
const ambience=JOURNEY_MODE?createAmbienceDirector(journeySoundSources(SITES)):null;
const spawn=world.start||START;
const hero={x:spawn.x,y:spawn.y,px:spawn.x,py:spawn.y,face:'down',path:[],arrival:null,stride:0,moving:false,speed:6.15};
mazeTrial?.arrive(spawn);
// The older worlds keep their original single pace; Issue #44 tunes the journey.
const CLASSIC_WALK_SPEED=6.15;
const journeyCamera=JOURNEY_MODE?createJourneyCamera({regional:PILGRIMAGE_MODE}):null;
const camera={x:(spawn.x+.5)*TILE,y:(spawn.y+.5)*TILE,zoom:journeyCamera?.target||1.25};
const pilgrimageFollow=DEADZONE_CAMERA_TRIAL?createDeadzonePilgrimageFollower():createPilgrimageFollower(),pilgrimTrails=createPilgrimTrails();
const journeyMusic=JOURNEY_MODE?createJourneyMusicDirector(PILGRIMAGE_MODE?{settleMs:650,minHoldMs:1600}:undefined):null;
const imperialListening=JOURNEY_MODE&&!PILGRIMAGE_MODE?createImperialListening():null;
let imperialQuiet=false;
const journeyView=JOURNEY_MODE?createJourneyView(stage,world):null;
let panTarget=null;
let screen={w:1,h:1,dpr:1},last=0,zoneId='',noticeTimer=0,dialogue=null,readingPress=null;
const westernLight=createWesternLight();
const trialBag=PILGRIMAGE_MODE?createTrialBag(world):null;let trialUsed=false;
let fixedOrigin=null;
const fixedTrial=PILGRIMAGE_MODE?createFixedScreenView({stage,paused:()=>!!dialogue||isPanelOpen()||document.hidden,
 audible:()=>sfx.enabled&&sfx.volume>0,onAmbient:(levels,events)=>sfx.ambience(levels,events),
 onCue:(cue,quiet)=>{trackSelect.value=cue;imperialQuiet=quiet;applyTrack({quick:true});},
 onRotate:cue=>{trackSelect.value=cue;applyTrack();},listening:()=>music.enabled&&music.volume>0,
 onPrepare:(cue,quiet)=>{if(quiet||!music.enabled)return;const [id,phase]=cue.split(':').map(Number);music.prepare(id,phase);},
 onPlace:r=>{$('zoneName').textContent=r.name;$('zoneSub').textContent=r.areaName;showAreaCard(r);},
 onTalk:(name,lines)=>openDialogue(name,fixedTrial?.room?.areaName||'旅の途中',lines),onReturn:returnFromFixed,
 onRead:()=>{if(dialogue)dialogueInput();},onStep:(d,t)=>sfx.step(d,t)}):null;
const discovered=new Set(),visitedZones=new Set(),cache=new Map(),CHUNK=16,MAX_CHUNKS=42;
const palette={'~':'#497d93','.':'#8d9f7c',',':'#cbbc96',f:'#567864','=':'#baa986','+':'#ae987a',s:'#98b0b0',n:'#576d88',p:'#b7a993','#':'#58605d',M:'#9eb88a',A:'#aa986e',R:'#7f9188',F:'#3e6559',G:'#73a49e',P:'#d1d4c5',C:'#77adb7',D:'#d2b78e',T:'#bc856d',Q:'#789e9f',B:'#496d78',K:'#424563',E:'#528eae'};
// The previous two worlds remain explicitly available; the grassland journey is the current entrance.
if(PROTOTYPE_MODE){
 $('worldTitle').textContent='潮環・小さな旅';
 $('atlasTitle').textContent='小さな旅の地図';
 document.querySelector('.brand small').textContent='TIDAL ATLAS · SMALL JOURNEY';
 document.querySelector('.discover small').textContent='PLACES TO FIND';
 document.querySelector('.map-hint').textContent='森と港の4つの場所を探す · タップで歩く';
 $('worldCanvas').setAttribute('aria-label','小さな旅。森と旧港の探索マップ');
 $('mapPanel').querySelector('p.secondary').textContent=
  '森と旧港をつなぐ橋を歩いて、4つの場所を探してみましょう。地図や地区名をタップすると、そこまで歩きます。';
 $('helpPanel').querySelector('.sheet p').textContent=
  'これは潮環群島の小さな探索プロトタイプです。森と港を歩き、気になる4つの建物を訪ねてみましょう。目的地のタップ・地図・ドラッグ・NPCとの会話は通常版と同じです。';
}
if(JOURNEY_MODE){
 document.body.classList.add('journey-mode');
 const style=document.createElement('link');style.rel='stylesheet';style.href='./journey.css';document.head.append(style);
 $('worldTitle').textContent='小さく壮大な旅';
 $('atlasTitle').textContent='風と湖をめぐる地図';
 document.querySelector('.brand small').textContent='TIDAL ATLAS · A SMALL, VAST JOURNEY';
 document.querySelector('.discover small').textContent='PLACES ALONG THE WAY';
 document.querySelector('.map-hint').textContent='';
 $('worldCanvas').setAttribute('aria-label','中央アジアの地形に着想した、草原と湖を歩く試遊マップ');
 $('mapPanel').querySelector('p.secondary').textContent=
  PILGRIMAGE_MODE?'湖を巡る道に加え、西の宿道から雪嶺、温室、空の集落、段畑へ。遠原の先には並木道と水辺が続きます。地図の土地名から自由に歩けます。':'湖の東に赤い峡谷、雲上の高地、逆流する川、玻璃の町、雨の湿原、白い旧水底が続きます。好きな道を選んでください。';
 $('helpPanel').querySelector('.sheet p').textContent=
  PILGRIMAGE_MODE?'白い船着場から草原、水を渡す庭、赤い裂け目、高地、列石へ。乾いた七段と舟の原を経て湖を巡ると、分水嶺の奥から扉のない殿、帝都、最後の器へ道が続きます。西の宿道からは雪山を望む崖道、温室や風車、空の段畑、遠原へ。崖道では少し立ち止まると、青空がゆっくり夕暮れになります。':'白い橋から円い草原へ。湖の東側へ渡れば、赤い崖、雲上の寺、逆流する川、淡い光の街、葦の湿原、白い旧水底へ。道順は自由です。高台では少し立ち止まって遠景もどうぞ。';
 const helpParagraphs=$('helpPanel').querySelectorAll('.sheet > p');
 helpParagraphs[1].textContent='地面や地図で行き先を選ぶと、主人公が道を探して歩きます。途中でも行き先を変えられます。建物や人を選ぶと、そのそばまで歩いて向かいます。';
 helpParagraphs[2].textContent='歩行中はカメラが道の先へ追従し、地面や地図のタップで行き先を変えられます。止まっている間は指で軽快になめらかに見回せます。屋外は少し引いた同じ画角で歩けます。特別な展望地点だけ遠くへ広がり、将来の屋内では近い画角になります。';
 helpParagraphs[3].textContent='訪れた場所の記録は、この画面を開いているあいだだけ残ります。';
 // While the screen-switching journey is shown, connected-world notes step aside.
 if(PILGRIMAGE_MODE)helpParagraphs.forEach(p=>p.classList.add('walk-help'));
 if(PILGRIMAGE_MODE){
  const compare=document.createElement('p');compare.className='secondary camera-trial-links walk-help';
  compare.append('カメラ比較試作：',document.createElement('br'));
  for(const [href,label,composed] of [['./?walk=1','落ち着いた追従（標準）',true],['./?camera=directional','以前の追従（比較）',false]]){
   const link=document.createElement('a');link.href=href;link.textContent=label;
   if(DEADZONE_CAMERA_TRIAL===composed)link.setAttribute('aria-current','page');
   compare.append(link,document.createTextNode('　'));
  }
  compare.append(document.createElement('br'),'比較切替では再読込され、現在の旅の位置は引き継がれません。');
  $('helpPanel').querySelector('.sheet').append(compare);
  const trialHelp=document.createElement('p');trialHelp.className='secondary walk-help';trialHelp.textContent='船着場の待合のそばに、試遊用の道標があります。19の土地からランダムに選び、着いた先で普通に歩けます。';
  const back=document.createElement('button');back.id='trialHelpReturn';back.className='line-btn';back.textContent='試遊の道標へ戻る';back.hidden=true;back.addEventListener('click',()=>performTrialWarp({id:'pilgrim-0',name:'白い船着場',...TRIAL_WAYSTONE.entrance}));
  $('helpPanel').querySelector('.sheet').append(trialHelp,back);
  const actions=document.createElement('div');actions.id='trialActions';actions.className='trial-actions';actions.hidden=true;actions.setAttribute('role','group');actions.setAttribute('aria-label','試遊の移動');
  for(const [action,id,text] of [['random','trialJump','ランダムに飛ぶ'],['return','trialReturn','船着場に戻る'],['fixed','fixedEnter','画面切替の旅へ']]){const button=document.createElement('button');button.id=id;button.dataset.trialAction=action;button.textContent=text;actions.append(button);}
  $('dialogue').append(actions);
  const fixedHelp=document.createElement('p');fixedHelp.className='secondary fixed-help';fixedHelp.hidden=true;fixedHelp.textContent=FIXED_DEFAULT?'景色ごとに画面が切り替わる旅です。見えている場所をタップするとそこまで歩き、指を置いたままにすると、離すまでその方へ歩き続けます。端へ続く道からは隣へ渡れます。PCでは矢印キーかWASDで歩き（二つ同時で斜め）、Enterで隣の人に話しかけます。音楽は、となり合う数枚の土地をまとめたエリアごとに流れ、同じエリアにいるあいだは途切れません。茂みや岩の陰、飛び石の先、道しるべのそばには小さな発見もあります。中央の分水庭から、西は水路、北は乾いた器、東は石壁、南は畑へ。地図にはつながる道が描かれています。下のボタンか分水庭・旧集落の道標から、つながった一枚の大地を歩く以前の旅へ移れます。':'ここは、景色ごとに画面が切り替わる比較用の枝道です。見えている道をタップし、端へ続く道から隣へ渡れます。中央の分水庭から、西は水路、北は乾いた器、東は石壁、南は畑へ。裂け目では、見える対岸へ上側から回れます。最北の道には広い空が続きます。地図にはつながる道が描かれています。分水庭か旧集落の帰りの道標、または下のボタンから元の場所へ戻れます。元の世界では、いつもの歩き方に戻ります。';
  const fixedReturn=document.createElement('button');fixedReturn.id='fixedReturn';fixedReturn.className='line-btn';fixedReturn.textContent=FIXED_DEFAULT?'つながった大地を歩く（以前の旅）':'元の場所へ戻る';fixedReturn.hidden=true;fixedReturn.addEventListener('click',returnFromFixed);$('helpPanel').querySelector('.sheet').append(fixedHelp,fixedReturn);
  const fixedHelpEnter=document.createElement('button');fixedHelpEnter.id='fixedHelpEnter';fixedHelpEnter.className='line-btn';fixedHelpEnter.textContent='画面切替の旅へ';fixedHelpEnter.addEventListener('click',enterFixed);$('helpPanel').querySelector('.sheet').append(fixedHelpEnter);
 }
 const mazeHelp=document.createElement('p');mazeHelp.className='secondary';
 mazeHelp.innerHTML='<strong>迷路の歩き方を比べる</strong><br>'+
  (mazeTrial.enabled?'Bを試遊中。南西の風蝕迷路では、まだ歩いていない曲がり角で止まります。先へはもう一度行き先を選んでください。地図からの徒歩はいつもどおり。覚えた道はこの画面を開いているあいだだけ残ります。':'Aでは今までどおり、選んだ場所まで道を探して歩きます。Bでは南西迷路の曲がり角で、先を選び直す歩き方を試せます。')+
  '<span class="maze-trial-links"><a href="./">A：今までの歩き方</a><a href="./?maze=turns">B：迷路の角で立ち止まる</a></span>';
 if(!PILGRIMAGE_MODE){mazeHelp.querySelectorAll('a')[0].href='./?atlas=previous';mazeHelp.querySelectorAll('a')[1].href='./?atlas=previous&maze=turns';$('helpPanel').querySelector('.sheet').append(mazeHelp);}
 $('musicPanel').querySelector('p.secondary').textContent=
  '土地ごとの曲が流れます。原曲68曲と追加曲から、好きな一曲を選ぶこともできます。';
 installJourneyUI();
}
const modeNav=document.createElement('p');
modeNav.className='secondary mode-nav';
for(const [mode,href,label] of [
 ['normal','./?mode=classic','以前の広い世界を歩く'],
 ['prototype','./?prototype=1','小さな旅を試す（台場ミニ版）'],
 ['journey','./?journey=1','草原と湖の旅を試す（新マップ）']
]){
 if(mode===(JOURNEY_MODE?'journey':PROTOTYPE_MODE?'prototype':'normal'))continue;
 if(modeNav.children.length)modeNav.append(document.createElement('br'));
 const link=document.createElement('a');link.href=href;link.textContent=label;link.style.color='#fff0b1';modeNav.append(link);
}
$('helpPanel').querySelector('.sheet').append(modeNav);
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
function confineCamera(x=camera.x,y=camera.y,margin=.65){
 const bounded=limitCamera({x,y},{x:hero.px,y:hero.py},
  {width:screen.w,height:screen.h,zoom:camera.zoom},{width:W*TILE,height:H*TILE,tile:TILE},margin);
 camera.x=bounded.x;camera.y=bounded.y;
}
// Glide back with the drag easing; a one-frame jump of a whole screen loses the traveller.
function centerCamera(){
 if(fixedTrial?.active){fixedTrial.locate();return;}
 // Travel is always guided by the route camera, including from the atlas.
 if(hero.path.length){panTarget=null;return;}
 if(PILGRIMAGE_MODE)pilgrimageFollow.reset();
 panTarget={x:(hero.px+.5)*TILE,y:(hero.py+.5)*TILE};
}
const hash=(x,y)=>{let n=Math.imul(x+23,374761393)+Math.imul(y+51,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
function line(c,points,color,width=2){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
function toast(message){
 const notice=$('toast'),label=document.querySelector('.zone-label');
 notice.textContent=message;notice.style.top='';
 // Drop the notice below the location card whenever the centred notice would cover it.
 const covers=!JOURNEY_MODE&&label?.parentElement===stage&&
  (stage.clientWidth-notice.offsetWidth)/2<label.offsetLeft+label.offsetWidth+8;
 if(covers)notice.style.top=(label.offsetTop+label.offsetHeight+8)+'px';
 notice.classList.add('show');
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.classList.remove('show'),2300);
}
function resize(options={}){
 const r=stage.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 screen={w:r.width,h:r.height,dpr};
 canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
 if(fixedTrial?.active)fixedTrial.resize(screen);else confineCamera(camera.x,camera.y,options?.preserveFrame ? .08 : .65);
 if(fixedTrial&&!fixedTrial.active)fixedTrial.resize(screen);
 if(JOURNEY_MODE&&dialogue)placeJourneyDialogue();
}
const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
observer?.observe(stage);window.addEventListener('resize',resize);resize();

function paintTile(c,x,y,t){
 if(PILGRIMAGE_MODE){drawPilgrimTile(c,x,y,t,world);return;}
 if(currentWorldId==='journey'){drawJourneyTile(c,x,y,t,world);return;}
 if(currentWorldId==='silk'){drawSilkTile(c,x,y,t);return;}
 const px=x*TILE,py=y*TILE,n=hash(x,y),n2=hash(y,x);
 rect(c,px,py,32,32,palette[t]||'#7b8c79');
 if(t==='~'){
  rect(c,px,py+23,32,1,'#376e85');
  rect(c,px+Math.floor(n*16),py+9,12,1,'#8eb5b5');
  rect(c,px+Math.floor(n2*18),py+19,8,1,'#73a9b6');
  if(n>.82)rect(c,px+14,py+28,6,1,'#b3c9c2');
 }else if(t===','){
  rect(c,px+Math.floor(n*25),py+Math.floor(n2*25),3,2,'#e0d2aa');
  if(n>.74)rect(c,px+16,py+19,6,2,'#b3a47e');
 }else if(t==='.'||t==='f'){
  for(let i=0;i<4;i++)
   rect(c,px+Math.floor(hash(x+i,y)*27),py+Math.floor(hash(x,y+i)*27),2,3,t==='f'?'#3b6952':'#748e65');
  if(t==='f'){
   rect(c,px+13,py+18,5,13,'#735c49');
   rect(c,px+4,py+8,25,15,'#294f42');
   rect(c,px+8,py+3,19,14,'#3d6f55');
   rect(c,px+14,py+5,10,6,'#72966d');
  }else if(n>.86){
   rect(c,px+12,py+17,2,8,'#446d49');
   rect(c,px+7,py+15,10,7,'#e6d6b5');
   rect(c,px+10,py+12,5,4,'#f8e6c5');
  }
 }else if(t==='='||t==='p'){
  rect(c,px,py,32,1,t==='='?'#8f8067':'#8a8a80');
  rect(c,px,py+16,32,1,'#988974');
  rect(c,px+(x%2)*14,py,1,16,'#9e8f77');
  rect(c,px+((x+1)%2)*13,py+16,1,16,'#a49a82');
  if(n>.91)rect(c,px+12,py+6,5,2,'#e0c8a0');
 }else if(t==='s'||t==='n'){
  rect(c,px,py+31,32,1,t==='n'?'#3a576b':'#738d98');
  rect(c,px+31,py,1,32,t==='n'?'#3b5a72':'#76969e');
  if((x+y)%4===0)rect(c,px+11,py+12,10,1,t==='n'?'#659bb7':'#d4d9c7');
  if(t==='n'&&n>.72){
   rect(c,px+5,py+5,4,4,'#3b7e82');rect(c,px+6,py+6,2,2,'#6fe4cd');
  }
 }else if(t==='+'){
  rect(c,px,py,32,32,'#9b8b71');
  for(let j=0;j<32;j+=8)rect(c,px,py+j,32,1,'#d5bc8e');
  if((x+y)%3===0)rect(c,px+7,py+4,18,2,'#c6c1aa');
 }
 // Fine-grained scene changes: each coherent region has its own architecture,
 // planting and street furniture. All overlays are decorative, not obstacles.
 if(t==='M'){
  rect(c,px+3,py+3,26,26,'#abc69830');
  for(let i=0;i<4;i++){
   const fx=px+6+Math.floor(hash(x+i*7,y)*20),fy=py+5+Math.floor(hash(x,y+i*7)*20);
   rect(c,fx,fy,2,8,'#4b846b');rect(c,fx-3,fy,7,4,i%2?'#f0d5ae':'#f3bfc6');rect(c,fx-1,fy+1,2,2,'#ffe4ad');
  }
 }else if(t==='A'||t==='F'){
  const dark=t==='F';
  rect(c,px+13,py+17,6,14,dark?'#3c544b':'#785744');
  rect(c,px+4,py+9,25,15,dark?'#204d4b':'#a25e46');
  rect(c,px+8,py+3,18,15,dark?'#356f5d':'#d49252');
  rect(c,px+13,py+5,9,5,dark?'#72a78a':'#efc07a');
 }else if(t==='R'){
  rect(c,px+2,py+14,28,16,'#67786f');rect(c,px+5,py+16,22,12,'#a6aaa0');
  rect(c,px+8,py+2,5,21,'#c1bfad');rect(c,px+19,py+6,5,18,'#b3b4a4');
  rect(c,px+5,py+1,12,5,'#d8d0bc');rect(c,px+16,py+4,11,5,'#a6b7a7');
  rect(c,px+12,py+26,8,4,'#567e69');
 }else if(t==='G'){
  rect(c,px+2,py+3,28,26,'#b9d4c777');
  rect(c,px+3,py+4,26,2,'#e1eee0');rect(c,px+4,py+24,24,2,'#6f8c9a');
  rect(c,px+12,py+8,9,16,'#428476');rect(c,px+7,py+12,18,8,'#5fa28a');
  rect(c,px+15,py+11,3,3,'#cae2bc');
 }else if(t==='P'){
  for(let i=0;i<3;i++)rect(c,px,py+i*11,32,1,'#a4ada8');
  rect(c,px+(x%2)*16,py,1,32,'#a8b7b4');
  if(n>.56){
   c.strokeStyle='#80b0ae';c.lineWidth=2;c.beginPath();c.arc(px+16,py+16,9,0,Math.PI*2);c.stroke();
   rect(c,px+13,py+12,6,9,'#78bcc7');
  }
 }else if(t==='C'){
  rect(c,px+2,py+3,28,25,'#a8cdd2');rect(c,px+4,py+5,24,21,'#5a9eaf');
  rect(c,px+3,py+27,26,3,'#d5e8de');
  rect(c,px+7,py+11,12,1,'#d8eee2');rect(c,px+13,py+19,10,1,'#98c8c7');
 }else if(t==='D'){
  for(let i=0;i<4;i++)rect(c,px+(i*9+x%3)%29,py+(i*11+y%7)%29,7,2,'#e9d1a6');
  if(n>.65){rect(c,px+5,py+12,23,4,'#796f5e');rect(c,px+9,py+16,2,10,'#6b6558');rect(c,px+22,py+16,2,10,'#6b6558');}
 }else if(t==='T'){
  for(let i=0;i<3;i++)rect(c,px,py+i*10,32,1,'#d6aa86');
  rect(c,px+16,py+3,2,7,'#7d625d');rect(c,px+9,py+14,2,6,'#846b5e');
  if(n>.74){rect(c,px+12,py+20,8,9,'#708370');rect(c,px+13,py+18,6,3,'#6d9776');}
 }else if(t==='Q'){
  rect(c,px+2,py+2,28,28,'#8eada1');
  for(let i=0;i<4;i++)rect(c,px+(i*8),py+14,7,2,'#c9ccac');
  rect(c,px+14,py,4,32,'#5f8c9c');rect(c,px+15,py+4,2,10,'#c5e2d5');
 }else if(t==='B'){
  rect(c,px+6,py+12,20,15,'#285966');rect(c,px+12,py+9,9,20,'#296f70');
  rect(c,px+4,py+16,9,6,'#419c9d');
  rect(c,px+13,py+7,7,9,'#75e2cb');rect(c,px+19,py+19,6,7,'#8ccad3');
  rect(c,px+4,py+10,2,2,'#d4ebbf');
 }else if(t==='K'){
  for(let i=0;i<3;i++)rect(c,px,py+i*12,32,1,'#547086');
  rect(c,px+15,py,2,32,'#7594a7');rect(c,px+2,py+3,7,2,'#7f71af');
  if(n>.66){rect(c,px+25,py+7,4,14,'#e5a5cb');rect(c,px+24,py+6,6,2,'#afd6d0');}
 }else if(t==='E'){
  rect(c,px+1,py+1,30,30,'#386b87');
  rect(c,px+4,py+4,24,1,'#92c9d1');rect(c,px+4,py+27,24,1,'#92c9d1');
  rect(c,px+15,py+5,2,22,'#72c8ce');
  rect(c,px+10,py+15,12,2,'#8be0cc');
  rect(c,px+14,py+14,4,4,'#d2eac5');
 }
}
function chunk(cx,cy){
 const key=cx+','+cy;
 if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return value;}
 const cvs=document.createElement('canvas');cvs.width=CHUNK*TILE;cvs.height=CHUNK*TILE;
 // Both western skies and the northern cloud ridge need transparent chunks.
 const c=cvs.getContext('2d',{alpha:PILGRIMAGE_MODE});c.imageSmoothingEnabled=false;
 c.translate(-cx*CHUNK*TILE,-cy*CHUNK*TILE);
 for(let y=cy*CHUNK;y<Math.min(H,(cy+1)*CHUNK);y++)
  for(let x=cx*CHUNK;x<Math.min(W,(cx+1)*CHUNK);x++)paintTile(c,x,y,world.tileAt(x,y));
 cache.set(key,cvs);if(cache.size>MAX_CHUNKS)cache.delete(cache.keys().next().value);
 return cvs;
}
function bridgeArt(c,b,time){
 c.save();
 if(b.id==='starwind-near'){
  // A small luminous wooden footbridge across the starting garden's stream.
  const x=b.x1*TILE,y=b.y1*TILE,w=(b.x2-b.x1+1)*TILE,h=(b.y2-b.y1+1)*TILE;
  rect(c,x,y-4,w,5,'#78999b');rect(c,x,y+h-1,w,5,'#78999b');
  for(let i=0;i<4;i++){const xx=x+8+i*37;rect(c,xx,y-9,5,13,'#e1c6a0');rect(c,xx,y+h-2,5,12,'#e1c6a0');}
  line(c,[[x,y-4],[x+w,y-4]],'#d3ece1',2);
  line(c,[[x,y+h+4],[x+w,y+h+4]],'#d3ece1',2);
  c.restore();return;
 }
 const x=b.x1*TILE,y=b.y1*TILE,w=(b.x2-b.x1+1)*TILE,h=(b.y2-b.y1+1)*TILE;
 if(b.axis==='h'){
  rect(c,x,y-7,w,6,'#425e6c');rect(c,x,y-6,w,2,'#c6c4aa');
  rect(c,x,y+h,w,6,'#425e6c');rect(c,x,y+h+1,w,2,'#c6c4aa');
  for(let px=x+10;px<x+w;px+=TILE*3){
   rect(c,px,y-10,5,13,'#5e6773');rect(c,px,y+h-3,5,13,'#5e6773');
   rect(c,px+1,y-13,3,4,'#ffe8ad');
  }
  const mid=x+w*.5;line(c,[[mid-80,y-7],[mid-25,y-90],[mid+25,y-90],[mid+80,y-7]],'#f6dcb3',3);
  line(c,[[mid-80,y+h+6],[mid-25,y+h+90],[mid+25,y+h+90],[mid+80,y+h+6]],'#688d95',2);
 }else{
  rect(c,x-7,y,6,h,'#466477');rect(c,x-6,y,2,h,'#ddd3b0');
  rect(c,x+w,y,6,h,'#466477');rect(c,x+w+1,y,2,h,'#ddd3b0');
  for(let py=y+8;py<y+h;py+=TILE*3){
   rect(c,x-10,py,13,5,'#657481');rect(c,x+w-3,py,13,5,'#657481');
   rect(c,x-12,py+1,4,3,'#f8d7a6');
  }
 }
 c.restore();
}
function drawSite(c,s,t){
 if(PILGRIMAGE_MODE){c.save();c.globalAlpha*=pilgrimSiteOpacity(world,s,hero);drawPilgrimSite(c,s,reduceMotion.matches?0:t,westernLight.phase);c.restore();return;}
 if(currentWorldId==='journey'){drawJourneySite(c,s,t);return;}
 if(currentWorldId==='silk'){drawSilkSite(c,s,t);return;}
 const x=s.x*TILE,y=s.y*TILE,w=s.w*TILE,h=s.h*TILE,mid=x+w/2;
 const night=s.kind==='arcology'||s.kind==='observatory'||s.kind==='wheel';
 c.save();
 rect(c,x+12,y+h-14,w-24,19,'#203b4b5c');
 if(s.kind==='castle'||s.kind==='oldport'){
  rect(c,x+10,y+34,w-20,h-55,'#9a9e93');
  rect(c,x+20,y+45,w-40,h-68,'#d6d1af');
  for(let dx=10;dx<w-15;dx+=38){
   rect(c,x+dx,y+26,23,16,'#a7b2a6');rect(c,x+dx+4,y+20,15,10,'#c7cbb7');
   rect(c,x+dx+10,y+65,5,15,'#496574');
  }
  rect(c,x+20,y+h-62,w-40,27,'#a6aca0');rect(c,mid-13,y+h-74,26,65,'#415662');
  rect(c,mid-9,y+h-68,18,58,'#344750');
  rect(c,mid-6,y+h-68,12,12,'#f0c9a5');
  for(let dx=42;dx<w-30;dx+=75)rect(c,x+dx,y+12,21,11,'#d7d7bf');
 }else if(s.kind==='windmill'){
  rect(c,x+55,y+105,w-110,h-123,'#e5d9b6');
  line(c,[[x+46,y+112],[mid,y+35],[x+w-46,y+112]],'#775d53',18);
  rect(c,mid-13,y+35,26,h-68,'#cabd9d');
  c.save();c.translate(mid,y+106);c.rotate(t*.00028);
  for(let j=0;j<4;j++){c.rotate(Math.PI/2);rect(c,-7,-114,14,100,'#f4ead2');rect(c,-3,-109,6,85,'#839596');}
  c.restore();
  rect(c,mid-13,y+h-52,26,42,'#4b5d5f');
 }else if(s.kind==='shrine'){
  rect(c,x+40,y+60,w-80,h-80,'#e6d8b4');
  rect(c,x+30,y+42,w-60,21,'#6f5457');
  line(c,[[x+20,y+45],[mid,y+8],[x+w-20,y+45]],'#ad7863',13);
  rect(c,mid-17,y+h-89,34,70,'#4b4748');
  rect(c,x+55,y+h-60,12,45,'#e8c8a3');
  rect(c,x+w-68,y+h-60,12,45,'#e8c8a3');
 }else if(s.kind==='museum'){
  rect(c,x+22,y+90,w-44,h-112,'#c2d5d5');rect(c,x+30,y+105,w-60,h-145,'#8ba8af');
  rect(c,x+13,y+48,w-26,35,'#e3e8d9');
  line(c,[[x+13,y+48],[mid,y+13],[x+w-13,y+48]],'#e9f0e6',17);
  for(let i=0;i<5;i++)rect(c,x+50+i*66,y+118,25,h-183,'#587986');
  rect(c,mid-24,y+h-92,48,74,'#355768');
 }else if(s.kind==='spire'){
  rect(c,mid-62,y+90,124,h-112,'#94adb5');
  rect(c,mid-47,y+67,94,h-100,'#dce5dc');
  line(c,[[mid-48,y+77],[mid,y-55],[mid+48,y+77]],'#b8d9da',25);
  rect(c,mid-12,y-81,24,53,'#f4eee1');
  for(let py=y+112;py<y+h-40;py+=30){rect(c,mid-40,py,80,9,'#5a8e9a');rect(c,mid-33,py+2,66,3,'#d5e8e4');}
  rect(c,mid-21,y+h-70,42,54,'#3d6073');
 }else if(s.kind==='exhibition'){
  rect(c,x+24,y+83,w-48,h-110,'#bdcac9');
  for(let i=0;i<5;i++){
   const xx=x+15+i*92;
   line(c,[[xx,y+78],[xx+45,y+7+i%2*15],[xx+92,y+78]],'#f3f0df',22);
   rect(c,xx+28,y+92,55,h-148,'#a3bbc2');
  }
  rect(c,mid-25,y+h-76,50,55,'#446779');
 }else if(s.kind==='market'){
  rect(c,x+22,y+65,w-44,h-88,'#98856f');
  for(let dx=18;dx<w-48;dx+=76){
   rect(c,x+dx,y+105,60,h-143,'#b8a589');
   line(c,[[x+dx-7,y+106],[x+dx+30,y+57],[x+dx+66,y+106]],(dx/76)%2<1?'#b35c59':'#e8ba79',16);
   rect(c,x+dx+8,y+h-82,44,29,'#574b47');rect(c,x+dx+10,y+h-103,40,11,'#ebbf75');
  }
  rect(c,mid-15,y+h-64,30,38,'#614743');
 }else if(s.kind==='dock'){
  rect(c,x+22,y+58,w-44,h-82,'#796f61');
  rect(c,x+36,y+90,w-72,h-120,'#c4b28e');
  for(let dx=40;dx<w-28;dx+=34)rect(c,x+dx,y+90,2,h-121,'#9f8c72');
  line(c,[[x+60,y+85],[x+60,y-35]],'#f3dec1',4);
  line(c,[[x+61,y-29],[x+143,y+64],[x+61,y+64]],'#e9e5d5',5);
  rect(c,mid-15,y+h-58,30,37,'#655244');
 }else if(s.kind==='wheel'){
  const radius=Math.min(w,h)*.38,cx=mid,cy=y+h*.42;
  c.strokeStyle='#7dd9db';c.lineWidth=11;c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.stroke();
  c.strokeStyle='#325f76';c.lineWidth=4;c.beginPath();c.arc(cx,cy,radius-9,0,Math.PI*2);c.stroke();
  for(let a=0;a<12;a++){
   const q=a*Math.PI/6;t=Number(t)||0;
   line(c,[[cx,cy],[cx+Math.cos(q)*radius,cy+Math.sin(q)*radius]],'#bbd8d5',2);
   rect(c,cx+Math.cos(q)*radius-6,cy+Math.sin(q)*radius-4,12,9,a%2?'#f9cd99':'#80b9cb');
  }
  line(c,[[cx,cy],[cx-90,y+h-28]],'#a3bcc3',12);line(c,[[cx,cy],[cx+90,y+h-28]],'#a3bcc3',12);
  rect(c,cx-64,y+h-43,128,24,'#456c81');
 }else if(s.kind==='arcology'){
  rect(c,x+22,y+72,w-44,h-100,'#52667a');
  for(let i=0;i<5;i++){
   const bx=x+15+i*79,bh=h-91-(i%3)*44;
   rect(c,bx,y+h-bh-33,61,bh,'#45677d');
   rect(c,bx+9,y+h-bh-43,43,22,'#8bc4c7');
   for(let yy=y+h-bh+12;yy<y+h-47;yy+=29)for(let xx=bx+8;xx<bx+58;xx+=19)rect(c,xx,yy,10,8,hash(xx,yy)>.35?'#74d6d9':'#a4b2bd');
   rect(c,bx+7,y+h-bh-48,48,8,'#67b9aa');
  }
  rect(c,mid-26,y+h-98,52,80,'#264a63');
 }else if(s.kind==='observatory'){
  rect(c,x+16,y+78,w-32,h-105,'#607e8e');
  c.fillStyle='#adcbd4';c.beginPath();c.ellipse(mid,y+76,w*.38,75,0,Math.PI,2*Math.PI);c.fill();
  line(c,[[mid-61,y+71],[mid+56,y+71]],'#dae9df',13);
  rect(c,mid-21,y+h-93,42,66,'#254960');
  for(let i=0;i<8;i++)rect(c,x+32+i*43,y+h-133,17,14,'#8bced8');
 }else{
  rect(c,x+25,y+70,w-50,h-90,night?'#506a82':'#a7aa93');
  rect(c,x+30,y+52,w-60,36,'#cbd0c0');rect(c,mid-25,y+h-70,50,53,'#375366');
 }
 // Shared entry marker: makes a faraway building recognisably interactive.
 const ex=s.entrance.x*TILE+16,ey=s.entrance.y*TILE+16;
 c.fillStyle='#fff2bf';c.beginPath();c.arc(ex,ey,6+Math.sin(performance.now()*.003)*2,0,Math.PI*2);c.fill();
 c.strokeStyle='#496d75';c.lineWidth=2;c.stroke();
 c.font='bold 13px system-ui';c.textAlign='center';c.lineWidth=4;
 c.strokeStyle='#21394a';c.strokeText(s.name,mid,y-21);
 c.fillStyle='#fff5d8';c.fillText(s.name,mid,y-21);
 c.restore();
}
function drawNpc(c,n,t){
 // Same body scale and footing as the explorer (Issue #59); costume colour tells NPCs apart.
 const x=n.x*TILE,y=n.y*TILE;
 const bob=Math.sin(t*.002+(n.x%6))*.65;
 c.save();c.translate(x,y-bob);
 drawVillager(c,0,0,n.color);
 c.font='bold 17px system-ui';c.textAlign='center';c.lineWidth=3;
 c.strokeStyle='#203747';c.strokeText('…',x*0+16,-4+Math.sin(t*.002)*2);
 c.fillStyle='#ffecb6';c.fillText('…',16,-4+Math.sin(t*.002)*2);
 c.restore();
}

function drawHero(c,t){
 const bob=PILGRIMAGE_MODE?(reduceMotion.matches?0:hero.moving?Math.abs(Math.sin(hero.stride*9))*1.5:Math.sin(t*.002)*.4):hero.moving?Math.abs(Math.sin(hero.stride*9))*2:Math.sin(t*.002)*.4;
 c.save();c.translate(0,-bob);
 drawSrpgUnit(c,{x:hero.px,y:hero.py,team:'ally',acted:false,type:'sword'});
 // Light-blue travel scarf distinguishes the sole playable explorer.
 const x=hero.px*TILE,y=hero.py*TILE;
 if(PILGRIMAGE_MODE&&hero.moving&&!reduceMotion.matches){const step=Math.sin(hero.stride*9);rect(c,x+10,y+27+step,4,2,'#456166');rect(c,x+19,y+27-step,4,2,'#456166');}
 rect(c,x+8,y+13,15,3,'#b8d9dc');rect(c,x+7,y+16,5,7,'#7dbac5');
 c.restore();
}
function drawDestination(c,t){
 if(hero.path.length<=1)return;
 const p=hero.path[hero.path.length-1],x=(p.x+.5)*TILE,y=(p.y+.5)*TILE;
 const pulse=JOURNEY_MODE&&reduceMotion.matches?0:Math.sin(t*.005);
 c.save();c.strokeStyle='#fff4c2';c.lineWidth=3;c.globalAlpha=.65+.25*pulse;
 c.beginPath();c.arc(x,y,11+pulse*2,0,Math.PI*2);c.stroke();
 c.fillStyle='#fff2ca';c.beginPath();c.moveTo(x,y-15);c.lineTo(x-4,y-22);c.lineTo(x+4,y-22);c.closePath();c.fill();c.restore();
}
function paint(t){
 ctx.setTransform(screen.dpr,0,0,screen.dpr,0,0);
 rect(ctx,0,0,screen.w,screen.h,'#46788f');
 ctx.save();ctx.translate(screen.w/2,screen.h/2);ctx.scale(camera.zoom,camera.zoom);
 ctx.translate(-camera.x,-camera.y);ctx.imageSmoothingEnabled=false;
 const left=Math.max(0,Math.floor((camera.x-screen.w/(2*camera.zoom))/TILE)-3),
  top=Math.max(0,Math.floor((camera.y-screen.h/(2*camera.zoom))/TILE)-3),
  right=Math.min(W-1,Math.ceil((camera.x+screen.w/(2*camera.zoom))/TILE)+3),
  bottom=Math.min(H-1,Math.ceil((camera.y+screen.h/(2*camera.zoom))/TILE)+3);
 if(PILGRIMAGE_MODE){drawWesternSky(ctx,camera,screen,westernLight.phase,reduceMotion.matches?0:t);for(const z of CORE_SKY_STUDIES)drawLandscapeSky(ctx,z,camera,screen,0,reduceMotion.matches?0:t);}
 for(let cy=Math.floor(top/CHUNK);cy<=Math.floor(bottom/CHUNK);cy++)
  for(let cx=Math.floor(left/CHUNK);cx<=Math.floor(right/CHUNK);cx++)
   ctx.drawImage(chunk(cx,cy),cx*CHUNK*TILE,cy*CHUNK*TILE);
 if(PILGRIMAGE_MODE)drawWesternWeather(ctx,world,hero,camera,screen,reduceMotion.matches?0:t,westernLight.phase);
 for(const b of BRIDGES)
  if(b.x1<=right&&b.x2>=left&&b.y1<=bottom&&b.y2>=top)bridgeArt(ctx,b,t);
 if(PILGRIMAGE_MODE)drawPilgrimTrails(ctx,pilgrimTrails.visible(t),t);
 if(PILGRIMAGE_MODE){drawPilgrimDecor(ctx,world,{left,right,top,bottom});drawLandscapeFeet(ctx,world,{left,right,top,bottom});}
 else if(JOURNEY_MODE)drawJourneyAtmosphere(ctx,{left,right,top,bottom},t);
 // Landmarks marking the portals at the far end of each bridge.
 for(const portal of world.transitions||[]){
  if(portal.x<left||portal.x>right||portal.y<top||portal.y>bottom)continue;
  const px=(portal.x+.5)*TILE,py=(portal.y+.5)*TILE;
  const glow=6+2*Math.sin(t*.003);
  ctx.save();ctx.fillStyle='#d8fff1a0';ctx.beginPath();ctx.arc(px,py,glow,0,Math.PI*2);ctx.fill();
  ctx.textAlign='center';ctx.font='bold 13px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#344d57';
  const label=currentWorldId==='tidal'?'星風回廊 ⇢':'⇠ 潮環群島';
  ctx.strokeText(label,px,py-24);ctx.fillStyle='#fff0cd';ctx.fillText(label,px,py-24);ctx.restore();
 }
 // Detail props add rhythm without showing tactical grid lines.
 for(let y=top;y<=bottom;y+=6)for(let x=left;x<=right;x+=7){
  if(world.tileAt(x,y)!=='~')continue;
  const px=x*TILE+hash(x,y)*21,py=y*TILE+hash(y,x)*17;
  rect(ctx,px,py+Math.sin(t*.0008+x)*3,24,2,'#98c2c3a0');
 }
 const objects=[];
 for(const s of SITES)if(s.x<=right+3&&s.x+s.w>=left-3&&s.y-(s.artTop||0)<=bottom+3&&s.y+s.h>=top-3)
  objects.push({y:(pilgrimFloor(world,s,{x:hero.x,y:hero.y})||imperialWalkableFloor(world,s,{x:hero.x,y:hero.y}))?hero.py-.1:s.y+s.h,render:()=>drawSite(ctx,s,t)});
 for(const n of NPCS)if(n.x>=left-1&&n.x<=right+1&&n.y>=top-1&&n.y<=bottom+1)
  objects.push({y:n.y+.5,render:()=>drawNpc(ctx,n,t)});
 objects.push({y:hero.py+.7,render:()=>drawHero(ctx,t)});
 objects.sort((a,b)=>a.y-b.y);for(const obj of objects)obj.render();
 if(PILGRIMAGE_MODE){drawForestCanopies(ctx,world,{left,right,top,bottom},hero);drawLandscapeCanopies(ctx,world,{left,right,top,bottom},hero);}
 drawDestination(ctx,t);
 ctx.restore();
 const vignette=ctx.createRadialGradient(screen.w*.5,screen.h*.48,screen.h*.2,screen.w*.5,screen.h*.5,Math.max(screen.w,screen.h)*.75);
 vignette.addColorStop(0,'#0c233000');vignette.addColorStop(1,'#10203355');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,screen.w,screen.h);
 if(PILGRIMAGE_MODE)drawPilgrimOutlook(ctx,world,hero,screen.w,screen.h);
 else if(JOURNEY_MODE)drawImperialOutlook(ctx,{x:hero.px,y:hero.py},screen.w,screen.h);
}
function screenToWorld(clientX,clientY){
 const r=canvas.getBoundingClientRect(),sx=clientX-r.left,sy=clientY-r.top;
 return {x:Math.floor((camera.x+(sx-screen.w/2)/camera.zoom)/TILE),
  y:Math.floor((camera.y+(sy-screen.h/2)/camera.zoom)/TILE)};
}
function updateZone(){
 const z=world.zoneAt(hero.x,hero.y);
 if(z.id===zoneId)return;
 zoneId=z.id;$('zoneName').textContent=z.name;$('zoneSub').textContent=z.sub;
 // Issue #11: the atlas tells walked regions from ones only heard of.
 if(!visitedZones.has(z.id)){visitedZones.add(z.id);$('zoneList').querySelector(`[data-zone="${z.id}"]`)?.classList.add('visited');}
 // Randomly pick among songs matching the atmosphere; never immediately repeat.
 if(!JOURNEY_MODE){
  const nextSong=pickZoneTrack(z.id,$('trackSelect').value);
  $('trackSelect').value=nextSong;applyTrack();
 }
 if(!JOURNEY_MODE)toast(z.name+' — '+z.sub);
}
function updateDiscoveries(){
 $('discovered').textContent=discovered.size+' / '+DISCOVERY_TOTAL;
}
function updateJourneyMusic(now){
 if(!journeyMusic)return;
 const quiet=PILGRIMAGE_MODE?pilgrimQuiet(world,{x:hero.px,y:hero.py},imperialQuiet):imperialListening.update(hero.px,hero.py),quietChanged=quiet!==imperialQuiet;
 imperialQuiet=quiet;
 const accepted=journeyMusic.update(world.zoneAt(hero.x,hero.y).id,now);
 if(accepted){$('trackSelect').value=(PILGRIMAGE_MODE?pickJourneyArrivalTrack(accepted):pickJourneyTrack(accepted,$('trackSelect').value));applyTrack();}
 else if(quietChanged)applyTrack();
}
function switchWorld(id,spawn){
 if(JOURNEY_MODE||PROTOTYPE_MODE)return;
 if(id===currentWorldId)return;
 if(id!=='tidal'&&id!=='silk')return;
 if(id==='silk'&&!worlds.silk)worlds.silk=makeSilkWorld();
 const next=worlds[id];if(!next.walkable(spawn.x,spawn.y))throw Error('Invalid arrival tile '+id);
 currentWorldId=id;world=next;W=world.w;H=world.h;
 ZONES=world.zones;SITES=world.sites;NPCS=world.npcs;BRIDGES=world.bridges;
 Object.assign(hero,{x:spawn.x,y:spawn.y,px:spawn.x,py:spawn.y,path:[],arrival:null,moving:false});
 camera.x=(spawn.x+.5)*TILE;camera.y=(spawn.y+.5)*TILE;
 cache.clear();zoneId='';panTarget=null;syncTravelState();closeDialogue();closePanels();
 $('worldTitle').textContent=id==='silk'?'星風回廊':'潮環群島';
 $('atlasTitle').textContent=id==='silk'?'星風回廊の地図':'潮環群島の地図';
 rebuildZoneList();updateDiscoveries();updateZone();
 toast(id==='silk'?'星風回廊へようこそ。遠い湖と草原を歩いてみましょう。':'潮環群島に帰ってきました。');
}

function startWalk(target,arrival=null,source='field'){
 if(fixedTrial?.active)return;
 if(!world.walkable(target.x,target.y)){toast('ここには歩いて行けません。道や橋を選んでください。');return;}
 // Start from the next occupied grid cell instead of instantly teleporting away.
 // A portal crosses worlds on arrival, so only a route ending there may use it.
 const path=JOURNEY_MODE?routeJourneyWalk(world,hero,target):
  routeWalk(world,hero,target,currentWorldId==='silk'?silkPath:findPath);
 if(!path){toast('この場所へ続く道が見つかりません。');return;}
 const trial=mazeTrial?.plan(path,{x:hero.x,y:hero.y},world,source);
 hero.path=trial?.path||path;hero.arrival=trial?.limited?null:arrival;hero.speed=JOURNEY_MODE?walkSpeed(source):CLASSIC_WALK_SPEED;
 panTarget=null;hero.walkSource=source;syncTravelState();
 if(hero.path.length===0){hero.px=hero.x;hero.py=hero.y;onArrive();return;}
 // Walking does not display distances or step counts: explore visually.
 sfx.play('confirm');
}
function onArrive(){
 const obj=hero.arrival;hero.arrival=null;
 if(!obj)return;
 if(obj.kind==='npc'){openDialogue(obj.item.name,obj.item.role,JOURNEY_MODE?obj.item.lines:(currentWorldId==='silk'?SILK_TALK:TALK)[obj.item.id]||obj.item.lines);return;}
 if(obj.kind==='site'){
  if(PILGRIMAGE_MODE&&obj.item.id===TRIAL_WAYSTONE.id){openTrialTravel();return;}
  const fresh=!isCurio(obj.item)&&!discovered.has(obj.item.id);
  if(fresh){discovered.add(obj.item.id);updateDiscoveries();if(!PILGRIMAGE_MODE)sfx.play('heal');}
  if(JOURNEY_MODE){
   if(PILGRIMAGE_MODE)sfx.respond(['forest-wheel','wonder-wheel'].includes(obj.item.form)?'wheel':obj.item.form==='garden'?(obj.item.chapter===2?'receiving-wet':'receiving-dry'):obj.item.form);
   const response=(PILGRIMAGE_MODE?turnPilgrimToy(obj.item)||turnPilgrimPlay(obj.item):null)||imperialResponse(obj.item)||activateRuinsDevice(obj.item);
   if(response&&obj.item.kind==='imperial'&&!(obj.item.form==='sealed'&&imperialPhase(obj.item.id)%2===0))sfx.respond(obj.item.form);
   openDialogue(obj.item.name,'この場所で',[obj.item.desc,response,obj.item.aside]);return;
  }
  openDialogue(obj.item.name,'DISCOVERED PLACE',[
   obj.item.desc,
   JOURNEY_MODE?obj.item.aside:(currentWorldId==='silk'?SILK_ASIDES:SITE_ASIDES)[obj.item.id]||'',
   fresh?'新しい場所を見つけました。発見した建物：'+discovered.size+' / '+DISCOVERY_TOTAL:
    'この場所は、すでに訪れたことがあります。',
   PROTOTYPE_MODE&&fresh&&discovered.size===DISCOVERY_TOTAL?
    '森から港へ、4つの場所を巡りました。小さな旅はここでひと区切り。まだ歩いていても大丈夫です。':''
  ]);
 }
}
function openTrialTravel(arrived=null){
 if(!PILGRIMAGE_MODE)return;
 openDialogue(arrived?'試遊：'+arrived.name:TRIAL_WAYSTONE.name,'試遊用の移動',[arrived?'案内を閉じると、ここから歩き出せます。別の土地へ飛ぶこともできます。':'19の土地から行き先を選びます。ひと巡りするまで、同じ土地ばかり続きません。']);
 dialogue.trial=true;$('dialogueNext').hidden=true;$('trialActions').hidden=false;
 $('trialReturn').hidden=!trialUsed||Math.hypot(hero.x-TRIAL_WAYSTONE.entrance.x,hero.y-TRIAL_WAYSTONE.entrance.y)<1;
 placeJourneyDialogue();
}
function performTrialWarp(target){
 if(!PILGRIMAGE_MODE||fixedTrial?.active)return;
 closeDialogue();closePanels(false);journeyView?.close();cancelCameraGesture();readingPress=null;
 placeTrialTraveller(world,hero,target);pilgrimageFollow.reset();panTarget=null;
 const now=performance.now();let scene=journeyCameraScene(world,hero,journeyCamera.scene);
 if(reduceMotion.matches&&['journey-reveal','journey-monument'].includes(scene))scene='journey-scenic-wide';
 camera.zoom=journeyCamera.arrive(scene,now);camera.x=(hero.x+.5)*TILE;camera.y=(hero.y+.5)*TILE;confineCamera(camera.x,camera.y,.08);
 journeyMusic.arrive(target.id,now);imperialQuiet=pilgrimQuiet(world,{x:hero.x,y:hero.y});
 $('trackSelect').value=pickJourneyArrivalTrack(target.id);applyTrack();zoneId='';updateZone();syncTravelState();lastPaint=-Infinity;
 trialUsed=true;$('trialHelpReturn').hidden=false;openTrialTravel(target);canvas.focus({preventScroll:true});
}
// 2026-11-13: entering a new music area (not every board) raises its name over
// the sky for a moment, as a region title does, then lets the land speak.
let areaCardShown=null,areaCardTimer=0;
function showAreaCard(r){
 if(!r?.area||r.area===areaCardShown)return;areaCardShown=r.area;
 let card=$('areaCard');if(!card){card=document.createElement('div');card.id='areaCard';card.className='area-card';card.setAttribute('aria-hidden','true');card.innerHTML='<span class="area-card-rule"></span><strong></strong><span class="area-card-rule"></span>';stage.appendChild(card);}
 card.querySelector('strong').textContent=r.areaName;card.classList.remove('shown');void card.offsetWidth;card.classList.add('shown');
 clearTimeout(areaCardTimer);areaCardTimer=setTimeout(()=>card.classList.remove('shown'),2600);
}
function enterFixed(){
 if(!fixedTrial||fixedTrial.active||!world.walkable(hero.x,hero.y))return;
 areaCardShown=null;
 fixedOrigin={world,position:{x:hero.x,y:hero.y},camera:{...camera},track:$('trackSelect').value,quiet:imperialQuiet,mapTitle:$('atlasTitle').textContent,mapText:$('mapPanel').querySelector('p.secondary').textContent};
 closeDialogue();closePanels(false);journeyView?.close();cancelCameraGesture();readingPress=null;
 Object.assign(hero,{px:hero.x,py:hero.y,path:[],arrival:null,moving:false});syncTravelState();
 $('atlasTitle').textContent='画面切替の旅の地図';$('mapPanel').querySelector('p.secondary').textContent='つながる道をたどる。隣の地名を選ぶと、出口まで歩きます。';
 $('trackSelect').value=FIXED_START_CUE;imperialQuiet=false;applyTrack();
 document.querySelector('.fixed-help').hidden=false;$('fixedReturn').hidden=false;fixedTrial.resize(screen);fixedTrial.enter();
}
function returnFromFixed(){
 if(!fixedTrial?.active||!fixedOrigin)return;
 clearTimeout(areaCardTimer);$('areaCard')?.classList.remove('shown');
 const origin=fixedOrigin;if(world!==origin.world||!world.walkable(origin.position.x,origin.position.y))throw Error('Unsafe fixed-screen return');
 fixedTrial.leave();closeDialogue();closePanels(false);cancelCameraGesture();readingPress=null;
 Object.assign(hero,{...origin.position,px:origin.position.x,py:origin.position.y,path:[],arrival:null,moving:false,stride:0});
 Object.assign(camera,origin.camera);pilgrimageFollow.reset();panTarget=null;
 $('atlasTitle').textContent=origin.mapTitle;$('mapPanel').querySelector('p.secondary').textContent=origin.mapText;document.querySelector('.fixed-help').hidden=true;$('fixedReturn').hidden=true;
 // Both normal directors were paused, not replaced. Preserve any pending
 // regional change instead of accepting a new region with an old saved cue.
 $('trackSelect').value=origin.track;imperialQuiet=origin.quiet;applyTrack();zoneId='';updateZone();syncTravelState();rebuildZoneList();fixedOrigin=null;
 // A return can occur inside the sample's animation frame. Redraw now so an
 // orientation-cleared original canvas cannot flash black until the next RAF.
 resize({preserveFrame:true});const now=performance.now();paint(now);lastPaint=now;lastPaintCamera={...camera};canvas.focus({preventScroll:true});
}
function walkToNpc(n){
 let best=null,lowest=Infinity;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
  const p={x:n.x+dx,y:n.y+dy};
  if(!world.walkable(p.x,p.y))continue;
  const score=Math.abs(p.x-hero.x)+Math.abs(p.y-hero.y);
  if(score<lowest){best=p;lowest=score;}
 }
 if(best)startWalk(best,{kind:'npc',item:n});
}
function handleTap(e){
 // Issue #44: while reading, a field tap only turns the page; it never walks.
 if(dialogue){if(JOURNEY_MODE&&performance.now()-dialogue.openedAt>=180)dialogueInput();return;}
 music.unlock();sfx.unlock();
 const p=screenToWorld(e.clientX,e.clientY);
 if(p.x<0||p.y<0||p.x>=W||p.y>=H)return;
 // A tap on the small glowing portal always means crossing the bridge.
 const directGate=world.transitionAt?.(p.x,p.y);
 if(directGate){startWalk({x:directGate.x,y:directGate.y});return;}
 if(JOURNEY_MODE){
  const r=canvas.getBoundingClientRect();
  const toScreen=(x,y)=>({x:r.left+screen.w/2+((x+.5)*TILE-camera.x)*camera.zoom,
   y:r.top+screen.h/2+((y+.5)*TILE-camera.y)*camera.zoom});
  const pick=pickJourneyTap({tap:{x:e.clientX,y:e.clientY},toScreen,npcs:NPCS,zoom:camera.zoom,tile:TILE,
   hero:{px:hero.px,py:hero.py,walking:hero.path.length>0}});
  // Stop on the next tile: the explorer never snaps back or halts between tiles.
  if(pick?.kind==='stop'){hero.path=hero.path.slice(0,1);hero.arrival=null;syncTravelState();return;}
  if(pick?.kind==='npc'){walkToNpc(pick.item);return;}
 }else{
  const npc=NPCS.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<1.8);
  if(npc){walkToNpc(npc);return;}
 }
 const handle=pilgrimPlayHandle(world,p);
 if(handle){startWalk(handle.entrance,{kind:'site',item:handle});return;}
 const site=world.siteAt(p.x,p.y)||pilgrimArtHit(world,p);
 if(PILGRIMAGE_MODE&&site?.id===TRIAL_WAYSTONE.id){startWalk(site.entrance,{kind:'site',item:site});return;}
 if(pilgrimFloor(world,site,p)||imperialWalkableFloor(world,site,p)){startWalk(p);return;}
 if(site){startWalk(site.entrance,{kind:'site',item:site});return;}
 const bridge=world.bridgeAt(p.x,p.y);
 // Either Starwind bridge, including the one beside the spawn, leads across.
 if(bridge){
  const gate=world.transitions?.find(p=>p.x>=bridge.x1&&p.x<=bridge.x2&&p.y>=bridge.y1&&p.y<=bridge.y2);
  if(gate){startWalk({x:gate.x,y:gate.y});toast(bridge.name+'を渡って、新しい景色へ。');return;}
 }
 const t=world.walkable(p.x,p.y)?p:nearestWalkable(world,p.x,p.y,4);
 if(!t){toast('海の上は歩けません。橋をタップしてください。');return;}
 startWalk(t);
 // Issue #64: in the journey the explorer simply sets off; success needs no notice.
 if(bridge&&!JOURNEY_MODE)toast(bridge.name+'へ歩いて向かいます。');
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function showDialoguePage(){
 dialogue.typer=createTyper(dialogue.lines[dialogue.index]);
 if(reduceMotion.matches)dialogue.typer.finish();
 $('dialogueText').textContent=dialogue.typer.text;
 $('dialogueText').setAttribute('aria-label',dialogue.lines[dialogue.index]);
}
function updateDialogue(dt){
 if(!dialogue?.typer||dialogue.typer.done)return;
 const blip=dialogue.typer.step(dt);
 $('dialogueText').textContent=dialogue.typer.text;
 if(blip)sfx.play('talk');
}
// One input for the reading card: finish the page, then turn it, then close.
function dialogueInput(){
 if(!dialogue)return;
 if(dialogue.typer&&!dialogue.typer.done){dialogue.typer.finish();$('dialogueText').textContent=dialogue.typer.text;return;}
 advanceDialogue();
}
function openDialogue(name,role,lines){
 dialogue={name,role,lines:lines.filter(Boolean),index:0,openedAt:performance.now()};
 if($('trialActions'))$('trialActions').hidden=true;$('dialogueNext').hidden=false;
 $('dialogueName').textContent=name;$('dialogueRole').textContent=role;
 showDialoguePage();
 $('dialogueNext').innerHTML=JOURNEY_MODE?(dialogue.lines.length===1?'とじる <span>×</span>':'つづき <span>›</span>'):'タップしてつづく <span>›</span>';
 $('dialogue').classList.remove('hidden');
 if(JOURNEY_MODE)placeJourneyDialogue();
 sfx.play('select');
}
function placeJourneyDialogue(){
 const card=$('dialogue');card.style.top='';card.style.removeProperty('--tail-x');
 // In the screen-switching journey the card sits just above the traveller,
 // its tail pointing at the conversation, and drops below when there is no
 // room above (2026-11-13).
 if(fixedTrial?.active){
  const p=fixedTrial.projectHero(),box=card.getBoundingClientRect(),gap=30,above=p.y-box.height-gap>=12;
  card.classList.add('journey-dialogue-above');card.classList.toggle('fixed-dialogue-below',!above);
  card.style.top=(above?p.y-box.height-gap:Math.min(screen.h-box.height-12,p.y+gap))+'px';
  card.style.setProperty('--tail-x',Math.max(22,Math.min(box.width-22,p.x-box.left))+'px');return;
 }
 card.classList.remove('fixed-dialogue-below');
 // Keep the people visible without moving the camera when conversation starts.
 // A traveller near the lower edge needs the reading card on the opposite side.
 const heroY=fixedTrial?.active?fixedTrial.projectHero().y:screen.h/2+((hero.py+.5)*TILE-camera.y)*camera.zoom;
 const cardHeight=card.getBoundingClientRect().height;
 card.classList.toggle('journey-dialogue-above',heroY>screen.h-cardHeight-42&&heroY>cardHeight+50);
}
function closeDialogue(){dialogue=null;$('dialogue').classList.add('hidden');if($('trialActions'))$('trialActions').hidden=true;$('dialogueNext').hidden=false;}
function advanceDialogue(){
 if(!dialogue)return;
 dialogue.index++;
 if(dialogue.index>=dialogue.lines.length){closeDialogue();return;}
 showDialoguePage();
 $('dialogueNext').innerHTML=JOURNEY_MODE?
  (dialogue.index===dialogue.lines.length-1?'とじる <span>×</span>':'つづき <span>›</span>'):
  (dialogue.index===dialogue.lines.length-1?'どこでもタップして閉じる <span>×</span>':'タップしてつづく <span>›</span>');
 sfx.play('select');
}
// Capture the click before the underlying map/menu can receive it. A dialogue
// opened by a pointer-up must not advance on that same gesture's subsequent click.
document.addEventListener('click',e=>{
 if(!dialogue)return;
 // This journey's quiet reading card never captures the rest of the interface.
 // Field taps already resume walking in handleTap; menus can dismiss it too.
 if(JOURNEY_MODE&&!e.target.closest('#dialogue')){
  // An adjacent NPC opens on pointerup; its following click belongs to the
  // same gesture and must not immediately dismiss the newly opened card.
  // Field taps arrive through the canvas pointerup instead; ignore their click.
  if(e.target===canvas||e.target===fixedTrial?.canvas)return;
  closeDialogue();return;
 }
 e.preventDefault();e.stopImmediatePropagation();
 if(e.target.closest('#dialogueClose')){closeDialogue();return;}
 if(performance.now()-dialogue.openedAt<180)return;
 const action=e.target.closest('[data-trial-action]');
 if(dialogue.trial&&action?.dataset.trialAction==='fixed'){enterFixed();return;}
 if(dialogue.trial&&action){performTrialWarp(action.dataset.trialAction==='return'?{id:'pilgrim-0',name:'白い船着場',...TRIAL_WAYSTONE.entrance}:trialBag.next(world.zoneAt(hero.x,hero.y).id));return;}
 dialogueInput();
},true);

function updateMove(dt){
 if(dialogue||!hero.path.length){hero.moving=false;return;}
 let remaining=Math.min(dt,0.08)*hero.speed;
 while(remaining>0&&hero.path.length){
  const step=hero.path[0];
  const dx=step.x-hero.px,dy=step.y-hero.py,distance=Math.hypot(dx,dy);
  if(JOURNEY_MODE)sfx.step(Math.min(distance,remaining),PILGRIMAGE_MODE?pilgrimStepTile(world,step.x,step.y):world.tileAt(step.x,step.y));
  if(PILGRIMAGE_MODE)hero.stride+=Math.min(distance,remaining)*Math.PI/18;
  if(PILGRIMAGE_MODE)pilgrimTrails.step(world,hero,Math.min(distance,remaining),performance.now());
  if(distance<=remaining+.0001){
   hero.px=step.x;hero.py=step.y;hero.x=step.x;hero.y=step.y;
   mazeTrial?.arrive(step);
   hero.path.shift();remaining-=distance;
   if(!JOURNEY_MODE&&distance>.001)sfx.play('soft-step');
   const passage=world.transitionAt?.(hero.x,hero.y);
   if(passage){switchWorld(passage.target,passage.spawn);return;}
   if(!hero.path.length){hero.moving=false;syncTravelState();onArrive();break;}
  }else{
   hero.px+=dx/distance*remaining;hero.py+=dy/distance*remaining;remaining=0;
  }
  if(Math.abs(dx)>Math.abs(dy))hero.face=dx>0?'right':'left';
  else if(Math.abs(dy)>0)hero.face=dy>0?'down':'up';
  if(!PILGRIMAGE_MODE)hero.stride+=distance>.001?dt*3:0;
 }
 hero.moving=hero.path.length>0;updateZone();
}
let lastPaint=-Infinity,lastPaintCamera={x:camera.x,y:camera.y,zoom:camera.zoom};
function animate(time){
 const dt=last?Math.min(.07,(time-last)/1000):0;last=time;
 if(fixedTrial?.active){updateDialogue(dt);westernLight.update(time,false,document.hidden);ambience?.update({x:hero.px,y:hero.py},time,false);fixedTrial.frame(time,reduceMotion.matches);requestAnimationFrame(animate);return;}
 updateMove(dt);updateDialogue(dt);
 if(PILGRIMAGE_MODE)westernLight.update(time,westernAt(hero.px,hero.py)?.key==='cliff',document.hidden);
 if(ambience){
  const active=!dialogue&&!isPanelOpen()&&$('vistaCard').hidden&&!document.hidden&&sfx.enabled&&sfx.volume>0;
  const sound=ambience.update({x:hero.px,y:hero.py},time,active);
  sfx.ambience(sound.levels,sound.events);
 }
 updateJourneyMusic(time);
 journeyView?.update(hero,!!dialogue||isPanelOpen(),time);
 if(journeyCamera){
  let scene=journeyCameraScene(world,hero,journeyCamera.scene);
  if(reduceMotion.matches&&['journey-reveal','journey-monument'].includes(scene))scene='journey-scenic-wide';
  const target=journeyCamera.update(scene,time);
  if(!dialogue&&!isPanelOpen()&&!gesture&&!panTarget&&$('vistaCard').hidden){
   Object.assign(camera,easeJourneyCamera(camera,{x:hero.px,y:hero.py},target,dt,
    {width:screen.w,height:screen.h},{width:W*TILE,height:H*TILE,tile:TILE}));
   syncTravelState();
  }
 }
 // Time-based smoothing makes both fingertip panning and edge-following fluid.
 const viewport={width:screen.w,height:screen.h,zoom:camera.zoom};
 const bounds={width:W*TILE,height:H*TILE,tile:TILE,pilgrimage:PILGRIMAGE_MODE};
 if(panTarget){
  // The hero or viewport can change after a drag; settle against the current
  // reachable target instead of keeping an impossible target alive forever.
  panTarget=limitCamera(panTarget,{x:hero.px,y:hero.py},viewport,bounds);
  const next=smoothPanCamera(camera,panTarget,{x:hero.px,y:hero.py},viewport,bounds,dt,journeyCamera?11.5:9.5);
  camera.x=next.x;camera.y=next.y;
  if(!gesture?.drag&&Math.hypot(next.x-panTarget.x,next.y-panTarget.y)<.6)panTarget=null;
 }else if(hero.moving){
  const next=easeEdgeCamera(camera,{x:hero.px,y:hero.py},viewport,bounds,dt);
  // Field and atlas taps share catch-up framing in the current pilgrimage.
  const framed=PILGRIMAGE_MODE?pilgrimageFollow.update(camera,{x:hero.px,y:hero.py},hero.path,dt,viewport,bounds):JOURNEY_MODE?easeJourneyFollowCamera(camera,{x:hero.px,y:hero.py},hero.path,dt,viewport,bounds):next;
  camera.x=framed.x;camera.y=framed.y;
 }else confineCamera(camera.x,camera.y,.08);
 // Prioritize 60fps while the camera moves, but retain low-cost idle frames.
 // A framing transition is camera motion too, even while the traveller stands still.
 const scrolling=panTarget!==null||Math.hypot(camera.x-lastPaintCamera.x,camera.y-lastPaintCamera.y)>.05||
  Math.abs(camera.zoom-lastPaintCamera.zoom)>.0005;
 const frameMs=scrolling?1000/60:hero.moving?1000/45:1000/24;
 if(time-lastPaint>=frameMs){
  paint(time);lastPaint=time;lastPaintCamera={x:camera.x,y:camera.y,zoom:camera.zoom};
 }
 requestAnimationFrame(animate);
}
let lastTravelBusy=null;
function syncTravelState(){
 const busy=hero.path.length>0;
 if(busy!==lastTravelBusy){lastTravelBusy=busy;canvas.setAttribute('aria-busy',String(busy));}
}
$('homeBtn').addEventListener('click',centerCamera);
// Framing is authored by place. Wheel and multi-touch never alter magnification.
canvas.addEventListener('wheel',e=>e.preventDefault(),{passive:false});

const pointerMap=new Map();let gesture=null;
const cancelledClickPointers=new Set();
function cancelCameraGesture(){
 const ids=[...pointerMap.keys()];pointerMap.clear();gesture=null;panTarget=null;
 for(const id of ids)cancelledClickPointers.add(id);
 // OS-cancelled contacts may never produce a click; bound retained IDs.
 while(cancelledClickPointers.size>32)cancelledClickPointers.delete(cancelledClickPointers.values().next().value);
 for(const id of ids)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
}
// After resize/cancel, a still-held finger may be released over the dock.
// Suppress only that contact's synthetic click, never a fresh toolbar gesture.
document.addEventListener('pointerdown',e=>cancelledClickPointers.delete(e.pointerId),true);
window.addEventListener('click',e=>{
 if(!cancelledClickPointers.delete(e.pointerId))return;
 e.preventDefault();e.stopImmediatePropagation();
},true);
function finishCameraPointer(id){
 if(!pointerMap.has(id))return;
 pointerMap.delete(id);
 if(!pointerMap.size)gesture=null;
 else if(gesture){
  // A multi-finger group stays a pinch until every finger is lifted. Never
  // reinterpret its remaining finger as a tap or an old-origin manual pan.
  gesture.pinch=true;gesture.drag=true;gesture.pinchStart=null;
 }
}
window.addEventListener('resize',cancelCameraGesture);
window.addEventListener('blur',cancelCameraGesture);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelCameraGesture();});
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
 // A second finger while reading cancels the page turn; nothing pans.
 if(readingPress){readingPress=null;return;}
 if(JOURNEY_MODE&&dialogue&&!pointerMap.size){readingPress={id:e.pointerId,x:e.clientX,y:e.clientY};return;}
 panTarget=null;
 pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointerMap.size===1)gesture={id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y,drag:false,pinch:false};
 else if(gesture){gesture.pinch=true;gesture.drag=true;gesture.pinchStart=null;}
},{passive:false});
canvas.addEventListener('pointermove',e=>{
 const p=pointerMap.get(e.pointerId);if(!p)return;
 p.x=e.clientX;p.y=e.clientY;
 if(!gesture)return;
 if(pointerMap.size>1){
  gesture.pinch=true;gesture.drag=true;
  return;
 }
 if(gesture.pinch||gesture.id!==e.pointerId)return;
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
 if(Math.hypot(dx,dy)>9)gesture.drag=true;
 // A moving route owns the camera: a drag must not steal its composition.
 // A simple tap still reaches handleTap on release and may reroute immediately.
 if(hero.path?.length)return;
 if(gesture.drag){
  if(PILGRIMAGE_MODE)pilgrimageFollow.reset();
  const sensitivity=JOURNEY_MODE?JOURNEY_PAN_SENSITIVITY:PAN_SENSITIVITY;
  panTarget=limitCamera({x:gesture.cx-dx*sensitivity/camera.zoom,y:gesture.cy-dy*sensitivity/camera.zoom},
   {x:hero.px,y:hero.py},{width:screen.w,height:screen.h,zoom:camera.zoom},
   {width:W*TILE,height:H*TILE,tile:TILE});
 }
});
canvas.addEventListener('pointerup',e=>{
 if(readingPress){
  const press=readingPress;readingPress=null;
  if(press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<=9)handleTap(e);
  return;
 }
 const g=gesture;const tapped=g&&g.id===e.pointerId&&!g.drag&&!g.pinch;
 finishCameraPointer(e.pointerId);
 if(tapped)handleTap(e);
});
canvas.addEventListener('pointercancel',e=>{readingPress=null;if(pointerMap.has(e.pointerId))cancelCameraGesture();});
canvas.addEventListener('lostpointercapture',e=>{
 // Implicit capture loss follows normal pointerup. Only an unexpected loss
 // of a still-active pointer cancels the group and any pending camera motion.
 if(pointerMap.has(e.pointerId))cancelCameraGesture();
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('dragstart',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeDialogue();closePanels();journeyView?.close(true);return;}
 if(dialogue){
  if(dialogue.trial&&e.target.closest?.('[data-trial-action]')&&['Enter',' '].includes(e.key))return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat||!fixedTrial?.active)dialogueInput();return;}
  if(JOURNEY_MODE&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key))closeDialogue();
  else return;
 }
 if(isPanelOpen())return;
 if(fixedTrial?.active){sfx.unlock();music.unlock();fixedTrial.key(e);return;}
 const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 const d=dirs[e.key];if(!d)return;
 e.preventDefault();sfx.unlock();music.unlock();
 const next={x:hero.x+d[0],y:hero.y+d[1]};
 if(world.walkable(next.x,next.y))startWalk(next);
});

function closePanels(restoreFocus=true){
 const active=JOURNEY_MODE&&restoreFocus?document.activeElement?.closest('.overlay'):null;
 for(const id of ['mapPanel','musicPanel','helpPanel'])$(id).classList.add('hidden');
 if(JOURNEY_MODE)for(const id of ['mapBtn','soundBtn','helpBtn'])$(id).setAttribute('aria-expanded','false');
 if(active)$({mapPanel:'mapBtn',musicPanel:'soundBtn',helpPanel:'helpBtn'}[active.id]).focus();
}
function isPanelOpen(){return ['mapPanel','musicPanel','helpPanel'].some(id=>!$(id).classList.contains('hidden'));}
function showPanel(id){
 journeyView?.close();
 const wasOpen=!$(id).classList.contains('hidden');
 closePanels(false);if(JOURNEY_MODE&&wasOpen)return;
 $(id).classList.remove('hidden');music.unlock();sfx.unlock();
 if(JOURNEY_MODE){
  $({mapPanel:'mapBtn',musicPanel:'soundBtn',helpPanel:'helpBtn'}[id]).setAttribute('aria-expanded','true');
  $(id).querySelector('[data-close]').focus({preventScroll:true});
 }
 if(id==='mapPanel'){if(fixedTrial?.active)fixedTrial.drawMap(mini,$('zoneList'));else{rebuildZoneList();drawMinimap();}if(PILGRIMAGE_MODE)$(id).querySelector('.sheet').scrollTop=0;}
}
$('mapBtn').addEventListener('click',()=>showPanel('mapPanel'));
$('soundBtn').addEventListener('click',()=>showPanel('musicPanel'));
$('helpBtn').addEventListener('click',()=>showPanel('helpPanel'));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closePanels));
document.querySelectorAll('.overlay').forEach(e=>e.addEventListener('click',ev=>{if(ev.target===e)closePanels();}));
const mini=$('miniMap');
let miniTerrain=null,miniTerrainWorld=null;
function drawMinimap(){
 // More atlas pixels per tile reduce raster ambiguity after expansion.
 // The element still scales down to the same mobile panel footprint.
 const mw=JOURNEY_MODE?Math.max(520,W*4):520,mh=Math.round(mw*H/W);
 if(mini.width!==mw||mini.height!==mh){mini.width=mw;mini.height=mh;}
 mini.style.aspectRatio=`${W}/${H}`;mini.style.setProperty('--atlas-aspect',W/H);
 const c=mini.getContext('2d'),sx=mini.width/W,sy=mini.height/H;
 c.clearRect(0,0,mini.width,mini.height);
 // Cache only the static terrain at two pixels/tile. Labels and the traveller
 // stay at full resolution and update on every opening; no full-world frame scan.
 if(miniTerrainWorld!==world){
  miniTerrain=document.createElement('canvas');miniTerrain.width=Math.max(520,W*2);miniTerrain.height=Math.round(miniTerrain.width*H/W);
  const b=miniTerrain.getContext('2d'),bx=miniTerrain.width/W,by=miniTerrain.height/H;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   b.fillStyle=PILGRIMAGE_MODE?pilgrimTileColor(world,x,y):(JOURNEY_MODE?JOURNEY_PALETTE:currentWorldId==='silk'?SILK_PALETTE:palette)[world.tileAt(x,y)]||'#91a49a';b.fillRect(x*bx,y*by,bx+1,by+1);
  }
  miniTerrainWorld=world;
 }
 c.imageSmoothingEnabled=false;c.drawImage(miniTerrain,0,0,mini.width,mini.height);
 if(PILGRIMAGE_MODE){c.save();c.strokeStyle='#f1e5cc99';c.lineWidth=2;c.setLineDash([4,5]);c.beginPath();world.route.forEach((p,i)=>i?c.lineTo((p.x+.5)*sx,(p.y+.5)*sy):c.moveTo((p.x+.5)*sx,(p.y+.5)*sy));c.stroke();c.restore();}
 c.strokeStyle='#f3e5c8';c.lineWidth=2;
 const chartLabels=[];
 for(const z of ZONES){
  if(z.rx&&z.ry)c.strokeRect((z.cx-z.rx)*sx,(z.cy-z.ry)*sy,z.rx*2*sx,z.ry*2*sy);
  const chartScale=PILGRIMAGE_MODE?mini.width/Math.max(1,mini.getBoundingClientRect().width):1;
  c.textAlign='center';c.fillStyle='#fff6db';c.font=`bold ${12*chartScale}px system-ui`;
  const lx=JOURNEY_MODE?z.label.x:z.cx,ly=JOURNEY_MODE?z.label.y:z.cy-13;
  const labelText=PILGRIMAGE_MODE?z.chartName:z.name,tw=c.measureText(labelText).width,th=16*chartScale;
  // Unvisited regions keep their names (they are reachable) but read as rumours.
  const known=!JOURNEY_MODE||visitedZones.has(z.id);
  c.globalAlpha=known?1:.55;
  // Keep every chart name wholly inside the map: names near the edge used to be cut off.
  const name=PILGRIMAGE_MODE?z.chartName:z.name,half=c.measureText(name).width/2+3*chartScale;
  const tx=Math.max(half,Math.min(mini.width-half,lx*sx)),ty=Math.max(14*chartScale,Math.min(mini.height-4*chartScale,ly*sy));
  // Check the actual, edge-clamped position including its outline. Testing the
  // unclamped anchor allowed edge labels to move back over neighbouring names.
  const labelWidth=tw+6*chartScale;
  if(PILGRIMAGE_MODE&&chartLabels.some(r=>Math.abs(r.x-tx)<(r.w+labelWidth)/2+chartScale*2&&Math.abs(r.y-ty)<th))continue;
  chartLabels.push({x:tx,y:ty,w:labelWidth});
  c.strokeStyle='#17374a';c.lineWidth=3*chartScale;c.strokeText(name,tx,ty);
  c.fillText(name,tx,ty);c.globalAlpha=1;
 }
 for(const s of SITES){
  if(JOURNEY_MODE&&!discovered.has(s.id)&&s.kind!=='terminal')continue;
  c.fillStyle=discovered.has(s.id)?'#fff0a1':'#f8d5b0';c.fillRect(s.entrance.x*sx-3,s.entrance.y*sy-3,6,6);
 }
 c.fillStyle='#fae5a1';c.beginPath();c.arc((hero.px+.5)*sx,(hero.py+.5)*sy,PILGRIMAGE_MODE?6*mini.width/Math.max(1,mini.getBoundingClientRect().width):6,0,Math.PI*2);c.fill();
 c.strokeStyle='#244658';c.lineWidth=2;c.stroke();
}
mini.addEventListener('click',e=>{
 if(fixedTrial?.active){fixedTrial.mapTap(e.clientX,e.clientY,mini);closePanels();return;}
 const r=mini.getBoundingClientRect();
 // At subpixel tile sizes, integer mouse coordinates denote a whole CSS pixel.
 // Use its centre rather than systematically choosing the upper-left neighbour.
 const ox=JOURNEY_MODE&&r.width<W&&Number.isInteger(e.clientX)?.5:0;
 const oy=JOURNEY_MODE&&r.height<H&&Number.isInteger(e.clientY)?.5:0;
 const x=(e.clientX+ox-r.left)/r.width*W,y=(e.clientY+oy-r.top)/r.height*H;
 if(JOURNEY_MODE){
  const site=world.siteAt(Math.floor(x),Math.floor(y));
  if(site){closePanels();startWalk(site.entrance,{kind:'site',item:site},'map');return;}
 }
 const target=nearestWalkable(world,Math.max(0,Math.min(W-1,Math.floor(x))),Math.max(0,Math.min(H-1,Math.floor(y))),14);
 closePanels();
 if(target){
  const bridge=world.bridgeAt(target.x,target.y);
  const exit=bridge&&world.transitions?.find(p=>p.x>=bridge.x1&&p.x<=bridge.x2&&p.y>=bridge.y1&&p.y<=bridge.y2);
  startWalk(exit?{x:exit.x,y:exit.y}:target,null,'map');
 }else toast('水域は歩けません。陸か橋を選んでください。');
});
$('mapHome').addEventListener('click',()=>{
 centerCamera();closePanels();
});
function rebuildZoneList(){
 $('zoneList').replaceChildren();
 for(const z of ZONES){
 const btn=document.createElement('button');btn.dataset.zone=z.id;
 if(JOURNEY_MODE&&visitedZones.has(z.id))btn.classList.add('visited');
 const title=document.createElement('span');title.textContent=z.name;
 const sub=document.createElement('small');sub.textContent=z.sub;
 btn.append(title,sub);
 btn.addEventListener('click',()=>{
  const target=nearestWalkable(world,z.cx,z.cy,12);
  closePanels();if(target)startWalk(target,null,'map');
 });
 $('zoneList').append(btn);
 }
}
rebuildZoneList();
const trackSelect=$('trackSelect');
MUSIC_LIBRARY.forEach((score,i)=>{
 for(const [phase,key]of [[1,'ally'],[2,'hostile']]){
  const opt=document.createElement('option');opt.value=i+':'+phase;
  opt.textContent=(i>=45?'西の空':i<6?'本編':i<25?'追加':'星風')+' '+String(i+1).padStart(2,'0')+' · '+score[key].title;
  trackSelect.append(opt);
 }
});
function saveTrack(){storage.setItem('selected-track',trackSelect.value);}
let chosen=storage.getItem('selected-track')||'3:1';
if(![...trackSelect.options].some(o=>o.value===chosen))chosen='3:1';
trackSelect.value=chosen;
function chosenTrack(){const parts=trackSelect.value.split(':').map(Number);return {id:parts[0],phase:parts[1]};}
function applyTrack(options={}){
 const p=chosenTrack();saveTrack();
 if(music.enabled){music.setScene(p.id,p.phase,imperialQuiet?'quiet':'playing',options);music.unlock();}
 $('nowPlaying').textContent=music.enabled?(imperialQuiet?'この場所では、音楽が静まります':'再生中：'+MUSIC_LIBRARY[p.id][p.phase===1?'ally':'hostile'].title):'音楽は停止中';
}
function syncMusic(){
 $('musicToggle').textContent=music.enabled?'ON':'OFF';
 $('musicToggle').classList.toggle('on',music.enabled);
 $('musicToggle').setAttribute('aria-pressed',String(music.enabled));
 $('sfxToggle').textContent=sfx.enabled?'ON':'OFF';
 $('sfxToggle').classList.toggle('on',sfx.enabled);
 $('sfxToggle').setAttribute('aria-pressed',String(sfx.enabled));
 $('volumeRange').value=Math.round(music.volume*100);
 $('volumeLabel').textContent=Math.round(music.volume*100)+'%';
 if(JOURNEY_MODE){
  $('sfxVolumeRange').value=Math.round(sfx.volume*100);
  $('sfxVolumeLabel').textContent=Math.round(sfx.volume*100)+'%';
 }
 applyTrack();
}
trackSelect.addEventListener('change',()=>{music.unlock();applyTrack();});
$('musicToggle').addEventListener('click',()=>{
 music.setEnabled(!music.enabled);music.unlock();syncMusic();
});
$('volumeRange').addEventListener('input',e=>{
 music.setVolume(Number(e.target.value)/100);$('volumeLabel').textContent=e.target.value+'%';
});
$('sfxToggle').addEventListener('click',()=>{sfx.toggle();syncMusic();});
if(JOURNEY_MODE)$('sfxVolumeRange').addEventListener('input',e=>{
 sfx.setVolume(Number(e.target.value)/100);sfx.unlock();$('sfxVolumeLabel').textContent=e.target.value+'%';
});
syncMusic();
updateDiscoveries();updateZone();updateJourneyMusic(performance.now());if(FIXED_DEFAULT)enterFixed();requestAnimationFrame(animate);
