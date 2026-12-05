// Optional destinations on the paper map. No quest, selected goal or history.
export const WALKING_DESTINATIONS=Object.freeze([
 {id:'terraced-fields',title:'空の段畑へ',promise:'谷を登って、ガラスの屋根を小さく見下ろす。',arrival:'畦の下に、あの温室の屋根。帰りは森の市へ寄っても。'},
 {id:'glacier-rest',title:'雪嶺の休み場へ',promise:'二つの峰の下へ。腰掛けから遠い風車丘を探す。',arrival:'雪の峰と、遠くの風車丘。帰りの道は、来たときと違う眺め。'},
 {id:'night-arch',title:'灯の河港へ',promise:'水辺の道をたどり、灯りのある大きな石橋へ。',arrival:'石橋のそばに、小さな灯り。海岸を回って帰る道もある。'}
]);
export function nextWalkingLeg(rooms,fromId,destinationId){
 const byId=new Map(rooms.map(r=>[r.id,r]));if(!byId.has(fromId)||!byId.has(destinationId))throw Error('Unknown walking destination');
 const q=[{id:fromId,path:[]}],seen=new Set([fromId]);
 for(let i=0;i<q.length;i++){
  const entry=q[i];if(entry.id===destinationId){const direction=entry.path[0]??null;return {direction,nextId:direction?byId.get(fromId).connections[direction]:null,arrived:!direction,directions:entry.path};}
  const room=byId.get(entry.id);for(const d of ['N','E','S','W']){const next=room.connections[d];if(next&&!seen.has(next)){seen.add(next);q.push({id:next,path:[...entry.path,d]});}}
 }
 throw Error('Disconnected walking destination');
}
