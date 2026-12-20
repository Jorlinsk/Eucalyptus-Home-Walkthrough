// Verify the plan-based room assignment and that visible furniture leaves usable routes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const page=fs.readFileSync('index.html','utf8'),scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const ctx=vm.createContext({});const [model,nav]=vm.runInContext(scripts[1][1]+'\n;[MODEL,makeNav(MODEL)]',ctx);
const floor=2,room=name=>model.levels[floor].rooms.find(r=>r.name===name);
const objects=model.objects,one=name=>{const found=objects.filter(o=>o.name===name&&o.visible===true);assert.equal(found.length,1,name);return found[0]};
const washer=one('Main laundry WashTower'),service=model.levels[floor].areas.find(a=>a.name==='Laundry');
assert.equal(washer.level,floor);assert(washer.x>=service.x&&washer.x+washer.w<=service.x+service.w&&washer.z>=service.z&&washer.z+washer.d<=service.z+service.d);
assert(!objects.some(o=>o.level===0&&o.name==='LG WashTower WT40 in laundry joinery'&&o.visible===true));
const wall=one('Foyer kitchen-side return');assert(wall.collide&&wall.w>=.9&&wall.d<=.15);
assert(nav.route(1,[.7,4.33],[3.08,3.65]),'foyer-to-kitchen route');
const cases=[['Bedroom 3','Bedroom 3 matching wardrobe (placement provisional)','Bedroom 3 twin bed oak platform','z'],['Bedroom 4','Bedroom 4 matching wardrobe (placement provisional)','Bedroom 4 twin bed oak platform','z'],['Bedroom 5','Room 5 full-height wardrobe carcass','Bedroom 5 twin bed oak platform','left'],['Infill bedroom','Planned infill bedroom full-height wardrobe carcass','Infill bedroom twin bed oak platform','north']];
const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.z<b.z+b.d&&a.z+a.d>b.z;
for(const [name,cname,bname,side] of cases){
 const closet=one(cname),bed=one(bname),desk=one(name+' desk oak top'),chair=one(name+' desk chair seat');
 const clear=side==='z'?closet.z-(bed.z+bed.d):side==='left'?bed.x-(closet.x+closet.w):side==='north'?bed.z-(closet.z+closet.d):closet.x-(bed.x+bed.w);
 assert(clear>=.85-1e-6,name+' closet frontage');assert(!overlaps(bed,desk)&&!overlaps(bed,chair),name+' bed and desk/chair overlap');
 assert(bed.collide&&desk.collide&&chair.collide,name+' furniture collision');
 const dest=room(name);assert(nav.valid(floor,dest.x,dest.z)&&nav.route(floor,[3.95,4.02],[dest.x,dest.z]),name+' route');
 console.log(name+': modeled closet clearance '+Math.round(clear*100)+' cm; route and furniture footprints checked');
}
for(const [name,point] of [['Bedroom 3',[6.7,2.30]],['Bedroom 4',[1.0,1.60]],['Bedroom 5',[1.05,7.15]],['Infill bedroom',[5.8,6.40]]]){
 const r=room(name);assert(nav.valid(floor,...point)&&nav.route(floor,[r.x,r.z],point),name+' wardrobe access route');
}
const infillWall=objects.find(o=>o.name==='infill bedroom stair wall');
const infillCloset=one('Planned infill bedroom full-height wardrobe carcass');
const infillBed=one('Infill bedroom twin bed oak platform');
assert(Math.abs(infillCloset.z-(infillWall.z+infillWall.d))<.02,'Infill closet against stair wall');
assert(infillBed.z+infillBed.d>9.30,'Infill bed on opposite wall');
assert(!overlaps(infillCloset,one('Infill bedroom desk oak top')));
const fifth=room('Bedroom 5');for(const name of ['Bedroom 5 ensuite','Children’s balcony']){
 const r=room(name);assert(nav.route(floor,[fifth.x,fifth.z],[r.x,r.z]),name+' from bedroom route');
}
const laundry=room('Laundry room');assert(nav.valid(floor,laundry.x,laundry.z)&&nav.route(floor,[3.95,4.02],[laundry.x,laundry.z]));
console.log('Kids-floor laundry, foyer return and furniture routes checked. Dimensions are model estimates, not site measurements.');
