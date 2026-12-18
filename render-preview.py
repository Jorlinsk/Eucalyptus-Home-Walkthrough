# Optional Linux/Mesa preview helper, requires NumPy, Pillow, EGL and GLESv2.
# Renders the packed opaque mesh with the real shader and shadow map, same eye FOV.
# Glass, avatar and UI deliberately omitted; not a browser/phone performance test.
# Usage: python render-preview.py [index.html] [output-prefix] [portrait]
import ctypes as c, os, re, pathlib, sys
portrait = len(sys.argv)>3 and sys.argv[3]=='portrait'
os.environ['EGL_PLATFORM']='surfaceless'
os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
egl=c.CDLL('libEGL.so.1'); gl=c.CDLL('libGLESv2.so.2')
P=c.c_void_p; I=c.c_int; U=c.c_uint; S=c.c_char_p
def fn(lib,n,r,*a):
    f=getattr(lib,n);f.restype=r;f.argtypes=a;return f
display=fn(egl,'eglGetDisplay',P,P)(None)
assert display
assert fn(egl,'eglInitialize',U,P,c.POINTER(I),c.POINTER(I))(display,None,None)
assert fn(egl,'eglBindAPI',U,U)(0x30A0)
attrib=(I*13)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3038)
config=P(); num=I()
assert fn(egl,'eglChooseConfig',U,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I))(display,attrib,c.byref(config),1,c.byref(num)) and num.value
ctx=fn(egl,'eglCreateContext',P,P,P,P,c.POINTER(I))(display,config,None,(I*3)(0x3098,2,0x3038))
surf=fn(egl,'eglCreatePbufferSurface',P,P,P,c.POINTER(I))(display,config,(I*5)(0x3057,1000,0x3056,800,0x3038))
assert ctx and surf
assert fn(egl,'eglMakeCurrent',U,P,P,P,P)(display,surf,surf,ctx)
def compile_shader(kind,source):
    sh=fn(gl,'glCreateShader',U,U)(kind)
    src=S(source.encode()); fn(gl,'glShaderSource',None,U,I,c.POINTER(S),c.POINTER(I))(sh,1,c.byref(src),None)
    fn(gl,'glCompileShader',None,U)(sh)
    ok=I(); fn(gl,'glGetShaderiv',None,U,U,c.POINTER(I))(sh,0x8B81,c.byref(ok))
    log=c.create_string_buffer(8192); fn(gl,'glGetShaderInfoLog',None,U,I,c.POINTER(I),P)(sh,len(log),None,log)
    assert ok.value,log.value.decode()
    return sh
def program(vertex,fragment,label):
    vs=compile_shader(0x8B31,vertex); fs=compile_shader(0x8B30,fragment)
    p=fn(gl,'glCreateProgram',U)()
    for s in [vs,fs]:fn(gl,'glAttachShader',None,U,U)(p,s)
    fn(gl,'glLinkProgram',None,U)(p)
    ok=I();fn(gl,'glGetProgramiv',None,U,U,c.POINTER(I))(p,0x8B82,c.byref(ok))
    log=c.create_string_buffer(8192);fn(gl,'glGetProgramInfoLog',None,U,I,c.POINTER(I),P)(p,len(log),None,log)
    assert ok.value,log.value.decode()
    print(label,'compiled and linked'); return p
import numpy as np, gzip, base64, math, sys
from PIL import Image
def G(name,r,*args):return fn(gl,'gl'+name,r,*args)
F=c.c_float; B=c.c_ubyte
def use(p):G('UseProgram',None,U)(p)
def uni(p,name):return G('GetUniformLocation',I,U,S)(p,name.encode())
def uf(p,n,v):G('Uniform1f',None,I,F)(uni(p,n),v)
def ui(p,n,v):G('Uniform1i',None,I,I)(uni(p,n),v)
def u3(p,n,v):G('Uniform3f',None,I,F,F,F)(uni(p,n),*v)
def u4(p,n,v):G('Uniform4f',None,I,F,F,F,F)(uni(p,n),*v)
def mat(p,n,v):
    a=np.ascontiguousarray(v.T,dtype=np.float32)
    G('UniformMatrix4fv',None,I,I,B,P)(uni(p,n),1,0,a.ctypes.data)
def gen(name):
    v=U();G('Gen'+name,None,I,c.POINTER(U))(1,c.byref(v));return v.value
def bind(target,id):G('BindBuffer',None,U,U)(target,id)
def data(target,a):
    G('BufferData',None,U,c.c_ssize_t,P,U)(target,a.nbytes,a.ctypes.data,0x88E4)
def unit(v):return v/np.linalg.norm(v)
def look(eye,forward,shadow=False):
    f=unit(forward);s=unit(np.cross(f,[0,1,0]));u=np.cross(s,f)
    return np.array([np.r_[s,-s@eye],np.r_[u,-u@eye],np.r_[-f,f@eye],[0,0,0,1]])
def projection(fov,aspect):
    f=1/math.tan(fov/2);n=.035;r=100;q=1/(n-r)
    return np.array([[f/aspect,0,0,0],[0,f,0,0],[0,0,(r+n)*q,2*r*n*q],[0,0,-1,0]])
