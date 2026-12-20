// Third-person camera rides behind the navigation anchor, never alters geometry or path finding.
// The existing camera variable stores the avatar's eye/heading. The render camera is separate.
let viewMode='follow',followDistance=2.65,followPose=null,avatarFacing=null,walkPhase=0,walkAmount=0,prevPlayer=null;
let avatarShown=false,renderEye={...camera};
const blockers=MODEL.objects.filter(o=>o.visible!==false&&['wall','ceiling','floor','furniture','frame','stair','stair-shell','rail','glass'].includes(o.role)&&o.w*o.d*o.h>.005);
function cameraHit(a,b,o,pad=.09){
 let lo=0,hi=1;
 for(let k=0;k<3;k++){let key=['x','y','z'][k],sz=['w','h','d'][k],l=o[key]-pad,h=o[key]+o[sz]+pad,d=b[k]-a[k];if(Math.abs(d)<1e-6){if(a[k]<l||a[k]>h)return 1;continue}let s=(l-a[k])/d,t=(h-a[k])/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(hi<=lo)return 1;}
 return Math.max(0,lo);
}
function safeCamera(a,b){
 let t=1;for(let o of blockers){let r=cameraHit(a,b,o);if(r<t)t=r;}
 let distance=Math.hypot(...sub(b,a));if(t<1)t=Math.max(0,t-.075/Math.max(.01,distance));
 return {p:a.map((x,k)=>x+(b[k]-x)*t),t,distance:distance*t};
}
let clearSince=null;
function tourAvatarVisible(sep){
 // Hide immediately for clearance. Ignore short openings between obstacles.
 if(!showAvatar(sep)){clearSince=null;return false;}
 if(avatarShown)return true;
 let now=performance.now();
 if(clearSince===null)clearSince=now;
 return now-clearSince>=500;
}
function showAvatar(sep){
 return viewMode==='follow' && sep>(avatarShown ? .96 : 1.18);
}
function resetFollow(){clearSince=null;avatarShown=false;followPose=null;avatarFacing=camera.yaw;prevPlayer=null;walkAmount=0;dirty=true;}
function setViewMode(mode){viewMode=mode;resetFollow();$('perspective').textContent=mode==='follow'?'Follow':mode==='wide'?'Room':'Eye';$('perspective').setAttribute('aria-label','Perspective: '+(mode==='follow'?'Follow person':mode==='wide'?'Wide room view':'First person')+'. Tap to change');$('perspective').setAttribute('aria-pressed',mode==='eye'?'false':'true');$('crosshair').style.opacity=mode==='eye'?'1':'0';notify(mode==='follow'?'Follow the walking person':mode==='wide'?'Wider room view · without avatar':'First-person view',1.4);}
// Tour camera: a single trailing axis, continuously compressed by obstacles.
// No side-to-side switching or binary jump from follow to eye.
function tourRenderEye(dt){
 let a=[camera.x,camera.y-.03,camera.z],f=[Math.sin(camera.yaw),0,Math.cos(camera.yaw)];
 let elapsed=tour.arrivedAt&&!walking ? performance.now()-tour.arrivedAt-1350 : 0;
 let ramp=clamp(elapsed/400,0,1);
 let scan=Math.sin(Math.PI*2*clamp(elapsed/4400,0,1))*.19*ramp*ramp*(3-2*ramp);
 if(viewMode!=='follow')avatarShown=false;
 if(viewMode==='eye'){renderEye={...camera,yaw:camera.yaw+scan};followPose=null;return renderEye;}
 let wanted=viewMode==='wide'?Math.min(2.5,followDistance+.3):Math.min(1.95,followDistance);
 if(walking?.stair)wanted=Math.min(wanted,.95);
 let goal=[a[0]-f[0]*wanted,a[1]+.34,a[2]-f[2]*wanted];
 let safe=safeCamera(a,goal);
 // Check the upcoming path, too, so the camera begins to retract before the doorway.
 if(walking&&walking.index<walking.points.length){
  let p=tourLookAhead(walking,.65),dx=p[0]-a[0],dz=p[2]-a[2],len=Math.hypot(dx,dz);
  if(len>.08){
   let ahead=[p[0],p[1]-.03,p[2]],future=safeCamera(ahead,[ahead[0]-dx/len*wanted,ahead[1]+.34,ahead[2]-dz/len*wanted]);
   // Ease out the preview as the remaining path shrinks. Current obstacles always win.
   let weight=clamp((len-.08)/.42,0,1);
   let limit=safe.t+Math.min(0,future.t-safe.t)*weight*weight*(3-2*weight);
   safe=safeCamera(a,a.map((v,i)=>v+(goal[i]-v)*limit));
  }
 }
 let blend=1-Math.exp(-dt*4.5);
 // Follow the avatar continuously at any separation, with a hard obstacle limit.
 if(!followPose)followPose=safe.p.slice();
 else{
  let candidate=followPose.map((v,i)=>v+(safe.p[i]-v)*blend);
  followPose=safeCamera(a,candidate).p;
 }
 let p=followPose,sep=Math.hypot(...sub(p,a)),look=[a[0]+Math.sin(camera.yaw+scan)*3.2,a[1]+.03+camera.pitch*3.2,a[2]+Math.cos(camera.yaw+scan)*3.2];
 renderEye={x:p[0],y:p[1],z:p[2],yaw:Math.atan2(look[0]-p[0],look[2]-p[2]),pitch:Math.atan2(look[1]-p[1],Math.hypot(look[0]-p[0],look[2]-p[2]))};
 avatarShown=tourAvatarVisible(sep);return renderEye;
}
function calcRenderEye(dt=.035,immediate=false){
 if(tour)return tourRenderEye(dt);
 let a=[camera.x,camera.y-.03,camera.z],f=[Math.sin(camera.yaw),0,Math.cos(camera.yaw)],right=[-Math.cos(camera.yaw),0,Math.sin(camera.yaw)];
 if(viewMode==='eye'){avatarShown=false;renderEye={...camera};followPose=null;return renderEye;}
 // Choose a clear trailing position. Compress near walls/door jambs; never draw through them.
 let dist=viewMode==='wide'?Math.min(3.7,followDistance+.85):followDistance,side=viewMode==='wide'?.10:.46;
 let elev=clamp(.55+camera.pitch*.55,.11,.85),targetY=camera.y-.15+camera.pitch*2.8;
 let variants=[side,-side,0].map(s=>safeCamera(a,[a[0]-f[0]*dist+right[0]*s,a[1]+elev,a[2]-f[2]*dist+right[2]*s]));
 let best=variants[0];for(let v of variants.slice(1))if(v.distance>best.distance+.35)best=v;
 // In an especially tight landing, preserve the original eye-level view instead of clipping.
 if(best.distance<.70){avatarShown=false;renderEye={...camera};followPose=null;return renderEye;}
 if(!followPose||immediate||Math.hypot(...sub(followPose,best.p))>3.8)followPose=best.p.slice();
 else{
  let blend=1-Math.exp(-dt*10),candidate=followPose.map((v,i)=>v+(best.p[i]-v)*blend);
  followPose=safeCamera(a,candidate).p;
 }
 let sep=Math.hypot(...sub(followPose,a));
 if(sep<.65){avatarShown=false;renderEye={...camera};return renderEye;}
 let p=followPose,goal=[a[0]+f[0]*2.10,targetY,a[2]+f[2]*2.10],dx=goal[0]-p[0],dy=goal[1]-p[1],dz=goal[2]-p[2];
 renderEye={x:p[0],y:p[1],z:p[2],yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
 avatarShown=showAvatar(sep);return renderEye;
}
function avatarMotion(dt){
 let p=[camera.x,camera.y,camera.z];if(!prevPlayer){prevPlayer=p;avatarFacing=camera.yaw;return;}
 let dx=p[0]-prevPlayer[0],dz=p[2]-prevPlayer[2],m=Math.hypot(dx,dz);
 let v=m>.001&&m<.35?Math.min(1,m/(Math.max(.001,dt)*1.25)):0;
 walkAmount+=(v-walkAmount)*Math.min(1,dt*13);
 if(v>.04){walkPhase+=m*9.4;let target=Math.atan2(dx,dz);avatarFacing+=angleDiff(target,avatarFacing)*Math.min(1,dt*10);}
 else avatarFacing+=angleDiff(camera.yaw,avatarFacing)*Math.min(1,dt*5);
 prevPlayer=p;if(walkAmount>.01)dirty=true;
}
// Smooth ellipsoids and tapered limb meshes; lightweight neutral adult, 1.73m tall, not a person likeness.
const actorBuffer={buffer:gl.createBuffer(),count:0};
function drawAvatar(){
 if(!avatarShown)return;
 let out=[],yaw=avatarFacing??camera.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw),foot=camera.y-1.64;
 const tr=p=>[camera.x+p[0]*cs+p[2]*sn,foot+p[1],camera.z-p[0]*sn+p[2]*cs],rot=n=>[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs];
 const shirt=[.39,.47,.45],shirtDark=[.32,.40,.38],jean=[.24,.29,.34],skin=[.77,.61,.48],hair=[.17,.135,.105],shoe=[.22,.21,.19];
 // Fixed light is sampled at the moving person once, avoiding rebaking individual vertices.
 let ill=lighting([camera.x,foot+1.05,camera.z],[0,1,0],{level:floor});
 function emit(p,n,c,mat=0){out.push(...tr(p),...rot(n),...c,mat,.93,ill[0],ill[1]);}
 function ell(center,rad,c,mat=0,U=12,T=8){
  function p(u,v){let a=u/U*Math.PI*2,b=v/T*Math.PI,xx=Math.cos(a)*Math.sin(b),yy=Math.cos(b),zz=Math.sin(a)*Math.sin(b);return [[center[0]+rad[0]*xx,center[1]+rad[1]*yy,center[2]+rad[2]*zz],unit([xx/rad[0],yy/rad[1],zz/rad[2]])]}
  for(let v=0;v<T;v++)for(let u=0;u<U;u++)for(let j of [[u,v],[u+1,v],[u+1,v+1],[u,v],[u+1,v+1],[u,v+1]]){let a=p(...j);emit(...a,c,mat)}
 }
 function tube(A,B,r1,r2,c,mat=0,N=10){
  let axis=unit(sub(B,A)),u=unit(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[0,0,1])),v=cross(axis,u);
  function p(end,i){let a=2*Math.PI*i/N,n=u.map((x,k)=>x*Math.cos(a)+v[k]*Math.sin(a)),r=end?r2:r1,C=end?B:A;return [C.map((x,k)=>x+n[k]*r),n]}
  for(let i=0;i<N;i++)for(let q of [[0,i],[0,i+1],[1,i+1],[0,i],[1,i+1],[1,i]])emit(...p(...q),c,mat);
 }
 let s=Math.sin(walkPhase)*walkAmount,n=Math.cos(walkPhase)*walkAmount,bob=Math.abs(n)*.018;
 ell([0,1.10+bob,0],[.205,.278,.135],shirt,3);
 ell([0,1.30+bob,.007],[.213,.15,.126],shirt,3);
 ell([0,.88+bob,0],[.175,.10,.117],jean,3);
 tube([0,1.39+bob,0],[0,1.51+bob,0],.062,.060,skin);
 ell([0,1.59+bob,.018],[.103,.139,.105],skin,0,16,10);
 ell([0,1.644+bob,-.021],[.108,.105,.104],hair,0,16,8);
 ell([0,1.60+bob,-.075],[.094,.084,.048],hair);
 for(let k of [-1,1]){ell([k*.101,1.59+bob,.012],[.019,.035,.025],skin);let step=k*s,ank=[k*.092,.105+Math.max(0,-step)*.075,step*.26],knee=[k*.092,.44+Math.max(0,-step)*.035,step*.12],hip=[k*.092,.88+bob,0];tube(hip,knee,.086,.064,jean,3);ell(knee,[.064,.067,.067],jean,3);tube(knee,ank,.063,.042,jean,3);ell([ank[0],ank[1]-.049,ank[2]+.052],[.062,.055,.124],shoe,0);ell([ank[0],ank[1]-.085,ank[2]+.055],[.064,.025,.124],[.58,.56,.51]);let shoulder=[k*.206,1.29+bob,0],elbow=[k*.244,1.055+bob,-step*.10],wrist=[k*.248,.85+bob,-step*.21+.025];tube(shoulder,elbow,.066,.052,shirtDark,3);ell(shoulder,[.069,.074,.069],shirt,3);tube(elbow,wrist,.048,.033,skin);ell(wrist,[.04,.074,.036],skin);}
 gl.bindBuffer(gl.ARRAY_BUFFER,actorBuffer.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);actorBuffer.count=out.length/13;drawMesh(actorBuffer);
}

