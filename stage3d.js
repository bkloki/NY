/* The miniature theatre: a physically lit three.js stage.
   Drawings from the page's SVG kit are cut out as solid wood, carved in relief and gilded;
   curtains, candles, water, stone, brass and the red shoe are modelled directly. */
window.makeStage3D=(host,K)=>{
const T=THREE,{C,INK,P,O,E,B,G,N,rnd,star}=K,still=K.still;
const V3=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const phone=Math.min(innerWidth,innerHeight)<500;
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
if(!R.capabilities.isWebGL2)throw Error('WebGL 2 needed');
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.NoToneMapping;
R.domElement.id='gl';R.domElement.setAttribute('aria-hidden','true');host.prepend(R.domElement);
const maxAniso=Math.min(8,R.capabilities.getMaxAnisotropy());
const S=new T.Scene();S.background=new T.Color(0x050304);
const gpu=(()=>{try{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch(e){return''}})();
// 2 = full lens effects, 1 = lighter, 0 = drawn straight to the screen; the show steps down by itself if frames run long
let tier=/swiftshader|llvmpipe|basic render|software/i.test(gpu)?0:/nvidia|geforce|rtx|radeon rx|radeon pro|apple m\d/i.test(gpu)&&!phone?2:1,budget=[.6e6,1.15e6,1.9e6][tier];
const CY=4.35,FOV=26,HALF=5.1,D=HALF/Math.tan(FOV*Math.PI/360);
const cam=new T.PerspectiveCamera(FOV,1,.5,80);

/* ---------- procedural surfaces ---------- */
const hash=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const noise=(x,y,px,py,s)=>{const xi=Math.floor(x),yi=Math.floor(y),f=x-xi,g=y-yi,u=f*f*(3-2*f),v=g*g*(3-2*g),w=(a,b)=>hash(((xi+a)%px+px)%px,((yi+b)%py+py)%py,s);return(w(0,0)*(1-u)+w(1,0)*u)*(1-v)+(w(0,1)*(1-u)+w(1,1)*u)*v};
const field=(n,fx,fy,oct,seed)=>{const o=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=.5,v=0,p=fx,q=fy;for(let k=0;k<oct;k++){v+=a*noise(x/n*p,y/n*q,p,q,seed+k);a*=.5;p*=2;q*=2}o[y*n+x]=v/(1-.5**oct)}return o};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tex=(c,srgb,rep)=>{const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=maxAniso;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t};
const paint=(n,f)=>{const c=canvas(n,n),x=c.getContext('2d'),d=x.createImageData(n,n);for(let i=0;i<n*n;i++){const v=f(i%n,i/n|0,i);d.data[i*4]=v[0];d.data[i*4+1]=v[1];d.data[i*4+2]=v[2];d.data[i*4+3]=255}x.putImageData(d,0,0);return c};
const bumpOf=(n,h,k,wrap=true)=>paint(n,(x,y)=>{const a=(X,Y)=>h[((Y+n)%n)*n+(X+n)%n],dx=(a(x-1,y)-a(x+1,y))*k,dy=(a(x,y+1)-a(x,y-1))*k,l=1/Math.hypot(dx,dy,1);return[(dx*l*.5+.5)*255,(-dy*l*.5+.5)*255,(l*.5+.5)*255]});
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const SZ=256;
const surf=(h,col,k,rep,extra)=>new T.MeshStandardMaterial({map:tex(paint(SZ,col),1,rep),normalMap:tex(bumpOf(SZ,h,k),0,rep),envMapIntensity:.6,...extra});
const M={};
{const n=SZ,a=field(n,4,48,4,1),b=field(n,6,6,4,9),pl=x=>x*8/n|0,h=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const e=(x*8/n)%1,g=Math.min(e,1-e);h[y*n+x]=a[x*n+y]*.5+(g<.025?-1.2:0)}
 M.wood=surf(h,(x,y,i)=>{const g=a[x*n+y],t=hash(pl(x),3,5),v=clamp((g-.3)*1.7);let c=mix([38,18,9],[122,66,31],v*.8+t*.25);if(h[i]<-.4)c=[10,5,3];return c},2.2,[3,2],{roughness:.42});
 M.oak=surf(a,(x,y,i)=>mix([52,27,14],[134,80,42],clamp((a[i]-.3)*1.8)),2,[1,1],{roughness:.5});
 const f1=field(n,24,24,5,30),f2=field(n,3,3,5,31);
 M.snow=surf(f1,(x,y,i)=>mix([112,132,176],[214,220,232],clamp(f2[i]*.6+f1[i]*.7)),3.4,[7,3],{roughness:.75});
 M.gold=new T.MeshStandardMaterial({color:0xd9983a,metalness:1,roughness:.34,normalMap:tex(bumpOf(n,f1,1.4),0,[2,2]),normalScale:new T.Vector2(.5,.5),envMapIntensity:1.5});
 M.brass=new T.MeshStandardMaterial({color:0xd6a04a,metalness:1,roughness:.3,normalMap:tex(bumpOf(n,f1,.8),0,[1,1]),normalScale:new T.Vector2(1.3,1.3),envMapIntensity:1.6});
 M.steel=new T.MeshStandardMaterial({color:0x93a0b0,metalness:1,roughness:.3,envMapIntensity:1.6});
 const st=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=y*8/n|0,u=((x*4/n)+(r%2)*.5)%1,v=(y*8/n)%1;st[y*n+x]=f1[y*n+x]*.7+f2[y*n+x]*.5+(Math.min(u*2,(1-u)*2,v,1-v)<.05?-1:0)}
 M.stone=surf(st,(x,y,i)=>{const r=y*8/n|0,q=((x*4/n)+(r%2)*.5)|0;const t=hash(q%4,r,7);let c=mix([104,92,78],[184,166,138],clamp(f1[i]*.8+t*.45-.1));return st[i]<-.2?c.map(v=>v*.45):c},3,[2,2],{roughness:.85});
 const veins=field(n,5,5,5,60),v2=field(n,7,7,5,61);
 const marb=(base,vein)=>(x,y,i)=>mix(vein,base,clamp(Math.abs(veins[i]-.5)*14*(0.5+v2[i])));
 const flat=new Float32Array(n*n).fill(.5);
 M.marble=surf(flat,marb([190,178,158],[104,84,70]),0,[1,1],{roughness:.16,envMapIntensity:1});
 const td=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x*2/n)%1,v=(y*2/n)%1;td[y*n+x]=Math.min(u,1-u,v,1-v)<.012?0:.6}
 const mA=marb([196,182,158],[110,90,74]),mB=marb([24,46,104],[104,130,186]);
 M.tile=surf(td,(x,y,i)=>td[i]===0?[30,22,18]:((x*2/n|0)+(y*2/n|0))%2?mA(x,y,i):mB(x,y,i),2,[8,5],{roughness:.12,envMapIntensity:1.1});
 M.rock=surf(f2.map((v,i)=>v*3+f1[i]),(x,y,i)=>mix([30,22,42],[118,96,140],clamp(f2[i]*.9+f1[i]*.5-.25)),4,[3,2],{roughness:.9});
 M.velvetN=tex(bumpOf(n,field(n,110,110,2,80),1.2),0,[7,7]);
 M.cotton=new T.MeshStandardMaterial({color:0xb4bdd6,roughness:1,emissive:0x8fa4d8,emissiveIntensity:.16,normalMap:tex(bumpOf(n,field(n,20,20,5,90),1.6),0,[3,2]),envMapIntensity:.35});
 M.wax=new T.MeshStandardMaterial({color:0xf6e7c4,roughness:.45,emissive:0xff8a2a,emissiveIntensity:.13});
 M.waterN=tex(bumpOf(n,field(n,14,14,5,120),6),0,[7,4]);
}
const velvet=(c,sheen,o)=>new T.MeshStandardMaterial({color:c,roughness:.8,normalMap:M.velvetN,normalScale:new T.Vector2(.35,.35),side:T.DoubleSide,envMapIntensity:.25,...o});
M.red=velvet(0x7a060c,0x6e1408);M.blue=velvet(0x0b1f66,0x24408c);
M.lacquer=new T.MeshPhysicalMaterial({color:0x8a0205,roughness:.36,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.05});
M.lacquerIn=new T.MeshStandardMaterial({color:0xc99a68,roughness:.7,side:T.BackSide});
M.sole=new T.MeshStandardMaterial({color:0x1c0b08,roughness:.5,side:T.DoubleSide});
{const c=canvas(8,64),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,6,64);x.clearRect(6,0,2,58);const t=tex(c,0,[90,1]);M.fringe=new T.MeshStandardMaterial({color:0xd09a3c,metalness:.75,roughness:.45,alphaMap:null,map:t,alphaTest:.5,side:T.DoubleSide,envMapIntensity:1.2})}

/* room reflections: warm windows and a cool one, for metal, lacquer and marble */
{const e=new T.Scene();e.background=new T.Color(0x0b0607);const box=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);e.add(m)};
 box(0xffc07a,9,5,6,8,3,3,.2);box(0xffa050,6,-7,1,7,1.2,4,.2);box(0x6f9cff,4,-8,5,-2,.2,5,4);box(0xffd9a0,3.5,0,9,2,7,.2,2);box(0x7a2418,1.2,0,0,12,24,9,.2);box(0x3a1a10,1,0,-6,0,24,.2,24);
 for(let i=0;i<9;i++)box(0xffb060,14,-6+i*1.5,-2.4,7,.18,.5,.18);
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(e,.02).texture}

/* ---------- lights ---------- */
const key=new T.SpotLight(0xffdcae,2.3,60,.42,.7,0);key.position.set(6,13,17);key.target.position.set(0,3.4,-2);key.castShadow=true;key.shadow.mapSize.setScalar(1024);key.shadow.camera.near=8;key.shadow.camera.far=42;key.shadow.bias=-.0006;key.shadow.normalBias=.025;key.shadow.radius=4;
const fill=new T.DirectionalLight(0xb4c0ee,.35);fill.position.set(-9,6,10);
const back=new T.DirectionalLight(0x8fb0ff,.5);back.position.set(-4,10,-12);
const foot=new T.PointLight(0xff9440,.8,16,1.6);foot.position.set(0,.7,3.4);
const hemi=new T.HemisphereLight(0x6f7fae,0x2a1208,.28);
const lite=(c,i,d,k)=>{const o=new T.Object3D();o.isLite=true;o.color=new T.Color(c);o.intensity=i;o.distance=d;o.decay=k;return o};
const slots=[0,1].map(()=>new T.PointLight(0xffffff,0,8,1.4));S.add(...slots);
const lamp=lite(0xffb055,0,8.5,1.5);lamp.position.set(-.8,3,1.4);
const boom=new T.PointLight(0xffffff,0,30,1.2);
S.add(key,key.target,fill,back,foot,hemi,boom);

/* ---------- flames, glows ---------- */
const glowTex=(()=>{const c=canvas(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c)})();
const flameTex=(()=>{const c=canvas(64,128),x=c.getContext('2d');const p=(s,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(32,118);x.bezierCurveTo(32-30*s,112,32-20*s,70,32,118-108*s);x.bezierCurveTo(32+20*s,70,32+30*s,112,32,118);x.fill()};x.shadowBlur=9;x.shadowColor='#ff7a10';p(.86,'#ff8a1c');x.shadowBlur=5;p(.66,'#ffc65a');p(.44,'#fff6d8');return tex(c,1)})();
const glow=(c,s,i=1)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:new T.Color(c).multiplyScalar(i),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));m.scale.setScalar(s);return m};
const flameMat=new T.SpriteMaterial({map:flameTex,color:new T.Color(2.6,2.1,1.7),blending:T.AdditiveBlending,depthWrite:false,transparent:true});
const candle=(h,ticks,r=.055,big=1)=>{const g=new T.Group(),w=new T.Mesh(new T.CylinderGeometry(r,r*1.1,h,14),M.wax);w.position.y=h/2;w.castShadow=true;const f=new T.Sprite(flameMat);f.center.set(.5,.08);f.position.y=h;const a=glow(0xff8a35,1.1*big,.34);a.position.y=h+.12;g.add(w,f,a);const q=Math.random()*99;ticks.push(t=>{const k=1+.13*Math.sin(t*11+q)+.1*Math.sin(t*23.7+q*2);f.scale.set(.15*big,.36*big*k,1);f.position.x=.008*Math.sin(t*7+q);a.material.opacity=.8+.2*k});return g};

