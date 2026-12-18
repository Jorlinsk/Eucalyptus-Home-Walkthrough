// Node 20+. Operate only on trusted checkouts. No dependencies.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { gunzipSync } = require('node:zlib');
const html = fs.readFileSync('index.html','utf8');
const dir = '.viewer/';
const parts = ['model.json','geometry.b64','atlas.b64'];
const tokens = parts.map(name => '%%'+name+'%%');
function split(page) {
  const data = [];
  const template = page.replace(/const MODEL=(.+);|atob\('([A-Za-z0-9+/=]+)'\)/g,
    (match, model, packed) => {
      const i = data.push(model || packed)-1;
      return match.replace(model || packed, tokens[i]);
    });
  assert.equal(data.length,3);
  return {template,data};
}
function join(template,data) {
  return tokens.reduce((s,t,i) => {
    assert.equal(s.split(t).length,2,t);
    return s.replace(t,()=>data[i]);
  },template);
}
function check(page) {
  const {template,data} = split(page);
  assert.equal(join(template,data),page);
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,3);
  for (const [,code] of scripts) new vm.Script(code);
  const ctx = vm.createContext({});
  const [model,nav] = vm.runInContext(scripts[1][1]+'\n;[MODEL,makeNav(MODEL)]',ctx);
  const tour = vm.runInContext(page.match(/const tourNames=.*;/)[0]+'tourNames',ctx);
  assert.equal(model.levels.length,4);
  assert.equal(model.stairs.length,3);
  assert.equal(tour.length,4);
  const raw = gunzipSync(Buffer.from(data[1],'base64'));
  const n = raw.readUInt32LE();
  const offset = 4+n*52;
  assert(n>0 && raw.length>offset && (raw.length-offset)%12===0);
  for(let i=offset;i<raw.length;i+=4) assert(raw.readUInt32LE(i)<n);
  assert.equal(Buffer.from(data[2],'base64').length,512*256);
  let rooms = 0;
  const point = r => [r.x,r.z];
  const landing = p => [p[0],p[2]];
  function route(i,a,b) {
    const path = nav.route(i,a,b);
    assert(path && path.every((p,j)=>!j || nav.line(i,path[j-1],p)),
      'Blocked route on floor '+i+' from '+a+' to '+b);
  }
  for(const [i,l] of model.levels.entries()) {
    const start = point(l.rooms[0]);
    assert(nav.valid(i,...start));
    for(const room of l.rooms) {
      route(i,start,point(room));
      rooms++;
    }
    let pos = i ? landing(model.stairs[i-1].points.at(-1)) : start;
    for(const name of tour[i]) {
      const room = l.rooms.find(r=>r.name===name);
      assert(room,name);
      route(i,pos,point(room));
      pos = point(room);
    }
    if(i===3) continue;
    const s = model.stairs[i];
    assert(s.from===i && s.to===i+1);
    route(i,pos,landing(s.points[0]));
    assert(s.points.every((p,j)=>!j || p[1]>=s.points[j-1][1]));
    assert(Math.abs(s.points.at(-1)[1]-model.levels[i+1].elevation)<1e-6);
  }
  assert(rooms>=31 && tour.flat().length>=18);
  console.log('Passed:',rooms,'destinations,',tour.flat().length,'tour stops, 3 stairs,',n,'vertices, atlas and round trip');
}
switch(process.argv[2] || 'check') {
  case 'check': check(html); break;
  case 'extract': {
    check(html);
    const {template,data} = split(html);
    fs.mkdirSync(dir);
    fs.writeFileSync(dir+'base.html',html);
    fs.writeFileSync(dir+'viewer.html',template);
    parts.forEach((p,i)=>fs.writeFileSync(dir+p,data[i]));
    break;
  }
  case 'build': {
    const read = p=>fs.readFileSync(dir+p,'utf8');
    assert(read('base.html')===html,'index.html changed since extraction. Reconcile edits first.');
    const page = join(read('viewer.html'),parts.map(read));
    check(page);
    fs.writeFileSync(dir+'candidate.html',page);
    fs.renameSync(dir+'candidate.html','index.html');
    break;
  }
  default: throw Error('Use check, extract or build');
}
