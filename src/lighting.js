// Static sunlight shadow map, packed in RGBA8 so it works in WebGL 1 without a depth-texture extension.
let shadowReady=false,shadowMatrix=null,shadowTexture=null,shadowSize=innerWidth<780?1024:2048;
const sunDir=unit([.28,.63,.74]);
function lookMatrix(eye,center){
 let f=unit(sub(center,eye)),s=unit(cross(f,[0,1,0])),u=cross(s,f);
 return new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1]);
}
function initHighFidelity(){
 // A local raw luminance material atlas (Rodas sample and saved kitchen reference), no network assets.
 const bytes=Uint8Array.from(atob('%%atlas.b64%%'),c=>c.charCodeAt(0));
 let tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,512,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.uniform1i(loc.uMaterialTex,0);
 const vsS='attribute vec3 aPos;uniform mat4 uLightVP;void main(){gl_Position=uLightVP*vec4(aPos,1.);}';
 const fsS='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvoid main(){float d=gl_FragCoord.z;vec3 p=fract(d*vec3(1.,255.,65025.));p-=p.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(p,1.);}';
 // Shader compile failure must not prevent the underlying model from opening.
 function compile(kind,src){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}return s;}
 let v=compile(gl.VERTEX_SHADER,vsS),f=compile(gl.FRAGMENT_SHADER,fsS);
 if(!v||!f)return;
 let sp=gl.createProgram();gl.attachShader(sp,v);gl.attachShader(sp,f);gl.linkProgram(sp);if(!gl.getProgramParameter(sp,gl.LINK_STATUS))return;
 let c=[3.3,2.25,6.1],eye=c.map((x,k)=>x+sunDir[k]*22),ortho=new Float32Array([1/12,0,0,0,0,1/12,0,0,0,0,-2/47,0,0,0,-49/47,1]);shadowMatrix=mult(ortho,lookMatrix(eye,c));
 let fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();shadowTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shadowSize,shadowSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTexture,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,shadowSize,shadowSize);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){
  gl.useProgram(sp);gl.viewport(0,0,shadowSize,shadowSize);gl.clearColor(1,1,1,1);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(gl.getUniformLocation(sp,'uLightVP'),false,shadowMatrix);
  for(let a of ['aPos','aNorm','aCol','aMat','aAO','aLight'])if(loc[a]>=0)gl.disableVertexAttribArray(loc[a]);let a=gl.getAttribLocation(sp,'aPos');gl.bindBuffer(gl.ARRAY_BUFFER,solids.buffer);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,52,0);drawTriangles(solids);gl.disableVertexAttribArray(a);shadowReady=gl.getError()===gl.NO_ERROR;
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.useProgram(program);gl.uniform1i(loc.uShadowMap,1);gl.uniformMatrix4fv(loc.uLightVP,false,shadowMatrix);gl.uniform3fv(loc.uSunDir,sunDir);gl.uniform1f(loc.uShadowTexel,1/shadowSize);gl.uniform1f(loc.uHasShadow,shadowReady?1:0);gl.activeTexture(gl.TEXTURE0);
}

