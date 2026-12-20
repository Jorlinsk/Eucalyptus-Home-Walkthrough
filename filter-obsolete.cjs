// Remove superseded baked furnishings; replacements are drawn from the current model.
// Bounds deliberately exclude structural walls and horizontal floor surfaces.
const fs = require('node:fs');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const path = '.viewer/geometry.b64';
const encoded = fs.readFileSync(path, 'utf8');
const hash = crypto.createHash('sha256').update(encoded).digest('hex');
if (hash !== '0dc1ec31a2539c3e6536309fd697500fff0702165c7a356b8d24c924ae625a87')
  throw Error('Packed base changed: review removal bounds before rebuilding');
const raw = zlib.gunzipSync(Buffer.from(encoded, 'base64'));
const count = raw.readUInt32LE(0), dataEnd = 4 + count * 52;
const boxes = [
  {name:'old kitchen backsplash', min:[.649,.929,.015], max:[5.451,1.581,.035], floor:.93},
  {name:'old laundry stack and surround', min:[4.789,-3.651,10.959], max:[5.531,-1.529,11.555], floor:-3.65},
  {name:'old closet run A', min:[.099,6.299,.019], max:[2.581,8.651,.601], floor:6.30},
  {name:'old closet run C', min:[.099,6.299,1.809], max:[2.581,8.651,2.399], floor:6.30}
];
// Older baked versions of the movable children's furniture must be removed before
// the current model draws it at the new positions. Select by original object bounds,
// with a spatial index, and do not remove the horizontal structural floor.
const model=JSON.parse(fs.readFileSync('.viewer/model.json','utf8'));
const obsolete=model.objects.filter(o=>{
 if(o.level!==2||o.visible!==true)return false;
 const n=o.name;
 return /^Bedroom [345] /.test(n)&&(n.includes('twin')||n.includes('headboard')||n.includes('desk ')) ||
  /^Bedroom [34] matching wardrobe/.test(n) ||
  /^Infill bedroom /.test(n)&&(n.includes('twin')||n.includes('headboard')||n.includes('desk ')) ||
  /^Room 5 (full-height wardrobe carcass|wardrobe door|wardrobe handle)/.test(n) ||
  /^Planned infill bedroom full-height wardrobe carcass/.test(n) ||
  /^Infill bedroom wardrobe (door|handle)/.test(n);
}).map(o=>({name:o.name,min:[o.x-.012,o.y-.012,o.z-.012],max:[o.x+o.w+.012,o.y+o.h+.012,o.z+o.d+.012],floor:3.15}));
const cells=new Map(),cell=(x,z)=>Math.floor(x*2)+','+Math.floor(z*2);
for(const b of obsolete){for(let x=Math.floor(b.min[0]*2);x<=Math.floor(b.max[0]*2);x++)for(let z=Math.floor(b.min[2]*2);z<=Math.floor(b.max[2]*2);z++){
 const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(b);
}}
let removedFurniture=0;
const removed = boxes.map(()=>0), kept=[];
function pos(index,axis){return raw.readFloatLE(4+4*(axis*count+index));}
for(let p=dataEnd;p<raw.length;p+=12){
 const indices=[raw.readUInt32LE(p),raw.readUInt32LE(p+4),raw.readUInt32LE(p+8)];
 const pts=indices.map(i=>[pos(i,0),pos(i,1),pos(i,2)]);
 const hit=boxes.findIndex(b=>pts.every(v=>v.every((x,k)=>x>=b.min[k]-.00001&&x<=b.max[k]+.00001)) &&
   Math.max(...pts.map(v=>v[1])) > b.floor+.001);
 if(hit>=0){removed[hit]++;continue;}
 const candidates=cells.get(cell((pts[0][0]+pts[1][0]+pts[2][0])/3,(pts[0][2]+pts[1][2]+pts[2][2])/3))||[];
 const outdated=candidates.some(b=>pts.every(v=>v.every((x,k)=>x>=b.min[k]-.00001&&x<=b.max[k]+.00001))&&Math.max(...pts.map(v=>v[1]))>b.floor+.001);
 if(outdated)removedFurniture++;else kept.push(...indices);
}
if(removed.some(n=>n<50) || removed.some(n=>n>12000) || removedFurniture<500 || removedFurniture>20000) throw Error('Unexpected obsolete-mesh counts: '+removed+' / furniture '+removedFurniture);
const output=Buffer.alloc(dataEnd+kept.length*4); raw.copy(output,0,0,dataEnd);
kept.forEach((n,i)=>output.writeUInt32LE(n,dataEnd+i*4));
fs.writeFileSync(path,zlib.gzipSync(output,{level:9,mtime:0}).toString('base64'));
console.log('Removed obsolete triangles:',boxes.map((b,i)=>b.name+' '+removed[i]).join(', '),', kids furniture',removedFurniture);