def tex(unit_,fmt,w,h,dt,fil):
    v=gen('Textures');G('ActiveTexture',None,U)(0x84C0+unit_);G('BindTexture',None,U,U)(0x0DE1,v)
    G('TexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,fmt,w,h,0,fmt,0x1401,dt.ctypes.data if dt is not None else None)
    for a,b in [(0x2801,fil),(0x2800,fil),(0x2802,0x812F),(0x2803,0x812F)]:G('TexParameteri',None,U,U,I)(0x0DE1,a,b)
    return v
def clear(col):
    G('ClearColor',None,F,F,F,F)(*col);G('Clear',None,U)(0x4100)
def viewport(w,h):G('Viewport',None,I,I,I,I)(0,0,w,h)
page=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').read_text()
prefix=sys.argv[2] if len(sys.argv)>2 else 'render'
vs=re.search(r'const vs=`(.*?)`;',page,re.S)[1];fs=re.search(r'const fs=`(.*?)`;',page,re.S)[1]
blobs=re.findall(r"atob\('([A-Za-z0-9+/=]+)'\)",page)
raw=gzip.decompress(base64.b64decode(blobs[0]));n=int.from_bytes(raw[:4],'little')
vertices=np.frombuffer(raw,dtype='<f4',offset=4,count=n*13).reshape(13,n).T.copy()
idx=np.frombuffer(raw,dtype='<u4',offset=4+n*52)
atlas=np.frombuffer(base64.b64decode(blobs[1]),dtype=np.uint8)
vb=gen('Buffers');ib=gen('Buffers');bind(0x8892,vb);data(0x8892,vertices);bind(0x8893,ib);data(0x8893,idx)
G('Enable',None,U)(0x0B71);G('DepthFunc',None,U)(0x0203)
def draw(p,attributes):
    bind(0x8892,vb);bind(0x8893,ib)
    active=[]
    for name,size,off in attributes:
        a=G('GetAttribLocation',I,U,S)(p,name.encode())
        if a<0:continue
        G('EnableVertexAttribArray',None,U)(a);G('VertexAttribPointer',None,U,I,U,B,I,P)(a,size,0x1406,0,52,off*4);active.append(a)
    G('DrawElements',None,U,I,U,P)(4,len(idx),0x1405,None)
    for a in active:G('DisableVertexAttribArray',None,U)(a)
attributes=[('aPos',3,0),('aNorm',3,3),('aCol',3,6),('aMat',1,9),('aAO',1,10),('aLight',2,11)]
tex(0,0x1909,512,256,atlas,0x2601)
shadow_size=1024 if portrait else 2048
shadow=tex(1,0x1908,shadow_size,shadow_size,None,0x2600)
fb=gen('Framebuffers');depth=gen('Renderbuffers')
G('BindFramebuffer',None,U,U)(0x8D40,fb);G('FramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,shadow,0)
G('BindRenderbuffer',None,U,U)(0x8D41,depth);G('RenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,shadow_size,shadow_size);G('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,depth)
assert G('CheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
vsS=re.search(r"const vsS='(.*?)';",page)[1];fsS=re.search(r"const fsS='(.*?)';",page)[1].replace('\\n','\n')
sp=program(vsS,fsS,'Shadow')
sun=unit(np.array([.28,.63,.74]));center=np.array([3.3,2.25,6.1]);eye=center+sun*22
ortho=np.diag([1/12,1/12,-2/47,1.]);ortho[2,3]=-49/47
shadowmat=ortho@look(eye,center-eye)
use(sp);viewport(shadow_size,shadow_size);clear([1,1,1,1]);mat(sp,'uLightVP',shadowmat);draw(sp,attributes[:1]);assert G('GetError',U)()==0
G('BindFramebuffer',None,U,U)(0x8D40,0)
p=program(vs,fs,'Main');use(p);ui(p,'uMaterialTex',0);ui(p,'uShadowMap',1);mat(p,'uLightVP',shadowmat);u3(p,'uSunDir',sun);uf(p,'uShadowTexel',1/shadow_size);uf(p,'uHasShadow',1);u4(p,'uPerson',[0,0,0,0]);uf(p,'uGlass',0)
for name,x,y,z,yaw,pitch in [('kitchen',3.08,1.64,3.65,math.pi+.12,-.10),('dining',3.75,1.64,5.4,-.17,-.10),('library',3.8,1.64,7.55,-math.pi/2+.45,-.18),('nook',6.4,1.64,.99,math.pi,-.10)]:
    for evening in [0,1]:
        w,h=(390,740) if portrait else (1000,680);viewport(w,h);clear([.23,.31,.42,1] if evening else [.80,.86,.89,1]);f=np.array([math.sin(yaw)*math.cos(pitch),math.sin(pitch),math.cos(yaw)*math.cos(pitch)]);eye=np.array([x,y,z]);mat(p,'uVP',projection(min(1.50,1.18/(w/h)) if portrait else 1.10,w/h)@look(eye,f));u3(p,'uEye',eye);uf(p,'uEvening',evening);draw(p,attributes)
        im=np.empty((h,w,4),dtype=np.uint8);G('ReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,im.ctypes.data)
        assert G('GetError',U)()==0
        Image.fromarray(im[::-1,:,:3]).save(f'{prefix}-{name}-{evening}.jpg',quality=94)
print('Rendered 8 fixed-pose opaque scene previews (glass omitted)')