/* ---------- solid wood cut-outs carved from the drawings ---------- */
const box0=document.createElementNS('http://www.w3.org/2000/svg','svg');box0.setAttribute('width',10);box0.setAttribute('height',10);box0.style.cssText='position:absolute;left:0;top:0;opacity:0;pointer-events:none;overflow:hidden;z-index:-1';host.append(box0);
const wrap=s=>`<g stroke="${INK}" stroke-width="4" stroke-linejoin="round">${s}</g>`;
const raster=(s,b,res)=>new Promise((ok,no)=>{const w=Math.max(8,Math.round(b.width*res)),h=Math.max(8,Math.round(b.height*res)),i=new Image();i.onload=()=>{const c=canvas(w,h);c.getContext('2d',{willReadFrequently:true}).drawImage(i,0,0,w,h);ok(c)};i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b.x} ${b.y} ${b.width} ${b.height}" preserveAspectRatio="none"><defs>${document.getElementById('defs').innerHTML}</defs>${wrap(s)}</svg>`)});
/* the slow pixel work (relief, gilding, silhouettes) runs in a worker so the show never freezes */
const CORE=()=>{
 const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const hash=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 const noise=(x,y,px,py,s)=>{const xi=Math.floor(x),yi=Math.floor(y),f=x-xi,g=y-yi,u=f*f*(3-2*f),v=g*g*(3-2*g),w=(a,b)=>hash(((xi+a)%px+px)%px,((yi+b)%py+py)%py,s);return(w(0,0)*(1-u)+w(1,0)*u)*(1-v)+(w(0,1)*(1-u)+w(1,1)*u)*v};
 const field=(n,fx,fy,oct,seed)=>{const o=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=.5,v=0,p=fx,q=fy;for(let k=0;k<oct;k++){v+=a*noise(x/n*p,y/n*q,p,q,seed+k);a*=.5;p*=2;q*=2}o[y*n+x]=v/(1-.5**oct)}return o};
 const blur=(a,w,h,r)=>{r=Math.max(1,Math.round(r));const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
 for(let y=0;y<h;y++){let s=0;for(let k=-r;k<=r;k++)s+=a[y*w+Math.min(w-1,Math.max(0,k))];for(let x=0;x<w;x++){t[y*w+x]=s/n;s+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let k=-r;k<=r;k++)s+=t[Math.min(h-1,Math.max(0,k))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}return o};
const grainF=field(256,8,40,4,200),speck=field(256,40,40,3,210);
 const outline=(A,W,Hh,res)=>{const cell=Math.max(2,Math.min(4,Math.max(W,Hh)/res/170)),w=Math.ceil(W/res/cell)+2,h=Math.ceil(Hh/res/cell)+2,st=cell*res,g=new Uint8Array(w*h);
 for(let j=1;j<h;j++)for(let i=1;i<w;i++){const x0=Math.max(0,((i-1)*st-1.2*res)|0),x1=Math.min(W,Math.ceil(i*st+1.2*res)),y0=Math.max(0,((j-1)*st-1.2*res)|0),y1=Math.min(Hh,Math.ceil(j*st+1.2*res));let t=0,n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){t+=A[(y*W+x)*4+3];n++}g[j*w+i]=n&&t/n>105?1:0}
 const F=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&g[j*w+i],E=new Map(),add=(a,b,c1,d1)=>{const kk=a+','+b;(E.get(kk)||E.set(kk,[]).get(kk)).push([c1,d1])};
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(F(i,j)){F(i,j-1)||add(i,j,i+1,j);F(i+1,j)||add(i+1,j,i+1,j+1);F(i,j+1)||add(i+1,j+1,i,j+1);F(i-1,j)||add(i,j+1,i,j)}
 const loops=[];for(const [k0]of E){while(E.get(k0)?.length){const L=[];let k=k0,p=k0.split(',').map(Number);do{const e=E.get(k);if(!e?.length)break;const n=e.pop();L.push([(p[0]+n[0])/2,(p[1]+n[1])/2]);p=n;k=n[0]+','+n[1]}while(k!==k0);if(L.length>5)loops.push(L)}}
 const area=L=>L.reduce((s,p,i)=>{const q=L[(i+1)%L.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2;
 const rdp=(L,e)=>{if(L.length<3)return L;const a=L[0],b=L[L.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-6;let m=0,mi=0;for(let i=1;i<L.length-1;i++){const p=L[i],q=l<1e-5?Math.hypot(p[0]-a[0],p[1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/l;if(q>m){m=q;mi=i}}return m>e?[...rdp(L.slice(0,mi+1),e).slice(0,-1),...rdp(L.slice(mi),e)]:[a,b]};
 const smooth=L=>{for(let z=0;z<2;z++)L=L.map((p,i)=>{const a=L[(i+L.length-1)%L.length],b=L[(i+1)%L.length];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});const m=L.length>>1;return[...rdp(L.slice(0,m+1),.16).slice(0,-1),...rdp([...L.slice(m),L[0]],.16).slice(0,-1)]};
 const out=[],holes=[];for(const L of loops){const a=area(L);if(a>12)out.push([smooth(L),a]);else if(a<-14)holes.push(smooth(L))}
 out.sort((a,b)=>a[1]-b[1]);const inside=(p,L)=>{let r=0;for(let i=0,j=L.length-1;i<L.length;j=i++)if(L[i][1]>p[1]!==L[j][1]>p[1]&&p[0]<(L[j][0]-L[i][0])*(p[1]-L[i][1])/(L[j][1]-L[i][1])+L[i][0])r^=1;return r};
 const v=L=>L.map(p=>[(p[0]-1)*cell,-(p[1]-1)*cell]),shapes=out.map(([L])=>({L,o:v(L),h:[]}));for(const H of holes)shapes.find(q=>inside(H[0],q.L))?.h.push(v(H));return shapes.map(q=>({o:q.o,h:q.h}))};
 return({data,w,h,res,flat,solid,emit})=>{
 const d=data,shapes=solid?outline(d,w,h,res):null,w2=Math.max(4,w>>1),h2=Math.max(4,h>>1),q=new Uint8Array(w2*h2*3),U=[43,23,15];
 for(let i=0;i<d.length;i+=4){const a=d[i+3]/255;if(a<1){for(let c=0;c<3;c++)d[i+c]=d[i+c]*a+U[c]*(1-a);d[i+3]=255}}
 for(let y=0;y<h2;y++)for(let x=0;x<w2;x++){const a=(Math.min(h-1,y*2)*w+Math.min(w-1,x*2))*4,b=(Math.min(h-1,y*2+1)*w+Math.min(w-1,x*2+1))*4,i=(y*w2+x)*3;for(let c=0;c<3;c++)q[i+c]=(d[a+c]+d[b+c])/2}
 const mask=new Float32Array(w2*h2);for(let i=0;i<w2*h2;i++){const l=q[i*3]*.4+q[i*3+1]*.45+q[i*3+2]*.15;mask[i]=l>46||q[i*3+2]>70?1:0}
 const u=res/2,b1=blur(blur(mask,w2,h2,1.6*u),w2,h2,1.6*u),b2=blur(blur(mask,w2,h2,6*u),w2,h2,5*u),b3=flat?b2:blur(blur(mask,w2,h2,17*u),w2,h2,13*u);
 const H=new Float32Array(w2*h2),k=flat?.25:1;for(let y=0,i=0;y<h2;y++)for(let x=0;x<w2;x++,i++){const g=(y%256)*256+x%256;H[i]=k*(b1[i]*2.4+b2[i]*7+b3[i]*13)*u+grainF[g]*.55+speck[g]*.5}
 const nor=new Uint8Array(w2*h2*4),orm=new Uint8Array(w2*h2*4),glo=emit?new Uint8Array(w2*h2*4):null;
 for(let y=0,i=0;y<h2;y++)for(let x=0;x<w2;x++,i++){const dx=(H[y*w2+Math.max(0,x-1)]-H[y*w2+Math.min(w2-1,x+1)])*.62,dy=(H[Math.min(h2-1,y+1)*w2+x]-H[Math.max(0,y-1)*w2+x])*.62,l=1/Math.sqrt(dx*dx+dy*dy+1),j=i*4;nor[j]=(dx*l*.5+.5)*255;nor[j+1]=(dy*l*.5+.5)*255;nor[j+2]=(l*.5+.5)*255;nor[j+3]=255;
  const r=q[i*3],g=q[i*3+1],b=q[i*3+2],gold=r>195&&g>140&&g<218&&b<122&&r-b>90,steel=Math.abs(r-143)+Math.abs(g-160)+Math.abs(b-181)<30;
  orm[j]=255;orm[j+1]=clamp(255*(gold||steel?.3:!mask[i]?.75:r>150&&g<80?.32:.5)+(speck[i&65535]-.5)*40,0,255);orm[j+2]=gold||steel?245:0;orm[j+3]=255;
  if(glo){const on=r>150&&g>115&&b<115&&r-b>85&&g/r>.72;glo[j]=on?255:0;glo[j+1]=on?150:0;glo[j+2]=on?52:0;glo[j+3]=255}}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=Math.min(h2-1,y>>1)*w2+Math.min(w2-1,x>>1),n=(y%256)*256+x%256,sp=speck[n],m=clamp(.5+.38*b1[j]+.16*b2[j])*(.86+grainF[n]*.22+(sp-.5)*.16),e=sp>.735&&!flat?Math.min(.6,(sp-.735)*6):0;d[i]=clamp(d[i]*m*(1-e)+120*e,0,255);d[i+1]=clamp(d[i+1]*m*(1-e)+82*e,0,255);d[i+2]=clamp(d[i+2]*m*(1-e)+50*e,0,255)}
 return{col:d,nor,orm,glo,w,h,w2,h2,shapes}}};
let run;{let id=0;const wait=new Map();const local=()=>{let f;return m=>Promise.resolve().then(()=>(f=f||CORE())(m))};
 try{const url=URL.createObjectURL(new Blob([`const f=(${CORE})();onmessage=e=>{const r=f(e.data);postMessage({id:e.data.id,r},[r.col.buffer,r.nor.buffer,r.orm.buffer,...(r.glo?[r.glo.buffer]:[])])}`],{type:'text/javascript'})),wk=new Worker(url);let alive=1,back=null;
  wk.onmessage=e=>{wait.get(e.data.id)?.ok(e.data.r);wait.delete(e.data.id)};wk.onerror=()=>{alive=0;back=back||local();for(const q of wait.values())q.redo();wait.clear()};
  run=m=>!alive?(back=back||local())(m):new Promise(ok=>{m.id=++id;const copy=m.data.slice();wait.set(m.id,{ok,redo:()=>(back=back||local())({...m,data:copy}).then(ok)});wk.postMessage(m,[m.data.buffer])})}catch(e){run=local()}}
const dtex=(d,w,h,srgb)=>{const t=new T.DataTexture(new Uint8Array(d.buffer),w,h,T.RGBAFormat);t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(4,maxAniso);if(srgb)t.encoding=T.sRGBEncoding;t.needsUpdate=true;return t};
// everything slow is taken in small bites; "hurry" skips the pauses when someone is waiting
let hurry=0,line=Promise.resolve();const breathe=()=>hurry?Promise.resolve():new Promise(r=>setTimeout(r,10));const turn=f=>{const p=line.then(breathe).then(f);line=p.catch(()=>{});return p};
const cache=new Map();
const load=(s,o={})=>{const kk=s+'|'+(o.scale||1)+(o.flat||'')+(o.dome||'')+(o.box||'')+(o.emit||'');if(cache.has(kk))return cache.get(kk);const p=(async()=>{
 let b;if(o.box)b={x:o.box[0],y:o.box[1],width:o.box[2],height:o.box[3]};else{box0.innerHTML=wrap(s);const q=box0.firstChild.getBBox();b={x:q.x-9,y:q.y-9,width:q.width+18,height:q.height+18}}
 const lim=phone?760:1100,res=Math.min(lim/Math.max(b.width,b.height),(o.scale||1)*(phone?1.1:1.35)),solid=!o.flat&&!o.dome;
 const px=await turn(async()=>{const c=await raster(s,b,res);return c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height)});
 const m=await run({data:px.data,w:px.width,h:px.height,res,flat:!!o.flat,solid,emit:!!o.emit});
 const map=dtex(m.col,m.w,m.h,1),nm=dtex(m.nor,m.w2,m.h2),orm=dtex(m.orm,m.w2,m.h2),glo=m.glo&&dtex(m.glo,m.w2,m.h2,1);
 const mat=new T.MeshStandardMaterial({map,normalMap:nm,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,envMapIntensity:1.15});
 if(glo){mat.emissiveMap=glo;mat.emissive=new T.Color(0xffffff);mat.emissiveIntensity=1.5}
 for(const t of[map,nm,orm,glo])if(t)await turn(()=>dead||R.initTexture(t));
 const shapes=solid?m.shapes.map(q=>{const V=L=>L.map(p=>new T.Vector2(p[0],p[1])),h=new T.Shape(V(q.o));h.holes=q.h.map(L=>new T.Path(V(L)));return h}):null;
 await turn(()=>{});
 let geo;if(o.dome){geo=new T.SphereGeometry(b.width/2-9,48,32);geo.scale(1,1,.42);geo.translate(b.x+b.width/2,-(b.y+b.height/2),0)}
 else if(o.flat){geo=new T.PlaneGeometry(b.width,b.height);geo.translate(b.x+b.width/2,-(b.y+b.height/2),0)}
 else{const th=o.depth||13;geo=new T.ExtrudeGeometry(shapes,{depth:th,bevelEnabled:true,bevelThickness:2.4,bevelSize:1.8,bevelSegments:1,curveSegments:1});geo.translate(b.x,-b.y,-th)}
 const p=geo.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)-b.x)/b.width;uv[i*2+1]=1-(-p.getY(i)-b.y)/b.height}geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 if(o.dome)geo.computeVertexNormals();
 return{geo,mat,edge:o.flat||o.dome?null:M.oak,b,used:1}})();cache.set(kk,p);return p};
const cut=async(s,o)=>{const a=await load(s,o),m=new T.Mesh(a.geo,a.edge?[a.mat,a.edge]:a.mat);m.scale.setScalar(.01);m.castShadow=!o?.flat;m.receiveShadow=true;const g=new T.Group();g.add(m);g.userData.asset=a;return g};

/* ---------- fewer draw calls: weld still parts that share a material ---------- */
const weld=(g,only)=>{g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map(),list=[];if(only)g.children.forEach(o=>list.push(o));else g.traverse(o=>list.push(o));
 for(const o of list){if(!o.isMesh||o.isInstancedMesh||o.userData.live||Array.isArray(o.material)||o.children.length)continue;const k=o.material.uuid+o.castShadow;(by.get(k)||by.set(k,[]).get(k)).push(o)}
 for(const l of by.values()){if(l.length<2)continue;let n=0,m=0;for(const o of l){n+=o.geometry.attributes.position.count;m+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count}
  const P=new Float32Array(n*3),Q=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint32Array(m),v=new T.Vector3(),nm=new T.Matrix3(),mx4=new T.Matrix4();let a=0,b=0;
  for(const o of l){const q=o.geometry,p=q.attributes.position,k=q.attributes.normal,u=q.attributes.uv;mx4.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(mx4);const neg=mx4.determinant()<0;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mx4);P.set([v.x,v.y,v.z],(a+i)*3);v.fromBufferAttribute(k,i).applyMatrix3(nm).normalize();Q.set([v.x,v.y,v.z],(a+i)*3);if(u){U[(a+i)*2]=u.getX(i);U[(a+i)*2+1]=u.getY(i)}}
   const c=q.index?q.index.count:p.count,at=i=>q.index?q.index.getX(i):i;for(let i=0;i<c;i+=3){I[b++]=a+at(i);I[b++]=a+at(i+(neg?2:1));I[b++]=a+at(i+(neg?1:2))}a+=p.count}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(Q,3));G.setAttribute('uv',new T.BufferAttribute(U,2));G.setIndex(new T.BufferAttribute(I,1));const w=new T.Mesh(G,l[0].material);w.castShadow=l[0].castShadow;w.receiveShadow=true;for(const o of l)o.parent.remove(o);g.add(w)}return g};
