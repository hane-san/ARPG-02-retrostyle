import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {makeFixedRooms,fixedLayout} from '../fixed-screens.js';
import {WALKING_DESTINATIONS,nextWalkingLeg} from '../fixed-trails.js';
import {skyFloor,skyClouds} from '../fixed-sky.js';
test('all 100 places can follow real exits to each optional destination',()=>{
 const rooms=makeFixedRooms();let cases=0;
 for(const from of rooms)for(const goal of WALKING_DESTINATIONS){let current=from,steps=0;const seen=new Set();while(current.id!==goal.id){assert.ok(!seen.has(current.id));seen.add(current.id);const leg=nextWalkingLeg(rooms,current.id,goal.id);assert.equal(current.connections[leg.direction],leg.nextId);assert.ok(current.seams[leg.direction].bands.length);current=rooms.find(r=>r.id===leg.nextId);assert.ok(++steps<100);}assert.deepEqual(nextWalkingLeg(rooms,current.id,goal.id),{direction:null,nextId:null,arrived:true,directions:[]});cases++;}
 assert.equal(cases,300);assert.throws(()=>nextWalkingLeg(rooms,'missing','night-arch'));
});
test('portrait has more open sky without moving or scaling the walking board',()=>{
 for(const [w,h]of[[320,477],[390,753],[844,316]]){const l=fixedLayout(w,h),oldScale=Math.min(.9,(w-24)/480,(h-24)/576),oldSky=Math.max(24*l.scale,(l.y-128*l.scale)*.58);assert.equal(l.scale,oldScale);assert.equal(l.y,h-18-480*oldScale);if(h>w)assert.ok(skyFloor(l)>oldSky+15);else assert.equal(skyFloor(l),oldSky);}
 const room={col:4,row:5},a=skyClouds(room,390,150,.7,1500),b=skyClouds(room,844,150,.7,1500);
 for(const c of a){const same=b.find(d=>Math.abs((d.x-844/2)-(c.x-390/2))<.001&&d.y===c.y);assert.ok(same);assert.equal(c.width,same.width);assert.equal(c.height,same.height);}
});
test('adventure presentation preserves every room, person and physical boundary',()=>{
 const data=JSON.stringify(makeFixedRooms());assert.equal(createHash('sha256').update(data).digest('hex'),'c1d243f50277dad821b104ebde5f058f84a9558b2ed86c92496545eb3c0ffed6');
});
