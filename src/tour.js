// A single room picker spans all four floors, along with a continuous guided tour.
let tour=null;
const tourNames=[['Playroom','Mudroom','Guest bedroom','Under-stair storage'],['Foyer','Kitchen','Coffee nook','Living / dining overview','Dining & library','Main terrace'],['Bedroom 3','Bedroom 4','Bedroom 5','Laundry room','Infill bedroom'],['Master bedroom','Terrace-side closet','Master bathroom','Office','Attic terrace']];
function cancelTour(stopCurrent=false){if(!tour)return;tour=null;dirty=true;$('tour').textContent='Tour';$('tour').classList.remove('active');if(stopCurrent&&walking)stop();}
function goRoom(i,j){cancelTour();if(walking)stop('');if(floor!==i)setFloor(i);let r=MODEL.levels[i]?.rooms[j];if(!r)return false;mapOpen=false;$('mapPanel').hidden=true;return walkTo(r.x,r.z,r.name,r.yaw);}
function initDestinations(){
 let sel=$('quickRoom');sel.append(new Option('Choose room…',''));for(let i=0;i<4;i++){let opt=document.createElement('optgroup');opt.label=MODEL.levels[i].name;for(let [j,r] of MODEL.levels[i].rooms.entries())opt.append(new Option(r.name,i+':'+j));sel.append(opt);}
 sel.onchange=()=>{if(!sel.value)return;let [i,j]=sel.value.split(':').map(Number);sel.value='';goRoom(i,j)};
 $('tour').onclick=()=>tour?cancelTour(true):startTour();
 for(let b of document.querySelectorAll('#floors button,#reset,#upFloor,#downFloor,#stopWalk,#roomSelect,#map,.dpad button')){b.addEventListener(b.matches('select')?'change':b.matches('#map,.dpad button')?'pointerdown':'click',()=>cancelTour(),true);}
 window.addEventListener('keydown',e=>{if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','escape'].includes(e.key.toLowerCase()))cancelTour(true)},true);
}
function startTour(){
 if(walking)stop('');setFloor(0);mapOpen=false;$('mapPanel').hidden=true;
 tour={steps:tourNames.flatMap((names,i)=>names.map(name=>({i,name}))),index:0,next:performance.now(),arrivedAt:0,skipped:[]};$('tour').textContent='End tour';$('tour').classList.add('active');notify('Guided tour · all four floors',3);
}
function tickTour(now){
 if(!tour||walking||!$('notesPanel').hidden)return;
 if(now<tour.next){if(tour.arrivedAt)dirty=true;return;}
 tour.arrivedAt=0;
 let t=tour.steps[tour.index];if(!t){let skipped=tour.skipped.length;cancelTour();notify(skipped?'Tour finished · '+skipped+' destinations skipped':'Tour complete · all four floors',4);return}
 if(floor!==t.i){stairs(t.i>floor?1:-1);if(!walking){tour.skipped.push('stair to '+t.i);cancelTour();notify('Tour stopped: stair route unavailable. Choose another room.',5);return}tour.next=now+1000;return}
 let r=MODEL.levels[floor].rooms.find(r=>r.name===t.name);if(!r||!walkTo(r.x,r.z,r.name,r.yaw))tour.skipped.push(t.name);
 tour.index++;tour.next=now+1400;
}
// Raycast to floor; never teleport through furniture, walls, or glass.
function screenRay(x,y){let rc=canvas.getBoundingClientRect(),aspect=rc.width/rc.height,nx=(x-rc.left)/rc.width*2-1,ny=1-(y-rc.top)/rc.height*2;
 let v=viewMode==='eye'?(aspect<1?Math.min(1.50,1.18/aspect):1.10):(aspect<1?1.55:1.22),t=Math.tan(v/2),yaw=renderEye.yaw,p=renderEye.pitch;
 let f=[Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p)],right=[-Math.cos(yaw),0,Math.sin(yaw)],up=cross(right,f);
 return unit(f.map((a,i)=>a+right[i]*nx*t*aspect+up[i]*ny*t));
}
function tapFloor(x,y,quiet=false){
 if(walking?.stair)return false;let a=[renderEye.x,renderEye.y,renderEye.z],d=screenRay(x,y),h=MODEL.levels[floor].elevation+.012;
 if(d[1]>=-.04)return false;let t=(h-a[1])/d[1];if(t<.2||t>16)return false;
 let b=a.map((v,k)=>v+d[k]*t);
 if(blockers.some(o=>o.role!=='floor'&&cameraHit(a,b,o,0)<.94))return false;
 let p=nav.nearest(floor,b[0],b[2]);if(!p||Math.hypot(p[0]-b[0],p[1]-b[2])>.48)return false;
 cancelTour();if(walking)stop('');return walkTo(p[0],p[1],'selected floor spot');
}

function mult(a,b){let m=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)m[j*4+i]+=a[k*4+i]*b[j*4+k];return m}
function projection(fov,aspect,near,far){let f=1/Math.tan(fov/2),q=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*q,-1,0,0,2*far*near*q,0])}
function view(eye=renderEye){let t=eye.yaw,p=eye.pitch,f=[Math.sin(t)*Math.cos(p),Math.sin(p),Math.cos(t)*Math.cos(p)],s=[-Math.cos(t),0,Math.sin(t)],u=cross(s,f),pos=[eye.x,eye.y,eye.z],dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);return new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,pos),-dot(u,pos),dot(f,pos),1])}
function resize(){let rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,innerWidth<800?1.5:1.7),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}gl.viewport(0,0,w,h)}
// A small, room-local planar reflection; one extra pass only while near the closet.
let closetReflection=null,closetReflectionFailed=false,mirrorActive=false;
function makeClosetReflection(){
 const size=256,tex=gl.createTexture(),dummy=gl.createTexture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 const good=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
 gl.bindTexture(gl.TEXTURE_2D,dummy);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.activeTexture(gl.TEXTURE0);
 if(!good){gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.deleteTexture(tex);gl.deleteTexture(dummy);closetReflectionFailed=true;return null;}
 gl.uniform1i(loc.uMirrorTex,2);return {size,tex,dummy,fb,depth,matrix:null,last:-Infinity};
}
function renderClosetReflection(vertical,aspect){
 const near=floor===3&&renderEye.x>.05&&renderEye.x<3.1&&renderEye.z>.25&&renderEye.z<2.35;
 if(!near){mirrorActive=false;gl.uniform1f(loc.uMirrorEnabled,0);return;}
 let m=closetReflection;if(!m&&!closetReflectionFailed)m=closetReflection=makeClosetReflection();
 if(!m){gl.uniform1f(loc.uMirrorEnabled,0);return;}
 let now=performance.now();
 if(!mirrorActive||now-m.last>65){
  const eye={...renderEye,x:.10-renderEye.x,yaw:-renderEye.yaw};
  m.matrix=mult(projection(vertical,aspect,.035,100),view(eye));m.last=now;
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,m.dummy);
  gl.bindFramebuffer(gl.FRAMEBUFFER,m.fb);gl.viewport(0,0,m.size,m.size);
  gl.clearColor(...(evening?[.23,.31,.42,1]:[.80,.86,.89,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(loc.uMirrorPass,1);gl.uniform1f(loc.uMirrorEnabled,0);gl.uniformMatrix4fv(loc.uVP,false,m.matrix);
  gl.uniform3f(loc.uEye,eye.x,eye.y,eye.z);gl.uniform1f(loc.uEvening,evening?1:0);gl.uniform4f(loc.uPerson,0,0,0,0);gl.uniform1f(loc.uGlass,0);
  gl.disable(gl.BLEND);gl.depthMask(true);drawMesh(solids);drawMesh(visuals);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(loc.uMirrorPass,0);
 }
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.activeTexture(gl.TEXTURE0);
 gl.uniformMatrix4fv(loc.uMirrorVP,false,m.matrix);gl.uniform1f(loc.uMirrorEnabled,1);mirrorActive=true;
}
function render(dt=.035){resize();calcRenderEye(dt);let aspect=canvas.width/canvas.height;let vertical=viewMode==="eye"?(aspect<1?Math.min(1.50,1.18/aspect):1.10):(aspect<1?1.55:1.22);renderClosetReflection(vertical,aspect);gl.clearColor(...(evening?[.23,.31,.42,1]:[.80,.86,.89,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(loc.uVP,false,mult(projection(vertical,aspect,.035,100),view()));gl.uniform3f(loc.uEye,renderEye.x,renderEye.y,renderEye.z);gl.uniform1f(loc.uEvening,evening?1:0);gl.uniform4f(loc.uPerson,camera.x,camera.y-1.64,camera.z,avatarShown?1:0);gl.uniform1f(loc.uGlass,0);gl.disable(gl.BLEND);gl.depthMask(true);drawMesh(solids);drawMesh(visuals);drawAvatar();gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(loc.uGlass,1);drawMesh(glazes);gl.depthMask(true);gl.disable(gl.BLEND);dirty=false;}