/* ---------- modelled props ---------- */
const mesh=(g,m,x=0,y=0,z=0,sh=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;return o};
const lathe=(pts,m,seg=48)=>mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg),m);
const grid=(nu,nv,f,flip)=>{const p=[],ix=[],uv=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...f(i/nu,j/nv));uv.push(i/nu,j/nv)}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;flip?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
const curve=(pts,x)=>{for(let i=0;i<pts.length-1;i++)if(x<=pts[i+1][0]){const t=clamp((x-pts[i][0])/(pts[i+1][0]-pts[i][0])),s=t*t*(3-2*t);return pts[i][1]+(pts[i+1][1]-pts[i][1])*s}return pts[pts.length-1][1]};
// one long-toed court shoe, length 1, toe towards +x
const shoe3=(()=>{const base=s=>curve([[0,.335],[.2,.325],[.62,.03],[.72,.015],[.88,.03],[1,.125]],s),
 wid=s=>curve([[0,.0],[.035,.055],[.1,.08],[.33,.064],[.66,.108],[.8,.075],[.93,.026],[1,.003]],s),
 top=s=>curve([[0,.2],[.12,.165],[.36,.1],[.52,.105],[.62,.135],[.78,.085],[.93,.036],[1,.012]],s),
 op=s=>curve([[0,.6],[.05,.56],[.36,.6],[.5,.74],[.585,1],[1,1]],s)*Math.PI,ox=s=>s<.03?.004:0;
 const pt=(s,a,k=1)=>{const w=wid(s)*k,h=top(s)/(1-Math.cos(op(s)))*2/2;return[s,base(s)+h*(1-Math.cos(a))*k+(1-k)*.01,Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.62*w*(1-.12*(1-Math.cos(a))/2)]};
 const upper=grid(72,30,(u,v)=>{const s=u**1.08;return pt(s,(v*2-1)*op(s))}),inner=grid(46,20,(u,v)=>{const s=.006+u*.95;return pt(s,(v*2-1)*op(s)*.985,.95)});
 const sole=grid(64,12,(u,v)=>{const s=u,w=wid(s)*1.05+.002,q=v*4;const z=q<1?-w+q*2*w:q<2?w:q<3?w-(q-2)*2*w:-w,y=q<1?0:q<2?-(q-1)*.016:q<3?-.016:-.016+(q-3)*.016;return[s,base(s)+y+.004,z]});sole.computeVertexNormals();
 const heel=grid(16,26,(u,v)=>{const a=v*TAU,rr=curve([[0,.072],[.35,.044],[.7,.033],[1,.042]],u),cx=curve([[0,.088],[.5,.07],[1,.074]],u),y=.33*(1-u),lift=(1-u)**3*(Math.cos(a)*-.012);return[cx+Math.cos(a)*rr*1.05,y+lift,Math.sin(a)*rr]});
 const rim=side=>new T.CatmullRomCurve3(N2(26,i=>{const s=.004+i/25*.578,p=pt(s,op(s)*side);return V3(p[0],p[1]+.003,p[2])}));
 const sx=.3,l=pt(sx,op(sx)),strap=new T.CatmullRomCurve3([V3(sx,l[1]-.01,-l[2]*1.04),V3(sx+.015,l[1]+.055,-l[2]*.86),V3(sx+.03,l[1]+.088,0),V3(sx+.015,l[1]+.055,l[2]*.86),V3(sx,l[1]-.01,l[2]*1.04)]);
 const geo={upper,inner,sole,heel,r1:new T.TubeGeometry(rim(1),60,.0042,8),r2:new T.TubeGeometry(rim(-1),60,.0042,8),strap:grid(50,8,(u,v)=>{const p=strap.getPoint(u),n=strap.getTangent(u),a=v*TAU,up=V3(1,0,0),o=V3().crossVectors(n,up).normalize();return[p.x+Math.cos(a)*.021,p.y+Math.sin(a)*.005*o.y,p.z+Math.sin(a)*.005*o.z]})};
 return()=>{const g=new T.Group();g.add(mesh(geo.upper,M.lac2),mesh(geo.inner,M.lacquerIn,0,0,0,false),mesh(geo.sole,M.sole),mesh(geo.heel,M.lac2),mesh(geo.r1,M.gold),mesh(geo.r2,M.gold),mesh(geo.strap,M.lac2));
  const b=mesh(new T.TorusGeometry(.024,.006,10,28),M.gold,sx+.008,l[1]+.036,l[2]*1.0);b.rotation.x=-.75;g.add(b);const bead=mesh(new T.SphereGeometry(.011,16,12),M.gold,sx+.008,l[1]+.036,l[2]*1.0+.006);g.add(bead);weld(g);g.traverse(o=>o.geometry&&(o.geometry.userData.keep=1));return g}});
const N2=(n,f)=>Array.from({length:n},(_,i)=>f(i));
M.lac2=M.lacquer.clone();M.lac2.side=T.DoubleSide;
let shoeMake;const shoe=(s=1)=>{shoeMake=shoeMake||shoe3()();const g=shoeMake.clone();g.scale.setScalar(s);return g};
const gear=(r,teeth,spokes)=>{const s=new T.Shape();for(let i=0;i<teeth;i++){const a=i*TAU/teeth,q=TAU/teeth;[[0,1],[.26,1],[.34,1.13],[.66,1.13],[.74,1]].forEach(([f,k],j)=>s[i+j?'lineTo':'moveTo'](Math.cos(a+f*q)*r*k,Math.sin(a+f*q)*r*k))}
 for(let i=0;i<spokes;i++){const h=new T.Path(),a=i*TAU/spokes+.1,b=(i+1)*TAU/spokes-.1;h.absarc(0,0,r*.8,a,b,false);h.absarc(0,0,r*.27,b-.12,a+.12,true);s.holes.push(h)}
 const g=new T.ExtrudeGeometry(s,{depth:r*.13,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:2,curveSegments:10});const o=new T.Group();o.add(mesh(g,M.brass));const hub=mesh(new T.CylinderGeometry(r*.15,r*.18,r*.3,32),M.gold,0,0,r*.1);hub.rotation.x=Math.PI/2;o.add(hub);return o};
const bell3=()=>{const g=new T.Group();g.add(lathe([[0,1.02],[.1,1.02],[.13,.98],[.24,.95],[.31,.86],[.34,.6],[.4,.36],[.5,.16],[.62,.03],[.64,-.02],[.58,-.02],[.46,.1],[.36,.3],[.3,.6],[.26,.84],[0,.88]],M.brass,64));const l=mesh(new T.TorusGeometry(.1,.035,12,28),M.brass,0,1.1,0);g.add(l);[.1,.42,.6].forEach(y=>{const r=curve([[0,.63],[.16,.505],[.36,.405],[.6,.345]],y);const t=mesh(new T.TorusGeometry(r,.013,8,64),M.gold,0,y,0);t.rotation.x=Math.PI/2;g.add(t)});return g};
const goblet=m=>lathe([[0,0],[.2,0],[.2,.03],[.06,.07],[.045,.14],[.075,.19],[.045,.24],[.05,.3],[.17,.38],[.21,.52],[.22,.68],[.2,.68],[.185,.5],[.13,.4],[0,.37]],m,40);
const pillar=(r,h,m)=>{const g=new T.Group();const n=20,sh=new T.CylinderGeometry(r,r*1.04,h,n*8,1);const p=sh.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),q=Math.hypot(x,z);if(q>r*.9){const k=1-.09*Math.abs(Math.sin(a*n/2))**.6*1;p.setX(i,x*k);p.setZ(i,z*k)}}sh.computeVertexNormals();g.add(mesh(sh,m,0,h/2,0));[[.0,1.5,.22],[.22,1.3,.14],[h-.2,1.35,.16],[h-.04,1.6,.2]].forEach(([y,k,t])=>g.add(mesh(new T.CylinderGeometry(r*k,r*k,t,40),M.gold,0,y+t/2,0)));return g};
const cotton=(seed,n=11,w=2.2)=>{const kk=seed%3;cotton.v=cotton.v||{};if(cotton.v[kk]){const o=new T.Mesh(cotton.v[kk],M.cotton);o.castShadow=o.receiveShadow=true;const h=new T.Group();h.add(o);return h}const g=new T.Group(),geo=new T.SphereGeometry(1,22,15),p=geo.attributes.position;if(!cotton.geo){for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.09*Math.sin(x*4.1+y*3)*Math.cos(z*4.3-y*2)+.045*Math.sin(x*9+z*7)*Math.cos(y*10);p.setXYZ(i,x*k,y*k,z*k)}geo.computeVertexNormals();cotton.geo=geo}
 for(let i=0;i<n;i++){const a=i/(n-1)*2-1,r=(.62-.36*Math.abs(a))*(.8+.4*rnd(seed+i)),m=mesh(cotton.geo,M.cotton,a*w*.75+rnd(seed+i+20)*.2,r*.55+rnd(seed+i+40)*.35*(1-Math.abs(a)),(rnd(seed+i+60)-.5)*.7);m.scale.set(r*1.12,r,r);m.rotation.set(i,i*2,i*3);g.add(m)}weld(g);const m=g.children[0];m.geometry.userData.keep=1;cotton.v[kk]=m.geometry;return g};
