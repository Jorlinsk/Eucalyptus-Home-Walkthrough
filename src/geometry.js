const color=(s)=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
const mats={tile:1,woodfloor:2,oak:10,lightoak:10,oakbead:10,sage:3,limewash:22,cabinetCream:3,boysFloor:29,reimsGris:29,bakuTile:24,aquaAccent:26,raylaFloor:23,arenisca:27,masterFloor:30,masterTile:28,gripTile:23,oakShelf:10,cashmere:3,mocha:3,bronzeTextile:3,truffle:13,gray:3,cream:3,tan:3,bedding:3,headwall:3,rust:3,dark:4,metal:4,brass:4,copper:4,black:4,mirror:14,stone:5,counter:5,light:6,glass:7,terrace:8,terraceMain:20,terraceAttic:21,travertine:9,linen:11,rug:12,moss:13,mossTrim:13,olivepaint:13,tilewall:17,stairStone:18,leather:19,glassdark:4,screen:4,porcelain:5};
const opaque=[],glass=[];const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]),unit=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lmap=MODEL.levels.map((l,i)=>({lights:MODEL.lights.filter(o=>o.level===i),block:MODEL.objects.filter(o=>o.level===i&&(['wall','ceiling','furniture','stair-shell'].includes(o.role))&&o.material!=='glass'&&o.w*o.d*o.h>.014),grid:new Map(),cache:new Map()}));
for(let l of lmap)for(let o of l.block){for(let x=Math.floor(o.x);x<=Math.floor(o.x+o.w);x++)for(let z=Math.floor(o.z);z<=Math.floor(o.z+o.d);z++){let id=x*256+z;let arr=l.grid.get(id);if(!arr)l.grid.set(id,arr=[]);arr.push(o)}}
function segmentHit(p,q,o){
 let mn=0,mx=.95;
 for(let k=0;k<3;k++){let key=['x','y','z'][k],sz=['w','h','d'][k],a=o[key]+.004,b=o[key]+o[sz]-.004,d=q[k]-p[k];if(b<a)return false;if(Math.abs(d)<1e-7){if(p[k]<a||p[k]>b)return false;continue}let t0=(a-p[k])/d,t1=(b-p[k])/d;if(t0>t1)[t0,t1]=[t1,t0];mn=Math.max(mn,t0);mx=Math.min(mx,t1);if(mx<=mn)return false;}return mn>.006||mx>.035;
}
function clearRay(l,p,q,owner){
 // Grid broadphase; bounding-box intersections approximate visibility. Excludes source endpoint.
 const seen=new Set();let steps=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/.65));
 for(let j=0;j<=steps;j++){let t=j/steps,id=Math.floor(p[0]+(q[0]-p[0])*t)*256+Math.floor(p[2]+(q[2]-p[2])*t);for(let o of l.grid.get(id)||[]){if(o===owner||seen.has(o))continue;seen.add(o);if(segmentHit(p,q,o))return false;}}
 return true;
}
function lighting(p,n,o){
 const i=o?.level??1,l=lmap[i],key=p.map(v=>Math.round(v*38)).join(',')+'|'+n.map(v=>Math.round(v*5)).join(',');let v=l.cache.get(key);if(v)return v;
 let sample=p.map((x,k)=>x+n[k]*.025),sky=.025,warm=.035;
 let exterior=o?.material?.startsWith('terrace')||(o?.facadeNormal&&n.every((v,i)=>v===o.facadeNormal[i]))||o?.role==='outdoor'||o?.role==='rail';
 if(exterior)sky=.72;
 for(let a of l.lights){
  let q=[a.x,a.y,a.z],delta=sub(q,sample),d2=dot(delta,delta);
  if(d2>38)continue;
  let d=Math.sqrt(d2)||.01,cos=Math.max(0,dot(n,delta)/d);
  let pow=a.kind==='window'?(a.size*1.15)/(1.0+d2*.40):a.size*.95/(.65+d2*.52);
  if(pow<.018)continue;
  let vis=clearRay(l,sample,q,o)?1:.10;
  if(a.kind==='window'){let facing=Math.abs((a.axis==='x'?delta[2]:delta[0])/d);sky+=pow*(.20+.80*cos)*(.38+.62*facing)*vis;}
  else {warm+=pow*(.16+.84*cos)*vis;}
 }
 // Subdued ambient contact shadow at junctions; no actual surveyed photometry.
 if(i===1&&o?.role==='floor'&&n[1]>.5&&p[2]<9.46&&p[2]>5.30){
  let t=9.50-p[2],q=[p[0]+t*.13,p[1]+t*.48,9.50];
  // Direction is illustrative; aperture test prevents light leaking through opaque exterior.
  if(q[0]>3.72&&q[0]<6.93&&q[1]>.04&&q[1]<2.11&&Math.abs(q[0]-5.33)>.055&&clearRay(l,sample,q,o))sky+=.50;
 }
 let ao=1;let cell=Math.floor(sample[0])*256+Math.floor(sample[2]);for(let b of l.grid.get(cell)||[]){if(b===o)continue;let dx=sample[0]-clamp(sample[0],b.x,b.x+b.w),dy=sample[1]-clamp(sample[1],b.y,b.y+b.h),dz=sample[2]-clamp(sample[2],b.z,b.z+b.d),dd=Math.hypot(dx,dy,dz);if(dd<.34)ao=Math.min(ao,.61+.39*dd/.34)}
 v=[Math.min(1.25,sky),Math.min(.95,warm),ao];l.cache.set(key,v);return v;
}
const V=(out,p,n,c,m,ao=1,o=null)=>{let [s,w,a]=lighting(p,n,o);out.push(...p,...n,...c,m,ao*a,s,w)};
function quad(out,p,n,c,m,values=[1,1,1,1],o=null){let ns=Array.isArray(n[0])?n:[n,n,n,n];for(let j of [0,1,2,0,2,3])V(out,p[j],ns[j],c,m,values[j],o);}
function tri(out,p,n,c,m,o){for(let j=0;j<3;j++)V(out,p[j],n,c,m,1,o)}
function polygon(out,p,c,m,o){let n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));if(p.length===3)tri(out,p,n,c,m,o);else quad(out,p,n,c,m,[1,1,1,1],o)}
function faces(o){let x=o.x,y=o.y,z=o.z,X=x+o.w,Y=y+o.h,Z=z+o.d;return [[[[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]],[-1,0,0]],[[[X,y,Z],[X,Y,Z],[X,Y,z],[X,y,z]],[1,0,0]],[[[X,y,z],[X,Y,z],[x,Y,z],[x,y,z]],[0,0,-1]],[[[x,y,Z],[x,Y,Z],[X,Y,Z],[X,y,Z]],[0,0,1]],[[[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],[0,-1,0]],[[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],[0,1,0]]]}
function interp(p,u,v){return p[0].map((x,k)=>x+(p[1][k]-x)*u+(p[3][k]-x)*v)}
function plain(o,c,m,out){
 for(let [p,n] of faces(o)){
  let co=c,mat=m;if(o.facadeNormal&&n.every((v,i)=>v===o.facadeNormal[i])){co=o.facadeStyle==='limestone'?[.78,.75,.68]:[.49,.49,.465];mat=o.facadeStyle==='limestone'?23:22}
  const d1=Math.hypot(...sub(p[1],p[0])),d2=Math.hypot(...sub(p[3],p[0]));
  // Fine surface grid allows interpolated window shadows; small furniture uses one quad.
  const res=['floor','wall','ceiling'].includes(o.role)?.19:0.36;
  let U=Math.max(1,Math.ceil(d1/res)),W=Math.max(1,Math.ceil(d2/res));
  if(o.role==='outdoor'){U=1;W=1}
  for(let j=0;j<U;j++)for(let k=0;k<W;k++){let a=j/U,b=(j+1)/U,c0=k/W,d=(k+1)/W;let pp=[interp(p,a,c0),interp(p,b,c0),interp(p,b,d),interp(p,a,d)];quad(out,pp,n,co,mat,[1,1,1,1],o)}
 }
}
function rounded(o,c,m,out){
 // Separate seat pads and ease upholstery edges inside the original envelope.
 if(/cushions/i.test(o.name)&&!o.pad){
  let k=o.d>o.w?'d':'w',axis=k==='d'?'z':'x',count=Math.ceil(o[k]/1.08),step=o[k]/count;
  for(let i=0;i<count;i++)rounded({...o,pad:true,radius:.073,[axis]:o[axis]+step*i+.003,[k]:step-.006},c,m,out);return
 }
 const chair=o.name==='Dining curved upholstered back',soft=chair||o.pad||/pillow|duvet|bedding|upholstered seat/i.test(o.name);

 const center=[o.x+o.w/2,o.y+o.h/2,o.z+o.d/2],half=[o.w/2,o.h/2,o.d/2],r=Math.min(o.radius||.025,...half)*.98,core=half.map(v=>v-r);
 function point(p){let q=sub(p,center),b=q.map((x,k)=>clamp(x,-core[k],core[k])),n=unit(sub(q,b));let a=b.map((x,k)=>x+n[k]*r+center[k]);
 if(soft){
  let k=chair?(o.w<o.d?0:2):1,j=k===0?2:0,h=3-k-j;
  let t=q[j]/half[j],v=q[h]/half[h],bulge=chair?.009:.018;
  a[k]+=n[k]*bulge*(1-t*t)*(1-v*v);
  if(chair){let sign=center[k]<(k===0?2.65:7.18)?1:-1;a[k]+=sign*(.041*t*t-.019*v);n[j]-=n[k]*sign*.082*t/half[j];n[h]+=n[k]*sign*.019/half[h]}
  n[j]+=Math.abs(n[k])*2*bulge*t*(1-v*v)/half[j];n[h]+=Math.abs(n[k])*2*bulge*v*(1-t*t)/half[h];n=unit(n)
 }
 return [a,n]}
 for(let [p,n] of faces(o)){let du=Math.hypot(...sub(p[1],p[0])),dv=Math.hypot(...sub(p[3],p[0]));let U=[0,r/du*.33,r/du,1-r/du,1-r/du*.33,1],W=[0,r/dv*.33,r/dv,1-r/dv,1-r/dv*.33,1];if(soft){U.splice(3,0,.5);W.splice(3,0,.5)}for(let j=0;j<U.length-1;j++)for(let k=0;k<W.length-1;k++){let pp=[interp(p,U[j],W[k]),interp(p,U[j+1],W[k]),interp(p,U[j+1],W[k+1]),interp(p,U[j],W[k+1])].map(point);quad(out,pp.map(v=>v[0]),pp.map(v=>v[1]),c,m,[1,1,1,1],o)}}
}
function lathe(o,c,m,out){
 const profile=o.profile||[[0,1],[1,1]],cx=o.x+o.w/2,cz=o.z+o.d/2,steps=o.pleats?36:20;
 function p(k,j){let a=j*2*Math.PI/steps,rr=profile[k][1]*(o.pleats?(.965+.035*(j%2)):1);return[cx+Math.cos(a)*o.w/2*rr,o.y+o.h*profile[k][0],cz+Math.sin(a)*o.d/2*rr]}
 for(let k=0;k<profile.length-1;k++){for(let j=0;j<steps;j++){let pp=[p(k,j),p(k,j+1),p(k+1,j+1),p(k+1,j)];let dr=profile[k+1][1]-profile[k][1],dy=(profile[k+1][0]-profile[k][0])*o.h;let normals=[j,j+1,j+1,j].map(a=>{let t=a*2*Math.PI/steps;return unit([Math.cos(t)*dy/(o.w/2),-dr,Math.sin(t)*dy/(o.d/2)])});quad(out,pp,normals,c,m,[1,1,1,1],o)}}
 for(let j=0;j<steps;j++){tri(out,[[cx,o.y,cz],p(0,j),p(0,j+1)],[0,-1,0],c,m,o);let k=profile.length-1;tri(out,[[cx,o.y+profile[k][0]*o.h,cz],p(k,j+1),p(k,j)],[0,1,0],c,m,o)}
}
function stairPrism(o,c,m,out){
 let x=o.x,X=x+o.w,y=o.y,Y=o.y+o.h,z=o.z,Z=z+o.d,up=o.direction>0,r=o.rise||.16;
 let a=[x,y+(up?0:r),z],b=[X,y+(up?r:0),z],cc=[X,Y,z],d=[x,Y,z],A=[a[0],a[1],Z],B=[b[0],b[1],Z],C=[X,Y,Z],D=[x,Y,Z];
 for(let pp of [[a,b,cc,d],[A,D,C,B],[a,A,B,b],[d,cc,C,D],[a,d,D,A],[b,B,C,cc]])polygon(out,pp,c,m,o)
}
function slopedRail(o,c,m,out){for(let [p,n] of faces(o)){let pp=p.map(q=>[q[0],q[1]+(q[0]-o.x)/o.w*o.slope,q[2]]);polygon(out,pp,c,m,o)}}
function archMesh(o,c,m,out){
 let axis=o.axis,span=axis==='x'?o.w:o.d,depth=axis==='x'?o.d:o.w,mid=span/2,r=mid,trim=o.trim||.045,spring=o.spring;
 function p(t,r0,face){let u=mid+Math.cos(t)*r0,v=spring+Math.sin(t)*r0;return axis==='x'?[o.x+u,o.y+v,o.z+face*depth]:[o.x+face*depth,o.y+v,o.z+u]}
 for(let j=0;j<28;j++){let t=j*Math.PI/28,t2=(j+1)*Math.PI/28;for(let face of [0,1])polygon(out,[p(t,r,face),p(t2,r,face),p(t2,r-trim,face),p(t,r-trim,face)],c,m,o);for(let rr of [r,r-trim])polygon(out,[p(t,rr,0),p(t2,rr,0),p(t2,rr,1),p(t,rr,1)],c,m,o)}
 for(let a of [0,span-trim])plain(axis==='x'?{...o,x:o.x+a,w:trim,h:spring}:{...o,z:o.z+a,d:trim,h:spring},c,m,out);
}
function archInfill(o,c,m,out){
 let ax=o.axis,span=ax==='x'?o.w:o.d,dep=ax==='x'?o.d:o.w,r=span/2;
 function p(t,f,top){let a=r+Math.cos(t)*r,h=top?r:Math.sin(t)*r;return ax==='x'?[o.x+a,o.y+h,o.z+f*dep]:[o.x+f*dep,o.y+h,o.z+a]}
 for(let j=0;j<32;j++){let a=j*Math.PI/32,b=(j+1)*Math.PI/32;for(let f of [0,1])polygon(out,[p(a,f,0),p(b,f,0),p(b,f,1),p(a,f,1)],c,m,o);polygon(out,[p(a,0,0),p(b,0,0),p(b,1,0),p(a,1,0)],c,m,o);}
}
function foliage(o,c,out){
 const cx=o.x+o.w*.5,cz=o.z+o.d*.5;
 const count=o.w>.5?48:23;
 for(let j=0;j<count;j++){
  const a=j*2.39996+o.x*13.7,rr=.11+.75*((j*17%29)/29),yy=.12+.83*((j*11%31)/31);
  const base=[cx+Math.cos(a)*o.w*.44*rr,o.y+o.h*yy,cz+Math.sin(a)*o.d*.44*rr];
  const L=Math.min(o.w,o.d)*(.28+.14*((j*7%13)/13)),W=L*.28;
  const dir=unit([Math.cos(a),.36+((j%5)-2)*.23,Math.sin(a)]),side=unit(cross(dir,[0,1,0]));
  const q=base.map((v,k)=>v+dir[k]*L*.45),tip=base.map((v,k)=>v+dir[k]*L),p=q.map((v,k)=>v+side[k]*W),r=q.map((v,k)=>v-side[k]*W);
  const mid=q.map((v,k)=>v+(k===1?.009:0)),n=unit(cross(sub(p,base),sub(mid,base))),co=c.map(k=>k*(.83+.28*((j*19%29)/29)));
  for(let pp of [[base,p,mid],[p,tip,mid],[tip,r,mid],[r,base,mid]])tri(out,pp,n,co,0,o);
 }
}
function meshBox(o){
 let c=color(MODEL.materials[o.material]||'#c2b9a7'),m=o.shape==='art'?(o.art==='landscape'?15:16):mats[o.material]||0,out=o.material==='glass'?glass:opaque;
 if(o.material==='limewash')m=22;if(o.name.includes('fluted linen')){m=24;o={...o,radius:.026}}
 if(o.name.includes("pendant underside"))o={...o,y:2.122,h:.014};if(o.material.startsWith('sefer')||o.name.includes('bound volume'))m=25;
 if(o.role==='conditional')c=[.88,.84,.73];
 if(o.shape==='rounded')rounded(o,c,m,out);else if(o.shape==='foliage')foliage(o,c,out);else if(o.shape==='lathe')lathe(o,c,m,out);else if(o.shape==='arch')archMesh(o,c,m,out);else if(o.shape==='archInfill')archInfill(o,c,m,out);else if(o.shape==='stairPrism')stairPrism(o,c,m,out);else if(o.shape==='beam')slopedRail(o,c,m,out);else plain(o,c,m,out)
}
function buffer(v){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v instanceof Float32Array?v:new Float32Array(v),gl.STATIC_DRAW);return{buffer:b,count:v.length/13}}
function loadScene(){
 const encoded=atob('%%geometry.b64%%'),bytes=new Uint8Array(encoded.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=encoded.charCodeAt(i);
 const raw=fflate.gunzipSync(bytes),num=new Uint32Array(raw.buffer,0,1)[0],src=new Float32Array(raw.buffer,4,num*13),indices=new Uint32Array(raw.buffer,4+num*52);
 const indexed=gl.getExtension('OES_element_index_uint'),v=new Float32Array((indexed?num:indices.length)*13);
 for(let k=0;k<13;k++)for(let i=0;i<v.length/13;i++)v[i*13+k]=src[k*num+(indexed?i:indices[i])];
 let m=buffer(v);
 if(indexed){m.index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);m.count=indices.length}
 return m
}
function drawTriangles(m){
 if(m.index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0)}
 else gl.drawArrays(gl.TRIANGLES,0,m.count)
}
for(let o of MODEL.objects)if(o.material==='glass')meshBox(o);
// Model appliance doors as concentric circular fronts, rather than flat rectangular blocks.
// Geometry stays inside the existing appliance footprint and does not affect navigation.
function laundryDoor(o){
 const cx=o.x+o.w/2, cy=o.y+o.h/2, z=o.z-.004, n=[0,0,-1], steps=32;
 function ring(r0,r1,col,mat,depth){
  for(let j=0;j<steps;j++){
   const a=2*Math.PI*j/steps,b=2*Math.PI*(j+1)/steps;
   const p=(r,t)=>[cx+r*Math.cos(t),cy+r*Math.sin(t),z-depth];
   quad(opaque,[p(r0,a),p(r1,a),p(r1,b),p(r0,b)],n,col,mat);
  }
 }
 const radius=Math.min(o.w,o.h)*.54;
 ring(0,radius,[.66,.67,.65],4,0);
 ring(0,radius*.79,[.12,.15,.16],4,.002);
 ring(0,radius*.61,[.20,.24,.24],14,.004);
 ring(radius*.80,radius*.88,[.85,.85,.82],4,.006);
}
for(let o of MODEL.objects)if(o.visible===true){
 const centerCloset=(/^Master closet [AC] (hanging garment|brass hanging rail)$/.test(o.name) && o.x>.95 && o.x<1.75);
 if(centerCloset)continue; // Center bays contain drawers and folded storage.
 if(o.name==='Laundry door fascia')laundryDoor(o);else meshBox(o);
}
// The centered display and seams distinguish the washer and dryer within the same tower.
meshBox({name:'Laundry center controls',level:0,role:'detail',material:'dark',x:4.91,y:-2.835,z:10.959,w:.46,h:.068,d:.012});
for(let i=0;i<4;i++)meshBox({name:'Laundry control button',level:0,role:'detail',material:'white',x:4.95+i*.045,y:-2.81,z:10.955,w:.018,h:.014,d:.004});
meshBox({name:'Laundry control display',level:0,role:'detail',material:'glassdark',x:5.17,y:-2.823,z:10.954,w:.13,h:.035,d:.004});
// Open white wardrobe center bays, inspired by the selected closet study.
for(const side of ['A','C']){
 const face=side==='A'?.565:1.825, shelfZ=side==='A'?.06:1.89;
 for(const x of [.15,.96,1.79])meshBox({name:'Closet warm shelf lighting',level:3,role:'detail',material:'light',x,y:8.39,z:side==='A'?.43:1.94,w:.69,h:.012,d:.018});
 for(let i=0;i<4;i++){
  const y=6.32+i*.235;
  meshBox({name:'Closet drawer',level:3,role:'furniture',material:'cabinetCream',x:.965,y,z:face,w:.75,h:.218,d:.02});
  meshBox({name:'Closet drawer pull',level:3,role:'furniture',material:'brass',x:1.245,y:y+.165,z:side==='A'?face+.021:face-.011,w:.19,h:.012,d:.01});
 }
 for(const y of [7.62,7.98]){
  meshBox({name:'Closet center shelf',level:3,role:'furniture',material:'cabinetCream',x:.95,y,z:shelfZ,w:.79,h:.025,d:.48});
  for(let layer=0;layer<2;layer++)
   meshBox({name:'Folded closet linen',level:3,role:'detail',material:layer?'linen':'cream',shape:'rounded',radius:.012,x:1.06,y:y+.027+layer*.065,z:shelfZ+.08,w:.52,h:.058,d:.30});
 }
}
let solids=loadScene(),glazes=buffer(glass),visuals=buffer(opaque);
opaque.length=0;glass.length=0;for(let l of lmap){l.cache.clear();l.grid.clear();l.block=[]}
function drawMesh(mesh){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);for(let [n,size,offset] of [['aPos',3,0],['aNorm',3,3],['aCol',3,6],['aMat',1,9],['aAO',1,10],['aLight',2,11]])if(loc[n]>=0){gl.enableVertexAttribArray(loc[n]);gl.vertexAttribPointer(loc[n],size,gl.FLOAT,false,52,offset*4)}drawTriangles(mesh)}
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.80,.86,.89,1);gl.disable(gl.CULL_FACE);
let evening=false;

