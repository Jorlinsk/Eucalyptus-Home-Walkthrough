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
const removed = boxes.map(()=>0), kept=[];
function pos(index,axis){return raw.readFloatLE(4+4*(axis*count+index));}
for(let p=dataEnd;p<raw.length;p+=12){
 const indices=[raw.readUInt32LE(p),raw.readUInt32LE(p+4),raw.readUInt32LE(p+8)];
 const pts=indices.map(i=>[pos(i,0),pos(i,1),pos(i,2)]);
 const hit=boxes.findIndex(b=>pts.every(v=>v.every((x,k)=>x>=b.min[k]-.00001&&x<=b.max[k]+.00001)) &&
   Math.max(...pts.map(v=>v[1])) > b.floor+.001);
 if(hit>=0)removed[hit]++;else kept.push(...indices);
}
if(removed.some(n=>n<50) || removed.some(n=>n>12000)) throw Error('Unexpected obsolete-mesh counts: '+removed);
const output=Buffer.alloc(dataEnd+kept.length*4); raw.copy(output,0,0,dataEnd);
kept.forEach((n,i)=>output.writeUInt32LE(n,dataEnd+i*4));
fs.writeFileSync(path,zlib.gzipSync(output,{level:9,mtime:0}).toString('base64'));
console.log('Removed obsolete triangles:',boxes.map((b,i)=>b.name+' '+removed[i]).join(', '));