const ground=(m,amp,z0,z1,y0,seed,sl=.16,w=30)=>mesh(grid(90,40,(u,v)=>{const x=(u-.5)*w,z=z1+(z0-z1)*v;return[x,v===0?-1.2:y0-sl*z+amp*(noise(x*.32+40,z*.4+40,512,512,seed)-.4+.25*noise(x*1.3+40,z*1.6+40,512,512,seed+1)),z]}),m,0,0,0,false);
const planeXY=(w,h,m)=>mesh(new T.PlaneGeometry(w,h),m,0,0,0,false);

/* ---------- the theatre itself ---------- */
const house=new T.Group();S.add(house);const always=[];
const floorGeo=new T.PlaneGeometry(26,14);floorGeo.rotateX(-Math.PI/2);const floor=mesh(floorGeo,M.wood,0,0,-4.6,false);floor.position.z=-4.6;S.add(floor);
const pit=mesh(new T.PlaneGeometry(60,40),new T.MeshStandardMaterial({color:0x0b0506,roughness:1}),0,CY,-14,false);S.add(pit);
let W=8,open=0,openTo=0,vel=0,aspect=1.7;
const gilt=(w,h,d,x,y,z,m=M.gold)=>{const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);o.castShadow=false;house.add(o);return o};
const flames=[];
const buildHouse=()=>{for(const c of[...house.children]){house.remove(c);c.traverse(o=>o.geometry&&!o.userData.keep&&o.geometry.dispose())}flames.length=0;
 const z=2.15;gilt(W*2+6,.75,.7,0,-.42,z+.1,M.oak);gilt(W*2+6,.09,.8,0,-.02,z+.1);gilt(W*2+6,.06,.78,0,-.55,z+.14);
 for(const s of[-1,1]){const p=pillar(.27,10,M.gold);p.position.set(s*(W+.12),0,z-.05);house.add(p);gilt(5,12,.4,s*(W+2.9),4.5,z-.2,M.oak);gilt(.12,12,.5,s*(W+.55),4.5,z-.2)}
 const n=Math.max(5,Math.round(W*1.4));for(let i=0;i<n;i++){const c=candle(.2+.1*rnd(i+3),flames,.055,.8);c.position.set((i-(n-1)/2)*(W*2-.9)/(n-1),.09,z+.25);house.add(c);const cup=lathe([[0,0],[.13,0],[.15,.05],[.1,.07],[0,.07]],M.brass,24);cup.position.copy(c.position);cup.position.y=.02;house.add(cup)}
 // valance with swags
 const sw=Math.max(3,Math.round(W*2/1.75)),ww=W*2+.3,VF=(u,v)=>{const q=(u*sw)%1,c=Math.sin(q*Math.PI),dr=.62+.62*c,y=9.85-v*dr,fold=Math.sin(v*(7+3*c)*1.6+c*2)*.05*c*v;return[(u-.5)*ww,y,z+.02+.24*c*Math.sin(v*2.2)+fold]};
 house.add(mesh(grid(sw*22,26,VF,1),M.red,0,0,0,false));house.add(mesh(grid(sw*22,2,(u,v)=>{const p=VF(u,1);return[p[0],p[1]+.02-v*.17,p[2]+.012]},1),M.fringe,0,0,0,false));
 for(let i=0;i<=sw;i++){const t=new T.Group(),x=(i/sw-.5)*ww;t.add(mesh(new T.SphereGeometry(.12,24,16),M.gold,0,0,0),mesh(new T.ConeGeometry(.12,.46,24,1,true),M.gold,0,-.28,0));t.position.set(x,9.22,z+.12);house.add(t)}
 gilt(W*2+6,1.6,.5,0,10.55,z,M.oak);gilt(W*2+6,.12,.62,0,9.82,z+.02);house.traverse(o=>o.castShadow=false);weld(house)};
// two velvet curtains, recomputed while they move
const CU=phone?84:120,CV=16,drapes=[-1,1].map(s=>{const g=grid(CU,CV,(u,v)=>[u,v,0],s<0),f=grid(CU,2,(u,v)=>[u,v,0],s<0);const a=mesh(g,M.red,0,0,0,false),b=mesh(f,M.fringe,0,0,0,false);a.frustumCulled=b.frustumCulled=false;S.add(a,b);return{s,g,f,lag:0}});
const shapeDrapes=t=>{for(const q of drapes){const inner=W*(1-open)*1.012,full=W+.2,wd=full-inner*0-(open*(full-Math.max(.34,W*.115))),sway=(open-q.lag);
 const at=(u,v)=>{const sag=sway*2.2*v*v,x=full-u*(wd+0*v)-u*sag*.0-sag*u*.35,amp=.07+.17*open*(1-.25*v)+.05*v,k=13,fold=Math.sin(u*k*TAU+Math.sin(v*2+u*9)*.35)+.35*Math.sin(u*k*2.3*TAU+1);return[q.s*(x-(open>.5?0:0)),9.9-v*9.78,1.35+fold*amp+.02*Math.sin(t*.9+u*5)*v]};
 const p=q.g.attributes.position,e=q.f.attributes.position;let i=0;for(let a=0;a<=CU;a++)for(let b=0;b<=CV;b++)p.setXYZ(i++,...at(a/CU,b/CV));i=0;for(let a=0;a<=CU;a++)for(let b=0;b<=2;b++){const r=at(a/CU,1);e.setXYZ(i++,r[0],r[1]+.1-b*.13,r[2]+.02)}p.needsUpdate=e.needsUpdate=true;q.g.computeVertexNormals();q.f.computeVertexNormals()}};

/* ---------- particles ---------- */
const points=(n,size,col,map=glowTex,add=true)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(1),3));const m=new T.Points(g,new T.PointsMaterial({size:size*4.33,map,color:col,vertexColors:true,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));m.frustumCulled=false;return m};
const snow=(set,n=420)=>{const p=points(phone?150:Math.min(n,300),.1,0xffffff,glowTex,false),a=p.geometry.attributes.position,k=a.count,q=N2(k,i=>[Math.random()*20-10,Math.random()*10,Math.random()*9-7.2,.35+Math.random()*.6,Math.random()*9]);set.add(p);set.ticks.push(t=>{for(let i=0;i<k;i++){const r=q[i];a.setXYZ(i,r[0]+.35*Math.sin(t*.6+r[4]),9.8-((t*r[3]+r[1])%9.8),r[2])}a.needsUpdate=true})};
const fire=(set,parent,x,y,z,dir=1)=>{const n=90,p=points(n,.62,0xffffff),a=p.geometry.attributes.position,c=p.geometry.attributes.color,q=N2(n,i=>[Math.random(),(Math.random()-.5),(Math.random()-.5),.8+Math.random()*.5]);p.position.set(x,y,z);parent.add(p);const l=lite(0xff7a28,1.6,8,1.4);l.position.set(x+dir*1,y,z+.8);parent.add(l);set.ticks.push(t=>{for(let i=0;i<n;i++){const r=q[i],u=(t*1.25*r[3]+r[0])%1;a.setXYZ(i,dir*u*2.1,(r[1]*.75)*u+u*u*.4+.08*Math.sin(t*9+i),r[2]*.7*u);const f=(1-u)**1.4*.75;c.setXYZ(i,f*2.1,f*(1-.8*u),f*(.28-.27*u))}a.needsUpdate=c.needsUpdate=true;l.intensity=1.4+.5*Math.sin(t*17)*Math.sin(t*5.3)})};
const bursts=[];
const firework=(x,y,z=-5)=>{const n=phone?150:280,p=points(n,.17,0xffffff),v=N2(n,()=>{const a=Math.random()*TAU,b=Math.acos(2*Math.random()-1),r=2.1+Math.random()*.7;return[Math.sin(b)*Math.cos(a)*r,Math.sin(b)*Math.sin(a)*r,Math.cos(b)*r*.6]});const col=new T.Color([0xff4a26,0xffc34d,0x6fa0ff,0xff7fa0,0xfff0d0][Math.random()*5|0]),two=new T.Color(0xffd890);p.position.set(x,y,z);S.add(p);bursts.push({p,v,col,two,t:0});boom.position.set(x,y,z+2);boom.color.copy(col);boom.intensity=2.6};
const tickBursts=dt=>{boom.intensity*=Math.exp(-dt*3.2);for(let k=bursts.length;k--;){const b=bursts[k];b.t+=dt;const a=b.p.geometry.attributes.position,c=b.p.geometry.attributes.color,e=(1-Math.exp(-b.t*2.4))*1.05,f=Math.max(0,1-b.t/2.4);for(let i=0;i<b.v.length;i++){const v=b.v[i];a.setXYZ(i,v[0]*e,v[1]*e-.42*b.t*b.t,v[2]*e);const w=f*f*(.55+.45*Math.sin(b.t*22+i*7))*4,q=Math.min(1,b.t*.8);c.setXYZ(i,(b.col.r*(1-q)+b.two.r*q)*w,(b.col.g*(1-q)+b.two.g*q)*w,(b.col.b*(1-q)+b.two.b*q)*w)}a.needsUpdate=c.needsUpdate=true;if(b.t>2.4){S.remove(b.p);b.p.geometry.dispose();b.p.material.dispose();bursts.splice(k,1)}}};

/* ---------- scene building ---------- */
const newSet=()=>{const g=new T.Group();g.ticks=[];g.mood={};g.jobs=[];
 // place a drawing so that, from the front seat, it lands where the drawing says; z adds real depth
 g.put=(s,x,y,sc,z,o={})=>{const h=new T.Group();g.add(h);const k=(D-z)/D,Y=(900-y)/100;h.position.set((x-800)/100*k,o.stand?0:CY+(Y-CY)*k,z);h.scale.setScalar(sc*(o.stand?1:k));if(o.flip)h.scale.x*=-1;g.jobs.push(cut(s,{scale:sc,...o}).then(c=>{if(o.self){const m=c.children[0],q=Array.isArray(m.material)?m.material[0]:m.material,e=q.clone();e.emissive=new T.Color(0xffe2b0);e.emissiveMap=e.map;e.emissiveIntensity=o.self;m.material=Array.isArray(m.material)?[e,m.material[1]]:e}h.add(c);if(o.after)o.after(c)}));if(o.tick)g.ticks.push((t,dt)=>o.tick(h,t,dt));return h};
 g.at=(x,y,z)=>{const k=(D-z)/D;return V3((x-800)/100*k,CY+((900-y)/100-CY)*k,z)};
 g.drop=(m,x,y,z)=>{m.position.copy(g.at(x,y,z));g.add(m);return m};
 g.cloth=(s,z=-8,o={})=>{const k=(D-z)/D,h=new T.Group();g.add(h);h.position.set(-8*k,CY+(9-CY)*k,z);h.scale.setScalar(k);g.jobs.push(cut(s,{flat:1,box:[0,0,1600,900],scale:.9,...o}).then(c=>{if(o.sky){const m=c.children[0];m.receiveShadow=false;m.material=m.material.clone();m.material.color.setScalar(.5);m.material.emissive=new T.Color(0x9fb4ff);m.material.emissiveMap=m.material.map;m.material.emissiveIntensity=.35}h.add(c)}))};
 return g};
