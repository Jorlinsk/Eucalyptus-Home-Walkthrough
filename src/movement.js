function notify(msg,hold=2.8){$('status').textContent=msg;$('status').classList.add('visible');statusTimer=performance.now()+hold*1000;}
function refreshControls(){document.querySelectorAll('#floors button').forEach((b,i)=>{b.classList.toggle('active',i===floor);b.setAttribute('aria-current',i===floor?'page':'false')});$('downFloor').disabled=floor===0||!!walking;$('upFloor').disabled=floor===3||!!walking;$('stopWalk').hidden=!walking;$('stopWalk').textContent=walking?.stair?'Exit stairs':'Stop walk';$('levelLabel').textContent=MODEL.levels[floor].name+' · preliminary';}
function setFloor(i,reset=true){if(i<0||i>3)return;walking=null;floor=i;keys.clear();const r=MODEL.levels[i].rooms[0],p=nav.nearest(i,r.x,r.z)||[r.x,r.z];if(reset){camera.x=p[0];camera.z=p[1];camera.y=MODEL.levels[i].elevation+nav.eye(i,...p);camera.yaw=r.yaw;camera.pitch=-.03}resetFollow();populateRooms();refreshControls();updateRoom(true);drawMap();dirty=true}
function populateRooms(){let sel=$('roomSelect');sel.replaceChildren();let p=new Option('Walk to room…','');sel.append(p);for(let [j,r] of MODEL.levels[floor].rooms.entries())sel.append(new Option(r.name,String(j)));}
function currentRoom(){let a=MODEL.levels[floor].rooms;let best=a[0],d=1e9;for(let r of a){let x=Math.hypot(camera.x-r.x,camera.z-r.z);if(x<d){d=x;best=r}}return best;}
function updateRoom(force=false){const r=currentRoom();if(walking?.label&&walking?.stair){$('roomLabel').textContent=walking.label;$('roomDetail').textContent='Guided stair traversal · tread geometry and headroom provisional.';return}if(force||r.name!==lastRoom){lastRoom=r.name;$('roomLabel').textContent=r.name;$('roomDetail').textContent=r.detail||'';}}
function mapCanvas(){return $('map').getContext('2d')}
function drawMap(){if(!mapOpen)return;const ctx=mapCanvas(),cv=$('map'),l=MODEL.levels[floor];let X0=Math.min(...l.areas.map(a=>a.x))-.30,X1=Math.max(...l.areas.map(a=>a.x+a.w))+.3,Z0=Math.min(...l.areas.map(a=>a.z))-.30,Z1=Math.max(...l.areas.map(a=>a.z+a.d))+.30,k=Math.min((cv.width-32)/(X1-X0),(cv.height-32)/(Z1-Z0)),ox=cv.width/2-(X0+X1)/2*k,oz=cv.height/2-(Z0+Z1)/2*k;let X=x=>ox+x*k,Z=z=>oz+z*k;mapTransform={k,ox,oz};ctx.clearRect(0,0,cv.width,cv.height);ctx.fillStyle='#1c231e';ctx.fillRect(0,0,cv.width,cv.height);
 for(let a of l.areas){ctx.fillStyle=a.material==='terrace'?'#665e4b':a.name.includes('proposed')||a.name.includes('Proposed')?'#8c8f72':'#aaa18d';ctx.fillRect(X(a.x),Z(a.z),a.w*k,a.d*k);ctx.strokeStyle='#262a2570';ctx.strokeRect(X(a.x),Z(a.z),a.w*k,a.d*k)}
 for(let o of MODEL.objects.filter(o=>o.level===floor&&(o.role==='wall'||o.role==='furniture'||o.role==='stair')&&o.y<l.elevation+1.6&&o.y+o.h>l.elevation+.1)){ctx.fillStyle=o.role==='wall'?'#32382e':o.role==='stair'?'#d2c9b5':'#766a55';ctx.fillRect(X(o.x),Z(o.z),Math.max(1,o.w*k),Math.max(1,o.d*k))}
 for(let o of MODEL.extraColliders.filter(o=>o.level===floor)){ctx.fillStyle='#88775e';ctx.fillRect(X(o.x),Z(o.z),o.w*k,o.d*k)}
 ctx.font='600 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';for(let r of l.rooms){let label=({'Dining & library':'Dining','Living room':'Living','Children’s landing':'Landing','Under-stair storage':'Storage','Second WC / laundry':'WC / laundry','Parking / basement entry':'Parking','Terrace-side closet':'Closet','Master bedroom':'Master','Master bathroom':'Bath','Mamad (unchanged)':'Mamad','Guest bedroom':'Guest','Guest bathroom':'Guest bath','Bedroom 5 bathroom':'Bed 5 bath','Service / storage':'Service','Children’s balcony':'Balcony','Attic terrace':'Terrace'}[r.name]||r.name).replace(' (unchanged)','').replace(' / laundry','');if(label.length>17)label=label.replace('Terrace-side ','').replace('Children’s ','').replace('Basement ','');ctx.strokeStyle='#20241e';ctx.lineWidth=4;ctx.strokeText(label,X(r.x),Z(r.z));ctx.fillStyle='#f8f3e9';ctx.fillText(label,X(r.x),Z(r.z))}
 if(walking?.points){ctx.beginPath();ctx.moveTo(X(camera.x),Z(camera.z));for(let p of walking.points.slice(walking.index))ctx.lineTo(X(p[0]),Z(p[2]));ctx.strokeStyle='#e2b66c';ctx.lineWidth=3;ctx.stroke()}
 let x=X(camera.x),z=Z(camera.z);ctx.beginPath();ctx.arc(x,z,7,0,Math.PI*2);ctx.fillStyle='#ebc37f';ctx.fill();ctx.strokeStyle='#342b1e';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+Math.sin(camera.yaw)*16,z+Math.cos(camera.yaw)*16);ctx.lineWidth=4;ctx.strokeStyle='#fbd992';ctx.stroke();}
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function stop(reason='Walk stopped'){if(walking?.stair&&walking.index>=walking.stairStart){let newFloor=Math.abs(camera.y-1.64-MODEL.levels[floor].elevation)<=Math.abs(camera.y-1.64-MODEL.levels[walking.to].elevation)?floor:walking.to;setFloor(newFloor);notify('Returned to '+MODEL.levels[newFloor].name+' after stopping on stairs');return;}walking=null;refreshControls();notify(reason);dirty=true;updateRoom(true)}
// Round a path corner only when every sample and segment remains navigable.
function roundTourRoute(i,route){
 if(route.length<3)return route;
 let result=[route[0]];
 for(let k=1;k<route.length-1;k++){
  let a=route[k-1],b=route[k],c=route[k+1],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
  if(ab<.1||bc<.1){result.push(b);continue;}
  let cut=Math.min(.38,ab*.3,bc*.3),u=b.map((v,j)=>v+(a[j]-v)*cut/ab),v=b.map((x,j)=>x+(c[j]-x)*cut/bc);
  let curve=Array.from({length:7},(_,j)=>{let t=j/6;return b.map((x,n)=>(1-t)**2*u[n]+2*t*(1-t)*x+t*t*v[n]);});
  if(curve.every((p,j)=>nav.line(i,j?curve[j-1]:result[result.length-1],p))&&nav.line(i,curve[curve.length-1],c))result.push(...curve);
  else result.push(b);
 }
 result.push(route[route.length-1]);
 return result;
}
function tourLookAhead(w,distance){
 let from=[camera.x,camera.y,camera.z];
 for(let k=w.index;k<w.points.length;k++){
  let p=w.points[k],len=Math.hypot(...sub(p,from));
  if(len>distance&&len>.00001)return from.map((v,j)=>v+(p[j]-v)*distance/len);
  distance-=len;from=p;
 }
 return from;
}
function walkTo(x,z,label,yaw){let route=nav.route(floor,[camera.x,camera.z],[x,z]);if(!route){notify('No clear walking route from here. Use Reset or choose another room.');return false}if(tour)route=roundTourRoute(floor,route);let lvl=MODEL.levels[floor];walking={points:route.map(p=>[p[0],lvl.elevation+nav.eye(floor,...p),p[1]]),index:1,label,finalYaw:yaw,to:floor,stair:false};keys.clear();refreshControls();notify('Walking to '+label,4);dirty=true;return true}
function stairs(dir){if(walking)return;let s=MODEL.stairs.find(x=>dir===1?x.from===floor:x.to===floor);if(!s)return;let points=dir===1?s.points:s.points.slice().reverse(),first=points[0];let route=nav.route(floor,[camera.x,camera.z],[first[0],first[2]]);if(!route){notify('Can’t reach stairs from here. Reset to the current floor’s entry.');return}let start=MODEL.levels[floor];let p=route.map(q=>[q[0],start.elevation+nav.eye(floor,...q),q[1]]);let stairs3=points.slice(1).map(q=>[q[0],q[1]+1.64,q[2]]);walking={points:p.concat(stairs3),index:1,stair:true,stairStart:p.length,to:floor+dir,label:dir===1?'Walking upstairs':'Walking downstairs',dir,finalYaw:dir===1?-Math.PI/2: -Math.PI/2};keys.clear();refreshControls();notify(walking.label,6);dirty=true;}
function animateWalk(dt){if(!walking)return;let w=walking;
 if(tour&&w.index<w.points.length){animateTourWalk(w,dt);return;}
 if(w.index>=w.points.length){
  if(!w.settling)w.settling=performance.now();
  let blend=1-Math.exp(-dt*2.6),turn=Number.isFinite(w.finalYaw)?angleDiff(w.finalYaw,camera.yaw):0;
  if(Number.isFinite(w.finalYaw))camera.yaw+=tour?clamp(turn*blend,-dt*1.1,dt*1.1):turn*Math.min(1,dt*2.6);
  camera.pitch+=(-.075-camera.pitch)*Math.min(1,dt*1.8);dirty=true;
  if(performance.now()-w.settling<850||Math.abs(turn)>.018)return;
  floor=w.to;walking=null;populateRooms();refreshControls();updateRoom(true);
  if(tour){tour.arrivedAt=w.stair?0:performance.now();tour.next=performance.now()+(w.stair?1800:7000);}
  notify(w.stair?MODEL.levels[floor].name:'Arrived: '+w.label);dirty=true;return
 }
 let p=w.points[w.index],dx=p[0]-camera.x,dy=p[1]-camera.y,dz=p[2]-camera.z,dist=Math.hypot(dx,dy,dz),spd=w.stair&&w.index>=w.stairStart?1.2:1.48;
 if(w.index===w.points.length-1)spd*=.72;
 let d=dt*spd;if(dist<=d+.012){camera.x=p[0];camera.y=p[1];camera.z=p[2];w.index++;}else{camera.x+=dx/dist*d;camera.y+=dy/dist*d;camera.z+=dz/dist*d;}
 if(Math.hypot(dx,dz)>.02){let yaw=Math.atan2(dx,dz);camera.yaw+=angleDiff(yaw,camera.yaw)*Math.min(1,dt*4.0);camera.pitch+=(-.035-camera.pitch)*Math.min(1,dt*1.8)}dirty=true;
}
function animateTourWalk(w,dt){
 // Slow near the end of the route, around tight turns, and on stairs.
 let from=[camera.x,camera.y,camera.z],remaining=0,turnDistance=Infinity,lastDir=null,dist=0;
 for(let k=w.index;k<w.points.length;k++){
  let p=w.points[k],delta=sub(p,from),len=Math.hypot(...delta);
  if(len>.015){
   let yaw=Math.atan2(delta[0],delta[2]);
   if(lastDir!==null&&Math.abs(angleDiff(yaw,lastDir))>.46){turnDistance=dist;break;}
   lastDir=yaw;dist+=len;
  }
  from=p;
 }
 from=[camera.x,camera.y,camera.z];
 for(let p of w.points.slice(w.index)){remaining+=Math.hypot(...sub(p,from));from=p;}
 let aim=tourLookAhead(w,.48),dx=aim[0]-camera.x,dz=aim[2]-camera.z;
 let turn=Math.hypot(dx,dz)>.025?angleDiff(Math.atan2(dx,dz),camera.yaw):0;
 let stair=w.stair&&w.index>=w.stairStart;
 let target=Math.min(stair?.62:.95,.22+remaining*1.0,.35+turnDistance*.85);
 target*=1-.68*Math.min(1,Math.abs(turn)/1.25);
 w.speed=(w.speed||0)+clamp(target-(w.speed||0),-dt*1.65,dt*.85);
 let budget=w.speed*dt;
 while(w.index<w.points.length){
  let p=w.points[w.index],d=sub(p,[camera.x,camera.y,camera.z]),len=Math.hypot(...d);
  if(len<=budget+.00001){camera.x=p[0];camera.y=p[1];camera.z=p[2];budget=Math.max(0,budget-len);w.index++;continue;}
  if(budget>0){camera.x+=d[0]/len*budget;camera.y+=d[1]/len*budget;camera.z+=d[2]/len*budget;}
  break;
 }
 camera.yaw+=clamp(turn*(1-Math.exp(-dt*3.4)),-dt*1.18,dt*1.18);
 camera.pitch+=((stair?-.09:-.045)-camera.pitch)*(1-Math.exp(-dt*2));dirty=true;
}
function freeWalk(dt){if(!keys.size||walking)return;let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),r=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(!f&&!r)return;let d=Math.hypot(f,r)||1;let dx=(f*Math.sin(camera.yaw)-r*Math.cos(camera.yaw))/d*dt*1.7,dz=(f*Math.cos(camera.yaw)+r*Math.sin(camera.yaw))/d*dt*1.7;let x=camera.x,z=camera.z;if(nav.valid(floor,x+dx,z+dz)){camera.x+=dx;camera.z+=dz}else{if(nav.valid(floor,x+dx,z))camera.x+=dx;if(nav.valid(floor,camera.x,z+dz))camera.z+=dz}let ey=MODEL.levels[floor].elevation+nav.eye(floor,camera.x,camera.z);camera.y+=(ey-camera.y)*Math.min(dt*8,1);dirty=true;}
function tick(now){let dt=Math.min(.055,(now-last)/1000);last=now;animateWalk(dt);freeWalk(dt);avatarMotion(dt);tickTour(now);if((dirty&&now-lastDraw>=(innerWidth<780?30:15))||now-lastDraw>1000){render(Math.min(.08,Math.max(.001,(now-lastDraw)/1000)));lastDraw=now;}if(now-lastMap>100&&(walking||keys.size||drag||now-lastMap>1200)){drawMap();updateRoom();lastMap=now}if(statusTimer&&now>statusTimer){$('status').classList.remove('visible');statusTimer=0}requestAnimationFrame(tick)}