const bob=(a=.09,f=3,p=0)=>(h,t)=>{h.y0??=h.position.y;h.position.y=h.y0+Math.abs(Math.sin(t*f+p))*a;h.rotation.z=Math.sin(t*f+p)*.035;h.rotation.y=Math.sin(t*f*.5+p)*.22};
const rock=(a=.05,f=1.6,p=0)=>(h,t)=>{h.rotation.z=Math.sin(t*f+p)*a;h.rotation.y=Math.sin(t*f*.6+p)*.16};
const skyS=()=>B(0,0,1600,900,'url(#sky)','stroke="none"');
const nightCloth=(g,dim)=>g.cloth(skyS()+N(120,i=>O(rnd(i)*1600,rnd(i+300)*640,1+rnd(i+70)*2.2,'#fff6df','stroke="none" opacity=".8"')),-8,{sky:1});
const hangStars=(g,n,y1=420)=>{for(let i=0;i<n;i++){const x=70+rnd(i+11)*1460,y=60+rnd(i+91)*y1,z=-6.6+rnd(i+31)*2.4,s=.5+rnd(i+51)*.8;g.put(P(star(20,i%3?5:8),C.leaf),x,y,s,z,{depth:6,emit:1,tick:(h,t)=>{h.rotation.y=.7*Math.sin(t*.8+i);h.rotation.z=.1*Math.sin(t+i)}});const p=g.at(x,y,z),l=mesh(new T.CylinderGeometry(.006,.006,12-p.y,4),M.brass,p.x,(12+p.y)/2,z,false);g.add(l)}};
const moon3=(g,x,y,s,z)=>{const h=g.put(K.moon(),x,y,s,z,{dome:1,self:.7,tick:(h,t)=>{h.rotation.y=Math.sin(t*.4)*.3;h.rotation.z=Math.sin(t*.5)*.05}});const w=g.drop(glow(0xffe2a8,5.6*s,.5),x,y,z-.7);return h};
const sun3=(g,x,y,s,z)=>{const r=g.put(K.sunRays(),x,y,s,z,{tick:(h,t)=>h.rotation.z=t*.12});g.put(K.sunFace(),x,y,s,z+.12*s,{dome:1,tick:(h,t)=>h.rotation.y=Math.sin(t*.5)*.25});return r};
const WX=[330,1290,620,980];
const townSet=(g,y0,sc,z,snowy)=>{const q=(s,x,y,zz)=>g.put(s,800+(x-800)*sc,y0+(y-770)*sc,sc,z+zz,{emit:1});const t=K.townParts;t.towers.forEach((s,i)=>q(s[0],s[1],s[2],-.9));q(t.church[0],800,770,-.5);t.houses.forEach((s,i)=>q(s[0],s[1],s[2],i>1?.5:0));const l=lite(0xff9a40,.9,5*sc,1.4);l.position.copy(g.at(800,y0-120*sc,z+1.4));g.add(l)};
const tree3=(g,x,y,s,z)=>g.put(K.tree(),x,y,s,z,{tick:(h,t)=>h.rotation.z=.012*Math.sin(t*.9+x)});
const lady=(g,x,y,s,z,o={})=>g.put(K.lady(),x,y,s,z,{tick:o.tick||bob(.08,3.4),...o});
const drag=(g,x,y,s,z,o={})=>{const h=g.put(K.dragon({nw:1,hat:o.hat}),x,y,s,z,{depth:46,flip:o.flip,tick:o.tick||((h,t)=>{h.scale.y=h.s0??(h.s0=h.scale.y);h.scale.y=h.s0*(1+.012*Math.sin(t*2))})});
 for(const e of[0,1]){const w=new T.Group();w.position.set(-.2,1.35,e?-.62:.06);h.add(w);g.jobs.push(cut(K.wing(),{scale:s,depth:7}).then(c=>{c.position.set(.2,-1.35,0);w.add(c)}));g.ticks.push(t=>{const f=o.fly?7:1.8,a=o.fly?.75:.22;w.rotation.x=(e?1:-1)*(.25+a*Math.sin(t*f));w.rotation.z=.12*Math.sin(t*f+.6)})}return h};
const mid3=(g,x,y,s,z)=>{const h=g.put(K.midnight(),x,y,s,z,{emit:1,tick:(h,t)=>{h.rotation.y=Math.sin(t*.9)*.5;h.rotation.z=.1*Math.sin(t*.7)}});const q=glow(0xffb040,3.4*s,.65),l=lite(0xffa53c,1.5,6,1.4);q.position.z=-.25;l.position.z=.9;h.add(q,l);g.ticks.push(t=>{l.intensity=1.5+.3*Math.sin(t*2.2)});return h};
const water=(g)=>{const n=phone?50:76,m=new T.MeshStandardMaterial({color:0x031426,roughness:.07,metalness:.05,normalMap:M.waterN,normalScale:new T.Vector2(1.1,1.1),envMapIntensity:1.9}),wv=(x,z,t)=>.17*Math.sin(x*1.1+t*1.5+z*.5)+.11*Math.sin(x*2.1-t*1.9+z*1.3)+.07*Math.sin(z*2.6+t*2.3+x*.6);const geo=grid(n,24,(u,v)=>[(u-.5)*26,0,-7.9+(1-v)*8.85]),w=mesh(geo,m,0,1.05,0,false);w.userData.live=1;w.scale.y=1;g.add(w);const p=geo.attributes.position,xs=p.array.slice();const f=t=>{for(let i=0;i<p.count;i++)p.setY(i,i%25===0?-2.2:wv(xs[i*3],xs[i*3+2],t));p.needsUpdate=true;const q=geo.attributes.normal;for(let i=0;i<p.count;i++){const x=xs[i*3],z=xs[i*3+2],a=.187*Math.cos(x*1.1+t*1.5+z*.5)+.231*Math.cos(x*2.1-t*1.9+z*1.3)+.042*Math.cos(z*2.6+t*2.3+x*.6),b=.085*Math.cos(x*1.1+t*1.5+z*.5)+.143*Math.cos(x*2.1-t*1.9+z*1.3)+.182*Math.cos(z*2.6+t*2.3+x*.6),l=1/Math.sqrt(a*a+b*b+1);q.setXYZ(i,-a*l,l,-b*l)}q.needsUpdate=true;M.waterN.offset.set(t*.012,t*.02)};m.side=T.DoubleSide;g.ticks.push(f);return(x,z,t)=>1.05+wv(x,z,t)};
const heap=(g)=>{const cg=new T.CylinderGeometry(.13,.13,.028,14),n=phone?220:420,im=new T.InstancedMesh(cg,M.gold,n),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();for(let i=0;i<n;i++){const x=(rnd(i)*2-1)*9,z=-5.6+rnd(i+700)*6.4,h=.62*Math.exp(-(x*x)*.02)*Math.exp(-((z+3)**2)*.09);e.set((rnd(i+90)-.5)*1.1,rnd(i+80)*6,(rnd(i+70)-.5)*1.1);m.compose(V3(x,.03+h*rnd(i+300)**.4,z),q.setFromEuler(e),V3(1,1,1));im.setMatrixAt(i,m)}im.castShadow=im.receiveShadow=true;g.add(im);const mound=ground(M.gold,.0,-7,1,0,3);g.add(mesh(grid(60,30,(u,v)=>{const x=(u-.5)*20,z=-6.4+(1-v)*7.35;return[x,v===0?-1:-.06+.55*Math.exp(-(x*x)*.02)*Math.exp(-((z+3)**2)*.09),z]}),M.gold));[[-5.2,-1.6,M.steel],[4.7,-1.4,M.brass],[3.6,-3.2,M.steel],[-3.9,-3.6,M.brass],[5.7,-2.8,M.gold]].forEach(([x,z,mm],i)=>{const o=goblet(mm);o.scale.setScalar(1.25);o.position.set(x,.2,z);o.rotation.z=(rnd(i)-.5)*.35;g.add(o)})};
const caveSet=(g,o)=>{nightCloth(g);g.floor=M.rock;heap(g);
 g.put(P('M-200-100H1800V1000H1350V480Q1290 130 800 100Q330 130 250 480V1000H-200Z','#4a3560'),0,0,1,-6.8,{box:[-200,-100,2000,1100],depth:60,after:c=>{c.children[0].material=[M.rock,M.rock]}}).position.set(-8*1.3,CY+(9-CY)*1.3,-6.8);
 for(let i=0;i<13;i++){const h=.8+rnd(i)*1.7,c=mesh(new T.ConeGeometry(.16+rnd(i+4)*.26,h,9,4),M.rock,-8.4+i*1.4,10.3-h/2-Math.abs(i-6)*.24,-5.4+rnd(i+9)*4.4);c.rotation.set(Math.PI,i,0);g.add(c)}
 drag(g,735,850,1.12,-1.5);mid3(g,735,800,.95,-.35)};
const clockSet=(g,mode)=>{g.cloth(B(0,0,1600,900,'url(#dNight)','stroke="none"'));g.floor=M.wood;g.mood={key:2.1};
 [[-6.6,6.6,-5,1.7,.3],[6.7,6.5,-5,1.6,-.32],[-6.1,2.2,-3.8,2.15,-.24],[6.1,2.1,-3.9,2.2,.23],[-3.9,4.7,-5.6,1.3,.4],[4.1,5,-5.8,1.35,-.38]].forEach(([x,y,z,r,v])=>{const q=gear(r,18,6);q.position.set(x,y,z);g.add(q);g.ticks.push(t=>q.rotation.z=mode==='stop'?v*Math.min(t,4.2):v*t)});
 const x0=0,tw=mesh(new T.BoxGeometry(6,8.2,1.6),M.stone,0,2.55,-2.5);g.add(tw);const beam=mesh(new T.BoxGeometry(6.7,.26,2),M.gold,0,6.75,-2.4);g.add(beam);
 g.put(P('M-335 0L0-215L335 0Z',C.verm)+P('M-66-2V-60Q-66-130 0-150Q66-130 66-60V-2Z',C.night)+P('M-335 0L0-215L335 0L300 0L0-190L-300 0Z',C.gold),800,227,1,-1.6,{depth:60});
 const niche=new T.Group();niche.position.copy(g.at(800,136,-1.25));g.add(niche);const b=bell3();b.position.y=-1.02;const sw=new T.Group();sw.add(b);niche.add(sw);sw.scale.setScalar(.72);
 if(mode==='ring'){const s=shoe(1.15);s.position.set(-.42,-1.62,0);sw.add(s)}
 const F=new T.Group();F.position.set(0,3.35,-1.62);g.add(F);g.jobs.push(cut(K.clockFace(),{scale:.85,depth:16}).then(c=>{c.scale.setScalar(.8);F.add(c)}));
 const bez=mesh(new T.TorusGeometry(2.68,.13,24,120),M.brass,0,0,.06);F.add(bez,mesh(new T.TorusGeometry(1.68,.06,16,96),M.gold,0,0,.04));
 g.jobs.push(cut(K.sunRays(),{scale:.6}).then(c=>{const h=new T.Group();h.add(c);c.scale.setScalar(.66);h.position.z=.1;F.add(h);g.ticks.push(t=>h.rotation.z=mode==='stop'?0:t*.1)}),cut(K.sunFace(),{scale:.6,dome:1}).then(c=>{c.scale.setScalar(.66);c.position.z=.14;F.add(c)}));
 const hand=(l,w,m,z)=>{const s=new T.Shape();s.moveTo(-w*.6,-.3);s.lineTo(-w*.4,l*.62);s.lineTo(-w*1.5,l*.74);s.lineTo(0,l);s.lineTo(w*1.5,l*.74);s.lineTo(w*.4,l*.62);s.lineTo(w*.6,-.3);const h=new T.Group();h.add(mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.02,bevelSegments:2}),m));h.position.z=z;F.add(h);return h};
 const hh=hand(1.75,.11,M.lacquer,.52),mh=hand(2.45,.075,M.steel,.64);F.add(mesh(new T.SphereGeometry(.14,32,20),M.gold,0,0,.66));hh.rotation.z=.01;
 const st=[];if(mode==='ring')for(let i=1;i<=12;i++){const a=i*TAU/12,h=new T.Group();h.position.set(3.3*Math.sin(a),3.3*Math.cos(a),.35);F.add(h);h.scale.setScalar(.001);g.jobs.push(cut(P(star(34,8),C.leaf),{scale:1.1}).then(c=>h.add(c)));const q=glow(0xffb040,1.7,.7);h.add(q);st.push(h);h.want=.001;g.ticks.push((t,dt)=>{const k=h.scale.x+(h.want-h.scale.x)*Math.min(1,dt*9);h.scale.setScalar(k);h.rotation.y=(1-k)*6+Math.sin(t+i)*.3})}
 let swing=0,ph=0,mA=TAU/60;g.ring=n=>{swing=.5;ph=0;st[n-1].want=1;mA=TAU/60*(1-n/12)};
 g.ticks.push((t,dt)=>{swing*=Math.exp(-dt*1.5);ph+=dt*6.2;sw.rotation.z=swing*Math.sin(ph);if(mode==='stop'){const k=Math.min(1,t/4.2);mh.rotation.z=TAU/6*(1-Math.floor(k*9)/9)+TAU/60+(k>=1?.012*Math.sin(t*38):0)}else mh.rotation.z+=(mA-mh.rotation.z)*Math.min(1,dt*7)})};

const builders=[
 /*0 town*/g=>{nightCloth(g);g.floor=null;g.mood={key:1.25,keyC:0xbccbff,fill:.5,back:1.1};g.add(ground(M.snow,.45,-8,.95,.12,3));hangStars(g,phone?8:15);moon3(g,1030,205,1,-6);townSet(g,770,1,-4);
  tree3(g,90,850,1.25,-1.4);tree3(g,560,868,.72,-1.2);tree3(g,1040,862,.78,-1);tree3(g,1500,850,1.35,-1.5);tree3(g,330,880,1,-.4);tree3(g,1280,884,1.05,-.2);snow(g)},
 /*1*/g=>clockSet(g,'stop'),
 /*2 shoe*/g=>{g.cloth(B(0,0,1600,900,'url(#dRed)','stroke="none"'));g.floor=M.tile;g.mood={key:2.5};
  g.put(P('M440 960V330Q440 130 800 40Q1160 130 1160 330V960H1080V345Q1080 185 800 105Q520 185 520 345V960Z',C.gold),0,0,1,-5.4,{depth:50,box:[430,30,740,940]}).position.copy(g.at(0,0,-5.4));
  g.put(P('M500 960V340Q500 170 800 88Q1100 170 1100 340V960Z',C.night),0,0,1,-6,{box:[490,80,620,890]}).position.copy(g.at(0,0,-6));
  g.put(N(24,i=>`<g transform="rotate(${i*15})">${P('M-13-150L0-330L13-150Z',i%2?C.leaf:C.verm,'stroke-width="3"')}</g>`),800,420,1,-5.6,{tick:(h,t)=>h.rotation.z=t*.07});g.drop(glow(0xffb050,8,.5),800,430,-5.2);
  for(const s of[-1,1]){const X=s*5.45;const al=g.put(P('M-125 420V-190Q-125-330 0-400Q125-330 125-190V420H100V-180Q100-300 0-368Q-100-300-100-180V420Z',C.gold)+'',800+s*510,470,1,-4.6,{depth:40});g.put(P('M-110 420V-185Q-110-310 0-380Q110-310 110-185V420Z','url(#dBlue)'),800+s*510,470,1,-5.1,{});
   for(const y of[430,690]){const b=mesh(new T.BoxGeometry(2.3,.12,1.1),M.oak);g.drop(b,800+s*510,y,-4.3)}}
  g.put(K.stocking(),290,330,1.25,-4.2,{tick:rock(.05,1.3)});const bag=g.put(K.bag(),1310,322,1.2,-4.2,{depth:34,tick:rock(.04,1.1,1)});
  const pf=new T.Group();pf.add(mesh(new T.BoxGeometry(.8,.95,.45),new T.MeshPhysicalMaterial({color:0xa8480c,roughness:.05,transmission:0,clearcoat:1,transparent:true,opacity:.72,envMapIntensity:2.2}),0,.48,0),mesh(new T.CylinderGeometry(.15,.15,.22,24),M.gold,0,1.06,0),mesh(new T.SphereGeometry(.21,32,20),M.lacquer,0,1.33,0));g.drop(pf,290,684,-4.2);
  const s2=shoe(1.6);s2.traverse(o=>{if(o.material===M.lac2)o.material=M.sapphire||(M.sapphire=Object.assign(M.lac2.clone(),{color:new T.Color(0x0d2a8a)}))});g.drop(s2,1230,684,-4.1);
  const ped=new T.Group();ped.add(mesh(new T.BoxGeometry(3.4,1.3,1.8),M.marble,0,.95,0),mesh(new T.BoxGeometry(3.9,.24,2.2),M.gold,0,1.68,0),mesh(new T.BoxGeometry(3.8,.3,2.15),M.marble,0,.15,0));weld(ped);ped.position.set(0,0,-1.7);g.add(ped);
  const cg=new T.SphereGeometry(1,64,32),cp=cg.attributes.position;for(let i=0;i<cp.count;i++){const f=v=>Math.sign(v)*Math.abs(v)**.55;cp.setXYZ(i,f(cp.getX(i))*1.75,f(cp.getY(i))*.24-.1*Math.exp(-(cp.getX(i)**2+cp.getZ(i)**2)*3),f(cp.getZ(i))*.98)}cg.computeVertexNormals();const cu=mesh(cg,M.blue,0,2.03,-1.7);g.add(cu);for(const a of[-1,1])for(const b of[-1,1])g.add(mesh(new T.SphereGeometry(.1,20,14),M.gold,a*1.7,2.0,-1.7+b*.95));
  const sh=shoe(3.7),tn=new T.Group();sh.position.set(-1.85,0,0);tn.add(sh);tn.position.set(0,2.2,-1.7);g.add(tn);g.ticks.push(t=>{tn.rotation.y=-.32+Math.sin(t*.42)*.62;tn.position.y=2.2+.02*Math.sin(t)});
  g.put(K.hare(),515,868,.95,-.5,{tick:rock(.05,2)});g.put(K.hare(),1085,868,.95,-.5,{flip:1,tick:rock(.05,2,1.4)});},
 /*3 road*/g=>{g.cloth(B(0,0,1600,900,'url(#dGold)','stroke="none"'));g.floor=null;g.mood={key:2.5,fill:.45};sun3(g,800,185,.85,-6.5);
  g.put(P('M-200 520Q160 380 380 500T820 470T1240 480T1800 420V1000H-200Z',C.lapis),0,0,1,-6,{box:[-200,360,2000,650],depth:30}).position.copy(g.at(0,0,-6));g.put(K.tower(1),250,505,1,-6.3,{emit:1});g.put(K.tower(2),1380,480,1,-6.3,{emit:1});
  g.add(ground(M.snow,.4,-6,.95,.6,21));lady(g,800,650,.62,-4,{tick:(h,t)=>{bob(.06,4)(h,t);h.position.x=-4.4+((t*.32+1)%9.6)}});
  g.put(K.snail(),1000,800,1.1,-1.2,{flip:1,depth:60,tick:(h,t)=>{h.x0??=h.position.x;h.position.x=h.x0-.28*Math.max(0,Math.sin(t*2.4))}});g.put(K.knightLance(),570,815,1.02,-.7,{depth:20,tick:(h,t)=>{h.x0??=h.position.x;h.position.x=h.x0-.3*Math.max(0,Math.sin(t*2.4-.5));h.rotation.z=.05*Math.sin(t*2.4-.5)}});
  tree3(g,130,840,1.25,-1);tree3(g,1490,840,1.3,-1);snow(g,160)},
 /*4 forest*/g=>{g.cloth(B(0,0,1600,900,'#2b4d7c','stroke="none"'),-8,{sky:1});g.floor=null;g.lamp=1;g.mood={key:.16,keyC:0x9db8ff,fill:.18,back:.7,foot:.25,hemi:.12};g.add(ground(M.snow,.45,-8,.95,.42,40));
  const bark=M.bark||(M.bark=(()=>{const n=SZ,a=field(n,40,5,5,300);return surf(a,(x,y,i)=>mix([28,17,14],[116,86,66],clamp((a[i]-.25)*1.7)),7,[3,2],{roughness:.95})})());
  [[-7,-6,.42],[-4.8,-6.6,.36],[-2.6,-5.4,.5],[.1,-6.8,.4],[2.1,-5.8,.46],[4.4,-6.4,.42],[6.8,-5.2,.52],[-6.1,-2.6,.62],[-3.6,-3.6,.56],[3.6,-2.9,.6],[6.3,-1.6,.7]].forEach(([x,z,r],i)=>{const t=mesh(grid(40,30,(u,v)=>{const a=u*TAU,q=r*(1+.9*(1-v)**9+.13*Math.sin(a*5+v*5+i)+.06*Math.sin(a*11));return[Math.cos(a)*q+.18*Math.sin(v*4+i),v*12-.2,Math.sin(a)*q]}),bark,x,0,z);t.material.side=T.DoubleSide;g.add(t);for(let k=0;k<2;k++){const b=mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(0,0,0),V3(.8*(k?1:-1),.5,.2),V3(1.7*(k?1:-1),.7+k*.6,.1)]),16,.1,8),bark,x,5.2+rnd(i+k)*3,z);g.add(b)}});
  const br=mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(-3.6,5,-3.5),V3(-1.4,5.35,-3),V3(.8,5.1,-2.7),V3(3.6,5.5,-3)]),50,.17,12),bark);g.add(br);g.put(K.owl(),890,272,1.25,-2.6,{depth:50,tick:(h,t)=>{h.rotation.y=.5*Math.sin(t*.5);h.rotation.z=.04*Math.sin(t)}});
  const eg=new T.SphereGeometry(.075,20,14),em=new T.MeshBasicMaterial({color:new T.Color(1.9,1.25,.3)}),pm=new T.MeshBasicMaterial({color:0x050302});for(let i=0;i<(phone?12:20);i++){const e=new T.Group();for(const s of[-1,1]){e.add(mesh(eg,em,s*.12,0,0,false));const p=mesh(eg,pm,s*.12,0,.05,false);p.scale.set(.35,.75,.7);e.add(p)}weld(e);e.position.set((rnd(i+2)*2-1)*7,1.6+rnd(i+31)*6.4,-4.8+rnd(i+77)*1.6);const k=.7+rnd(i)*.9;e.scale.setScalar(k);g.add(e);g.ticks.push(t=>{const b=(t*.4+rnd(i+9)*9)%2.4;e.scale.y=k*(b<.09?.08:1)})}
  for(let i=0;i<9;i++){const m=new T.Group(),k=.6+rnd(i)*.7;m.add(lathe([[0,0],[.1,0],[.07,.2],[.08,.36],[0,.36]],M.wax,20),(()=>{const c=lathe([[0,.62],[.16,.58],[.28,.44],[.32,.3],[.1,.33],[0,.33]],M.lacquer,32);return c})());for(let q=0;q<7;q++){const a=q*2.4,r=.1+.022*q;m.add(mesh(new T.SphereGeometry(.03,10,8),M.wax,Math.cos(a)*r,.6-.75*r*r*2,Math.sin(a)*r,false))}weld(m);m.scale.setScalar(k);m.position.set(-6.6+i*1.65,.6,-.2-rnd(i+8)*2);g.add(m)}
  const l=lady(g,730,840,.78,-.6);const la=new T.Group();la.add(mesh(new T.CylinderGeometry(.13,.13,.05,6),M.brass,0,-.17,0),mesh(new T.ConeGeometry(.18,.16,6),M.brass,0,.24,0));for(let i=0;i<6;i++)la.add(mesh(new T.CylinderGeometry(.012,.012,.36,6),M.brass,.13*Math.cos(i*TAU/6),.01,.13*Math.sin(i*TAU/6)));const f=[];const c=candle(.1,f,.04,.6);c.position.y=-.15;la.add(c);la.position.set(.86,2.05,.12);l.add(la);g.ticks.push(...f)},
 /*5 sea*/g=>{nightCloth(g);g.floor=null;g.mood={key:1.7,keyC:0xdfe6ff,fill:.5,back:1.6};moon3(g,1180,190,.8,-7);hangStars(g,8,200);const h=water(g);[[-5.4,8,-6,1],[5.8,7.6,-5.4,.8],[-1.6,8.5,-6.6,.7]].forEach(([x,y,z,s],i)=>{const c=cotton(i*70);c.position.set(x,y,z);c.scale.setScalar(s);g.add(c);g.ticks.push(t=>c.position.x=x+.5*Math.sin(t*.12+i))});
  g.put(P(`M-1300 0${N(17,()=>'q40-60 80 0q40-60 80 0')}V260H-1300Z`,'#23478a')+P(`M-1300 38${N(17,()=>'q40-46 80 0q40-46 80 0')}`,'none','stroke="#f4ead2" stroke-width="9"')+P(`M-1260 92${N(16,()=>'q40-46 80 0q40-46 80 0')}`,'none','stroke="#9fb8e6" stroke-width="6"'),800,812,1,.95,{depth:12,tick:(h,t)=>h.position.x=.7*Math.sin(t*.7)});g.put(K.whale(),1100,660,.95,-4.2,{depth:90,tick:(o,t)=>{o.y0??=o.position.y;o.position.y=o.y0+.22*Math.sin(t*.9);o.rotation.z=.05*Math.sin(t*.9+1)}});
  const bo=new T.Group(),s=shoe(6);s.position.set(-3,-.55,0);bo.add(s);const mast=mesh(new T.CylinderGeometry(.05,.08,5.6,16),M.oak,1.1,3.1,0);bo.add(mast);const sm=new T.MeshStandardMaterial({color:0xf3e6c8,roughness:.9,side:T.DoubleSide,normalMap:M.velvetN,envMapIntensity:.3}),sg=grid(14,14,(u,v)=>[0,0,0]),sp=sg.attributes.position,sail=mesh(sg,sm,1.1,0,.08);bo.add(sail);const em=new T.Group();em.position.set(1.17,3.75,.72);bo.add(em);g.jobs.push(cut(P(star(70,8),C.verm),{scale:1,depth:4}).then(c=>em.add(c)));
  const yard=mesh(new T.CylinderGeometry(.04,.04,3.5,12),M.oak,1.1,5.5,0);yard.rotation.z=Math.PI/2;bo.add(yard);
  const ld=new T.Group();ld.position.set(-1.7,1.35,0);ld.scale.setScalar(.6);bo.add(ld);g.jobs.push(cut(K.lady(),{scale:.8}).then(c=>ld.add(c)));bo.position.set(-.5,1.2,-1.7);bo.rotation.y=-.28;g.add(bo);
  g.ticks.push(t=>{for(let i=0;i<=14;i++)for(let j=0;j<=14;j++){const u=i/14,v=j/14;sp.setXYZ(i*15+j,(u-.5)*3.3*(1-.06*Math.sin(v*3.1)),5.5-v*3.3,(.62+.06*Math.sin(t*2+u*3))*Math.sin(u*Math.PI)**.7*Math.sin(v*Math.PI*.92+.12))}sp.needsUpdate=true;sg.computeVertexNormals();bo.position.y=h(-.5,-1.7,t)+.42;bo.rotation.z=.05*Math.sin(t*1.5);bo.rotation.x=.03*Math.sin(t*1.1)})},
 /*6 moon*/g=>{nightCloth(g);g.floor=null;g.mood={key:1.9,keyC:0xffe9cc,back:1.4,fill:.5};hangStars(g,phone?12:20,620);moon3(g,930,350,2.35,-4.6);const q=new T.Group();const m=M.oak;for(const s of[-.45,.45]){const r=mesh(new T.CylinderGeometry(.06,.06,7,12),m,s,3.5,0);q.add(r)}for(let i=0;i<13;i++){const r=mesh(new T.CylinderGeometry(.045,.045,.95,10),m,0,.3+i*.52,0);r.rotation.z=Math.PI/2;q.add(r)}weld(q);q.position.set(-1.9,-.2,-1.2);q.rotation.set(-.32,0,-.13);g.add(q);
  lady(g,672,640,.66,-1.25,{tick:(h,t)=>{h.y0??=h.position.y;h.position.y=h.y0+.1*Math.sin(t*1.6);h.rotation.z=.05*Math.sin(t*3.2)}});
  [[-6.6,.5,-3,1.9],[-3.6,.2,-1.6,1.5],[-.4,.1,-.6,1.7],[2.8,.2,-1.5,1.9],[6.2,.4,-2.6,2],[-5.2,-.3,.4,1.5],[1.2,-.4,.7,1.4],[4.8,-.3,.6,1.6]].forEach(([x,y,z,s],i)=>{const c=cotton(i*50+7);c.position.set(x,y,z);c.scale.setScalar(s);g.add(c);g.ticks.push(t=>c.position.y=y+.07*Math.sin(t*.6+i))})},
 /*7 cave*/g=>{g.mood={key:.22,keyC:0xb7a4ff,fill:.15,back:.35,foot:.4,hemi:.16};g.lamp=1;caveSet(g);lady(g,1090,872,.64,-.8,{flip:1,tick:rock(.03,1.5)})},
 /*8 fists*/g=>{g.mood={key:1.3,keyC:0xffd2a0,fill:.4,back:.6};caveSet(g);g.put(K.chair(),970,880,.86,-1.3,{depth:70});lady(g,1100,880,.66,-.4,{flip:1,tick:bob(.1,7)})},
 /*9 invite*/g=>{g.mood={key:1.2,keyC:0xffd2a0,fill:.4,back:.6};caveSet(g);lady(g,1095,880,.66,-.6,{flip:1,tick:rock(.03,1.5)});g.put(K.letter(),975,715,.9,-.4,{depth:5,tick:rock(.08,2)});
  const tm=new T.MeshPhysicalMaterial({color:0xbfe4ff,roughness:.02,clearcoat:1,transparent:true,opacity:.75,envMapIntensity:3}),d=mesh(new T.SphereGeometry(.09,16,12),tm);d.userData.live=1;g.add(d);const p=g.at(925,508,-.9);g.ticks.push(t=>{const u=(t*.42)%1;d.position.set(p.x+.05,p.y-(u<.35?0:(u-.35)**2*6),p.z);d.scale.set(1,1.35,1).multiplyScalar(u<.35?u/.35:1)});
  for(let i=0;i<5;i++)g.put(P('M0 24Q-46-10-24-34Q-6-44 0-22Q6-44 24-34Q46-10 0 24Z',C.verm),980,500,.7,-1+i*.12,{depth:16,tick:(h,t)=>{h.y0??=h.position.y;const u=(t*.22+i/5)%1;h.position.y=h.y0+u*3;h.position.x=2+.45*Math.sin(t+i*2);h.rotation.y=t*1.3+i;h.scale.setScalar(.75*Math.sin(u*Math.PI)+.001)}})},
 /*10 flight*/g=>{nightCloth(g);g.floor=null;g.mood={key:1.9,keyC:0xe6e9ff,fill:.55,back:1.7};hangStars(g,10,380);moon3(g,1080,200,.9,-6.8);townSet(g,860,.42,-5.5);g.add(ground(M.snow,.4,-8,.95,-.5,70,.05));
  for(let i=0;i<9;i++){const c=cotton(i*31+3),z=-5+i*.75,s=.7+rnd(i)*.8,y=i%2?.3+rnd(i)*1.3:6.6+rnd(i)*1.6;c.scale.setScalar(s);c.position.set(0,y,z);g.add(c);g.ticks.push(t=>c.position.x=14-((t*(1.4+i*.28)+i*3.7)%28))}
  const h=drag(g,740,640,1.02,-1.6,{fly:1,tick:(h,t)=>{h.y0??=h.position.y;h.position.y=h.y0+.28*Math.sin(t*3.5);h.rotation.z=.07*Math.sin(t*3.5+1);h.rotation.y=-.18+.12*Math.sin(t*.7)}});const r=new T.Group();r.position.set(.16,-.05,-.28);r.scale.setScalar(.62);h.add(r);g.jobs.push(cut(K.lady(),{scale:.7}).then(c=>r.add(c)));
  g.jobs.push(cut(K.midnight(),{scale:.8,emit:1}).then(c=>{const q=new T.Group();q.add(c);q.position.set(.62,-.72,.12);q.scale.setScalar(.72);q.add(glow(0xffb040,3.2,.6));const l=lite(0xffa53c,1.4,6,1.4);l.position.z=.8;q.add(l);h.add(q)}))},
 /*11*/g=>clockSet(g,'ring'),
 /*12 ball*/g=>{g.cloth(B(0,0,1600,900,'url(#dBlue)','stroke="none"')+[130,1470].map(x=>P(`M${x-90} 640V260Q${x-90} 150 ${x} 90Q${x+90} 150 ${x+90} 260V640Z`,C.night)).join(''));g.floor=M.tile;g.mood={key:2.2,foot:1};
  const ga=new T.Group();ga.add(mesh(new T.BoxGeometry(8.4,.2,1.7),M.oak,0,0,0),mesh(new T.BoxGeometry(8.6,.14,.2),M.gold,0,1.36,.85),mesh(new T.BoxGeometry(8.6,.16,.2),M.gold,0,.02,.86));for(let i=0;i<22;i++){const b=lathe([[0,0],[.09,0],[.09,.08],[.04,.16],[.1,.42],[.04,.7],[.05,1],[.09,1.12],[.09,1.24],[0,1.24]],M.marble,20);b.position.set(-4.1+i*.39,.1,.85);ga.add(b)}weld(ga);ga.position.set(0,4.55,-5.4);g.add(ga);
  g.put(K.hareHorn(),640,330,1,-5,{flip:1,tick:rock(.09,5)});g.put(K.cat(),935,330,1,-5,{tick:rock(.07,4,1)});
  for(const x of[-5.4,5.4]){const p=pillar(.4,10,M.marble);p.position.set(x,0,-4.4);g.add(p)}
  for(const x of[-4.3,4.3]){const c=new T.Group(),r=mesh(new T.TorusGeometry(.95,.055,14,60),M.brass);r.rotation.x=Math.PI/2;c.add(r,mesh(new T.CylinderGeometry(.03,.03,3,8),M.brass,0,1.5,0),lathe([[0,-.35],[.1,-.25],[.2,0],[.1,.25],[0,.35]],M.brass,24));for(let i=0;i<8;i++){const a=i*TAU/8,k=candle(.26,g.ticks,.05,.75);k.position.set(.95*Math.cos(a),.03,.95*Math.sin(a));c.add(k);const s=mesh(new T.CylinderGeometry(.018,.018,.95,6),M.brass,.475*Math.cos(a),0,.475*Math.sin(a));s.rotation.set(0,-a,Math.PI/2);c.add(s)}const l=lite(0xffa04a,.9,9,1.4);l.position.y=.2;c.add(l);weld(c);c.position.set(x,7.3,-2.6);g.add(c);g.ticks.push(t=>{c.rotation.y=.2*Math.sin(t*.4+x);c.rotation.z=.02*Math.sin(t*.8)})}
  const tw=(cx,cz,ph,v)=>(h,t)=>{h.position.y=.02+.12*Math.abs(Math.sin(t*4.2+ph));h.rotation.y=.35*Math.sin(t*2.1+ph)+(Math.floor((t*.5+ph)%4)===2?TAU*((t*.5+ph)%1):0);h.rotation.z=.05*Math.sin(t*4.2+ph);h.position.x=cx+.4*Math.sin(t*1.05);h.position.z=cz+.35*Math.cos(t*1.05+ph)};
  lady(g,650,806,1.03,-2,{stand:1,tick:tw(-1.7,-1.9,0)});g.put(K.knight(),890,806,1.2,-2,{stand:1,depth:22,tick:tw(.75,-2.2,1.6)});const d=drag(g,1235,860,.86,-1.2,{flip:1,hat:1,tick:(h,t)=>{h.y0??=h.position.y;h.position.y=h.y0+.16*Math.abs(Math.sin(t*4.2));h.rotation.z=.05*Math.sin(t*2.1)}});
  const cf=points(160,.1,0xffffff,null,false);cf.material.size=.34;const a=cf.geometry.attributes.position,cc=cf.geometry.attributes.color,q=N2(160,i=>{const c=new T.Color([C.verm,C.leaf,'#ffffff',C.lapis][i%4]);cc.setXYZ(i,c.r,c.g,c.b);return[Math.random()*15-7.5,Math.random()*10,Math.random()*7-6,.4+Math.random()*.7]});g.add(cf);g.ticks.push(t=>{for(let i=0;i<160;i++)a.setXYZ(i,q[i][0]+.3*Math.sin(t*2+i),9.8-((t*q[i][3]+q[i][1])%9.8),q[i][2]);a.needsUpdate=true})},
 /*13 finale*/g=>{nightCloth(g);g.floor=null;g.mood={key:1.7,keyC:0xffe6c8,fill:.45,back:1.3};townSet(g,880,1,-5);g.add(ground(M.snow,.4,-4.5,.95,.02,81,.04));const d=drag(g,715,850,1.02,-1.7);fire(g,d,2.62,2.92,.3);
  g.put(K.hny(),800,185,1,-.9,{depth:18,scale:1.2,self:.55,tick:(h,t)=>{h.rotation.y=.1*Math.sin(t*.6)}});K.digits.forEach((s,i)=>{const x=800+(i-1.5)*168;g.put(s,x,345,.98,-1,{depth:20,self:.22,tick:(h,t)=>{h.y0??=h.position.y;const u=clamp((t-.7-i*.28)/.9),e=u<1?1-Math.pow(1-u,3)*Math.cos(u*5):1;h.position.y=h.y0+(1-e)*7;h.rotation.y=.22*Math.sin(t*.8+i)*u+(1-u)*2}});for(const s of[-.42,.42]){const p=g.at(x,345,-1),w=mesh(new T.CylinderGeometry(.008,.008,9,4),M.brass,p.x+s,p.y+5.3,-1.05,false);g.add(w)}});
  lady(g,1090,872,.5,-.8,{flip:1});g.put(K.snailHat(),800,893,.45,.3,{depth:60,tick:(h,t)=>h.position.x=-5+Math.min(t*.24,6)});let nx=.6;g.ticks.push((t,dt)=>{nx-=dt;if(nx<0){nx=.75+Math.random()*.8;const s=Math.random()<.5?-1:1;firework(s*(3+Math.random()*Math.min(4.5,W*.6)),4.6+Math.random()*3.8,-4.5-Math.random()*2.4);K.pop()}})}
];

/* ---------- post: bloom, then lens and film ---------- */
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGBAFormat,samples:tier===2?4:2});const comp=new T.EffectComposer(R,rt);comp.addPass(new T.RenderPass(S,cam));const bloom=new T.UnrealBloomPass(new T.Vector2(256,256),.34,.7,1.55);const bs=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>bs(w>>1,h>>1);comp.addPass(bloom);
const lens=new T.ShaderPass({uniforms:{tDiffuse:{value:null},px:{value:new T.Vector2()},t:{value:0},ex:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 px;uniform float t,ex;
vec3 aces(vec3 x){x*=ex*.56;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
void main(){vec2 c=v-.5;float r=dot(c,c);float b=smoothstep(.36,.52,abs(c.y+.01))*2.6+smoothstep(.2,.45,r)*1.6;vec3 s=vec3(0.);
if(b<.05){s=texture2D(tDiffuse,v).rgb;}else{float w=0.;for(int i=0;i<7;i++){float a=float(i)*2.39996,q=sqrt(float(i)/7.);s+=min(texture2D(tDiffuse,v+vec2(cos(a),sin(a))*q*b*px).rgb,vec3(6.));w+=1.;}s/=w;}
s.r=mix(s.r,texture2D(tDiffuse,v+c*.0016).r,.5);s.b=mix(s.b,texture2D(tDiffuse,v-c*.0016).b,.5);
s=aces(s);s=pow(s,vec3(1./2.2));s=mix(s,s*s*(3.-2.*s),.22);s*=1.-.62*smoothstep(.14,.62,r);s+=(h(v)-.5)*.028;gl_FragColor=vec4(s,1.);}`});
lens.renderToScreen=true;comp.addPass(lens);

/* ---------- running the show ---------- */
const sets=new Map();let cur=null,time=0,setT=0,dolly=0,ratio=1,mx=0,my=0,px=0,py=0;
const prep=(i,now)=>{if(!builders[i])return Promise.resolve();if(now)hurry++;const done=g=>{if(now)hurry--;return g};if(!sets.has(i)){const g=newSet();sets.set(i,g);g.ready=(now?Promise.resolve():turn(()=>{})).then(()=>builders[i](g)).then(()=>Promise.all(g.jobs)).then(()=>{weld(g,1);g.lites=[];g.traverse(o=>o.isLite&&g.lites.push(o));return g})}return sets.get(i).ready.then(done)};
const drop=i=>{const g=sets.get(i);if(!g)return;sets.delete(i);g.ready.then(()=>{const keep=new Set();for(const q of sets.values())q.traverse(o=>o.userData.asset&&keep.add(o.userData.asset));g.traverse(o=>{const a=o.userData.asset;if(a&&!keep.has(a)){a.geo.dispose();for(const m of[a.mat]){for(const k of['map','normalMap','roughnessMap','emissiveMap'])m[k]?.dispose();m.dispose()}for(const[k,p]of cache)p.then(v=>v===a&&cache.delete(k))}else if(o.geometry&&!a&&!o.geometry.userData.keep&&!o.isSprite&&!o.parent?.userData.asset)o.geometry.dispose()})})};
const badge=new T.Group();S.add(badge);{const g=newSet();badge.add(g);g.put(K.sunRays(),800,465,1,0,{tick:(h,t)=>h.rotation.z=t*.12});g.put(K.sunFace(),800,465,1,.16,{dome:1,tick:(h,t)=>h.rotation.y=.3*Math.sin(t*.6)});badge.ticks=g.ticks;badge.jobs=g.jobs}
const moods=m=>{key.intensity=m.key??2.1;key.color.set(m.keyC??0xffdcae);fill.intensity=m.fill??.35;back.intensity=m.back??.5;foot.k=m.foot??.8;hemi.intensity=m.hemi??.28};moods({key:2.3});
const place=()=>{const s=document.querySelector('#cover svg').getBoundingClientRect(),h=R.domElement.getBoundingClientRect();if(!h.height||!s.height)return;const nx=((s.left+s.width/2-h.left)/h.width-.5)*2,ny=-((s.top+s.height/2-h.top)/h.height-.5)*2,z=2.6,k=(D-z)/D;badge.position.set(nx*HALF*aspect*k,CY+ny*HALF*k,z);const u=s.height/h.height*HALF*2*k/3.3;badge.children[0].scale.setScalar(u);badge.children[0].position.y=-CY*u};
const size=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;aspect=w/h;cam.aspect=aspect;cam.updateProjectionMatrix();ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(w*h)));R.setPixelRatio(ratio);R.setSize(w,h,false);if(tier){comp.setPixelRatio(ratio);comp.setSize(w,h)}lens.uniforms.px.value.set(1/w,1/h);const n=Math.min(8,HALF*aspect*.9-.18);if(Math.abs(n-W)>.02||!house.children.length){W=n;buildHouse()}shapeDrapes(time);place()};
new ResizeObserver(size).observe(host);
host.addEventListener('pointermove',e=>{const b=host.getBoundingClientRect();mx=(e.clientX-b.left)/b.width*2-1;my=-((e.clientY-b.top)/b.height*2-1);seen=1});let seen=0;
const direct=()=>{tier=0;R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.62;comp.renderTarget1.dispose();comp.renderTarget2.dispose();S.traverse(o=>{for(const m of[].concat(o.material||[]))m.needsUpdate=true})};if(!tier)direct();
const lighter=ms=>{if(!tier&&budget<=.3e6){if(ms>130&&!window.__force3D){dead=1;K.giveUp?.()}return}if(tier&&(ms>55||budget<=.55e6)){budget=Math.min(budget,.6e6);direct()}else budget=Math.max(tier?.55e6:.3e6,budget*.68);size()};
const world=(x,y,z)=>{const b=host.getBoundingClientRect(),v=V3((x-b.left)/b.width*2-1,-((y-b.top)/b.height*2-1),.5).unproject(cam).sub(cam.position);return v.multiplyScalar((z-cam.position.z)/v.z).add(cam.position)};
let last=0,frames=0,dead=0,prevMs=1e9,stuck=0,seenN=0,seenMs=0,calmAt=0;
const frame=now=>{if(dead)return;requestAnimationFrame(frame);if(document.hidden||!host.clientWidth)return;let dt=Math.min(.05,(now-last)/1000);const raw=now-last;last=now;if(still&&frames>3&&!dirty)return;dirty=0;if(still)dt=.0001;time+=dt;setT+=dt;frames++;
 // watch real frame times once a scene has settled
 if(cur&&now>calmAt&&raw<1500){seenN++;seenMs+=raw;if(seenN>=45||seenMs>2600){const ms=seenMs/seenN;seenN=seenMs=0;if(ms>23){if(ms>prevMs*.9)stuck++;prevMs=ms;if(!(stuck&&ms<40))lighter(ms);if(dead)return;calmAt=now+500}}}
 if(still){open=openTo;vel=0}else{const f=(openTo-open)*15-vel*7.4;vel+=f*dt;open+=vel*dt;open=Math.min(1.02,Math.max(0,open))}
 for(const q of drapes)q.lag+=(open-q.lag)*Math.min(1,dt*4);if(Math.abs(vel)>.002||Math.abs(open-drapes[0].lag)>.003)shapeDrapes(time);
 dolly+=((openTo?1:0)-dolly)*Math.min(1,dt*.5);px+=((still?0:mx)-px)*Math.min(1,dt*2.6);py+=((still?0:my)-py)*Math.min(1,dt*2.6);
 cam.position.set(px*1.25+.12*Math.sin(time*.23),CY+py*.45+.05*Math.sin(time*.31),D+.9-1.25*dolly);cam.lookAt(px*.12,CY,-1.5);
 foot.intensity=(foot.k??.8)*.6*(1+.07*Math.sin(time*9)+.05*Math.sin(time*17.3));flames.forEach(f=>f(time));badge.visible=openTo===0&&!cur;badge.ticks.forEach(f=>f(time,dt));
 if(cur){cur.ticks.forEach(f=>f(still?6:setT,dt));if(cur.lamp){const v=seen?V3(mx,my,.5).unproject(cam).sub(cam.position):null;const p=v?v.multiplyScalar((.7-cam.position.z)/v.z).add(cam.position):V3(.1,2.6,.7);lamp.position.lerp(p,Math.min(1,dt*7+(still?1:0)));lamp.intensity=(seen?2.7:2.4)*(1+.06*Math.sin(time*13))}
  const want=cur.lamp?[lamp,...cur.lites]:cur.lites;slots.forEach((l,i)=>{const q=want[i];if(!q){l.intensity=0;return}if(q===lamp)l.position.copy(q.position);else q.getWorldPosition(l.position);l.color.copy(q.color);l.intensity=q.intensity;l.distance=q.distance;l.decay=q.decay})}else slots.forEach(l=>l.intensity=0);
 tickBursts(dt);if(frames%(tier===2?2:3)===0||dirty2>0){R.shadowMap.needsUpdate=true;dirty2--}if(hurry&&!cur?.busy&&open<.02&&frames%6)return;if(tier){lens.uniforms.t.value=time%7;comp.render(dt)}else R.render(S,cam)};let dirty2=3;let dirty=1;
const api={canvas:R.domElement,prep,stop(){dead=1;R.dispose();R.forceContextLoss?.();R.domElement.remove()},
 async show(i){const g=await prep(i,1);if(dead)return;if(cur)S.remove(cur);cur=g;S.add(g);setT=0;floor.visible=g.floor!==null;floor.material=g.floor||M.wood;moods(g.mood);for(const k of[...sets.keys()])if(k!==i&&k!==i+1&&k!==i-1)drop(k);dirty=1;
  dirty2=4;calmAt=performance.now()+1600;seenN=seenMs=0;R.compile(S,cam)},
 clear(){if(cur)S.remove(cur);cur=null;moods({key:2.3});dirty=1;place()},
 open(v){openTo=v?1:0;dirty=1},ring(n){cur?.ring?.(n);dirty=1},
 firework(x,y){if(x===undefined){firework((Math.random()*2-1)*W*.7,5+Math.random()*3)}else{const p=world(x,y,-3.5);firework(p.x,p.y,-3.5)}dirty=1},place,
 ready:Promise.all(badge.jobs)};
size();requestAnimationFrame(frame);return api};
