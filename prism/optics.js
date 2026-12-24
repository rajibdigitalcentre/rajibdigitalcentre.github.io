import * as T from "three";
import {mergeVertices} from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Radiant material. The light field is evaluated on the mesh, without an HDR download.
const vs=`
varying vec3 n,v,p;
varying float side;
void main(){
 vec4 w=modelViewMatrix*vec4(position,1.);
 n=normalize(normalMatrix*normal);
 p=position;
 v=-w.xyz;
 side=normal.z;
 gl_Position=projectionMatrix*w;
}`;
const fs=`
varying vec3 n,v,p;
varying float side;
uniform float tm;
uniform float light;
uniform float pearl;uniform sampler2D edge;
uniform vec3 accent;
const vec3 sky=vec3(.06,.68,1.);
const vec3 cobalt=vec3(.022,.18,1.);
const vec3 lilac=vec3(.53,.40,1.);
float band(float d,float w){d=abs(d)/w;return 1./(1.+d*d*d*d);}
float glow(float d,float w){d/=w;return 1./(1.+d*d);}
vec3 field(vec3 r,vec2 q){
 float a=r.x+.46*r.y-.17*r.z;
 float b=r.y-.48*r.x+.22*r.z;
 float c=r.z-.3*r.x;
 float f=.17*sin(tm*.73)+light;
 vec3 rgb=vec3(.008,.017,.08);
 rgb+=cobalt*(.13+glow(a-.48,.22)*.83);
 rgb+=vec3(.028,.09,.3)*max(0.,b+.3);
 rgb+=vec3(.24,.76,1.17)*glow(b-.52,.16)*.78;
 rgb+=vec3(.88,1.,1.)*(band(b-.61,.053)*1.9+band(b-.442,.012)*.8)*smoothstep(-.45,.25,-r.x);
 rgb+=vec3(.19,.4,1.)*glow(b+.38+f,.085)*1.25;
 rgb+=vec3(.96,1.,1.)*band(b+.37+f,.023)*1.8;
 rgb+=lilac*.85*glow(a+.44,.1);
 rgb+=sky*glow(a-.12+f,.073)*.68;
 rgb+=vec3(.7,1.,1.)*(band(a-.134+f,.023)*1.2+band(a-.072+f,.007)*.74);
 rgb+=vec3(.74,.86,1.)*(band(a+.72+.4*f,.085)*1.4+band(a+.58+.4*f,.016)*.9);
 rgb+=vec3(.46,.42,1.)*glow(c+.69,.076);
 rgb+=vec3(.98,.97,1.)*band(c-.39,.021);
 rgb+=sky*glow(c-.75,.07)*.72;
 rgb+=vec3(.08,.12,.55)*band(c+.045,.1);
 return rgb;
}
void main(){
 vec3 eye=normalize(v),N=normalize(n);
 float x=p.x,y=p.y,z=p.z,t=tm*.7;
 vec2 q=p.xy;
 float crest=x*.68+y-.2*sin(x*2.+t*.64)+.09*cos(y*3.-t*.6);
 if(pearl<.5){
  vec3 warp=vec3(.16*sin(3.*y+x+t*.67)+.22*x,.15*sin(x*3.2+y+t*.51)+.18*y,0.);
  N=normalize(N+warp*abs(side)*.68);
 }
 float ndv=abs(dot(eye,N));
 float rim=pow(1.-ndv,2.);
 vec3 R=reflect(-eye,N);
 vec3 A=field(R,q);
 vec3 tr=refract(-eye,N,.68);
 vec3 B=field(normalize(tr+vec3(-.26*y,.17*x,0.)+.38*N),q);
 float bevel=1.-abs(side);
 vec3 col;
 if(pearl>.5){
    col=vec3(.002,.011,.045)+A*(.06+rim*.69)+B*(.07+.12*rim);
    col+=sky*glow(ndv-.37,.078)*.35;
    col+=vec3(.63,.9,1.)*band(ndv-.21,.048)*.8;
    col+=vec3(.008,.037,.23)*(.7-N.y);
    col+=vec3(1.)*pow(max(0.,dot(N,normalize(vec3(-.43,.58,.77)))),115.)*2.;
    col+=accent*pow(max(0.,dot(N,normalize(vec3(.32,-.6,.71)))),23.)*.46;
 }else{
    float cy=crest-.21+.34*sin(t*.75)+light;
    float k=pow(clamp(.5-.44*crest,.0,1.),2.);
    float az=sin(3.*x-2.*y-.68*t)*.5+.5;
    vec3 dye=mix(vec3(.005,.05,.46),vec3(.005,.235,1.),az);
    dye=mix(dye,vec3(.02,.61,1.),smoothstep(.22,1.29,crest)*.92);
    dye+=vec3(.24,.056,.4)*k;
    float face=smoothstep(.78,1.,abs(side));
    col=dye*(.48+.27*az)*(.34+.66*face);
    col+=A*(.14+.63*rim+.28*bevel);
    col+=B*(.115+.25*rim+.09*(1.-face));
    col+=face*sky*(.35*glow(cy,.17)+.28*glow(cy-.65,.075));
    col+=face*vec3(.52,.86,1.)*glow(cy+.014,.016)*.26;
    col+=face*vec3(.2,.37,1.)*(.35*glow(cy+.14,.039)+.22*glow(cy-.11,.015));
    col+=mix(cobalt,sky,az)*glow(bevel-.075,.071)*.51;
    col+=vec3(.65,.92,1.)*band(bevel-.07,.012)*.58;
    col+=vec3(.087,.093,.65)*glow(z-.07,.075);
    col+=accent*glow(z+.074,.018)*.77;
    col+=vec3(.91,.92,1.)*band(z+.093,.0075)*.68;
    col+=lilac*band(z+.165,.022)*.54;
    col*=.89+.11*sin(crest*4.+.5*t);
    col+=vec3(.8,.89,1.)*pow(max(0.,dot(N,normalize(vec3(-.41,.36,.85)))),75.)*.95;
 }
 col+=vec3(.54,.93,1.)*pow(1.-ndv,5.)*.72;
 col+=vec3(.4,.65,1.)*pow(1.-ndv,11.)*.6;
 if(pearl<.5){
   // Parallel light bands trapped behind the domed front face.
   vec2 h=vec2(.44*p.x-.35*p.y+.29*R.x,.17*p.x+.56*p.y+.26*R.y);
   float flow=h.x+.19*sin(5.*h.y+.44*tm)+.3*h.y*h.y+light+.23;
   float drift=h.y-.32*cos(h.x*3.15+.4*tm)+.16*h.x+.06*sin(tm);
   float soft=glow(flow-.2,.15)*.8+glow(drift+.43,.10)*.55;
   vec3 enamel=vec3(.26,.62,1.15)*soft;
   enamel+=vec3(.52,.48,1.)*(glow(flow+.17,.042)+glow(drift+.24,.046))*.62;
   enamel+=sky*(glow(flow-.05,.063)+glow(drift-.48,.032))*.57;
   enamel+=vec3(.16,.53,1.)*(glow(flow-.43,.006)+glow(flow-.458,.014)+glow(drift-.23,.006))*.54;
   enamel+=vec3(.72,1.,1.)*(glow(flow-.21,.013)+glow(drift+.47,.011));
   enamel+=vec3(.59,.24,.96)*glow(flow-.25,.035)*.67;
   col=pow(max(col*vec3(.75,.81,.75),vec3(0.)),vec3(1.62,1.73,1.92));
   col=col*mix(.96,.32,smoothstep(.88,.97,abs(side)))+enamel*.51;
   col+=vec3(.5,.9,1.)*(band(bevel-.065,.024)*.6+pow(1.-ndv,10.)*.53);
   col+=vec3(.24,.25,.66)*glow(bevel-.215,.022);
   col+=vec3(.32,.76,1.)*pow(max(0.,dot(N,normalize(vec3(.62,.27,.69)))),50.)*.96;
   col+=vec3(.77,.96,1.)*band(z-.05,.007)*.6;
   float d=texture2D(edge,(p.xy+1.2)/2.4).r;
   float thick=smoothstep(.0,.055,d)*(1.-smoothstep(.09,.19,d));
   float glint=.62+.36*cos(p.y*9.+p.x*3.-tm*.71);
   col*=mix(1.,.6+.21*smoothstep(.15,.42,d),smoothstep(.90,.99,abs(side)));
   col*=vec3(.97,1.,1.08);
   float fres=band(d-.112,.011);
   float a=smoothstep(.86,.99,abs(side));
   col+=a*glint*(sky*glow(d-.05,.077)*.39+vec3(.52,.91,1.)*fres*.55);
   col+=a*glint*(vec3(.23,.07,.89)*glow(d-.145,.027));
   col+=a*vec3(.22,.68,1.)*band(d-.182,.005)*glint*.4;
   col+=vec3(.83,.45,.88)*glow(z+.082,.0063)*.9;
   col+=vec3(.91,.89,1.)*(band(bevel-.014,.0043)+band(bevel-.51,.05))*.48;
   col+=vec3(.73,.45,.81)*band(bevel-.79,.045)*.79;
 }
 col=pow(col,vec3(1.08));
 gl_FragColor=vec4(col,1.);
}`;
// Distance to the nearest polished edge, baked once and shared across frames.
function edgeMap(shape){
 const n=384,dist=new Uint8Array(n*n);dist.fill(255);
 const pts=shape.extractPoints(21).shape;
 let x0,y0;
 for(let j=0;j<=pts.length;j++){
  const pt=pts[j%pts.length],x1=(pt.x+1.2)*n/2.4,y1=(pt.y+1.2)*n/2.4;
  if(j){
   const l=Math.ceil(Math.hypot(x1-x0,y1-y0)*1.5);
   for(let i=0;i<l;i++){
    const t=i/l,x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);
    dist[y*n+x]=0
   }
  }x0=x1;y0=y1
 }
 for(let i=n+1;i<n*n-n;i++)dist[i]=Math.min(dist[i],dist[i-1]+3,dist[i-n]+3,dist[i-n+1]+4,dist[i-n-1]+4);
 for(let i=n*n-n-2;i>n;i--)dist[i]=Math.min(dist[i],dist[i+1]+3,dist[i+n]+3,dist[i+n-1]+4,dist[i+n+1]+4);
 for(let it=0;it<4;it++){const cp=dist.slice();for(let i=n+1;i<n*n-n;i++)dist[i]=Math.round((cp[i]*4+cp[i-n]+cp[i+n]+cp[i-1]+cp[i+1])/8)}
 const tex=new T.DataTexture(dist,n,n,T.RedFormat);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}
function makeMark(){
 // Normalized dimensions. The two free-standing strokes align to a single forward-slanted R.
 const full=new T.Shape();
 full.moveTo(-.86,.62);
 full.quadraticCurveTo(-.895,.62,-.884,.66);
 full.lineTo(-.793,.925);full.quadraticCurveTo(-.78,.963,-.73,.963);
 full.lineTo(.34,.963);
 full.bezierCurveTo(1.18,.963,1.12,-.038,.369,-.19);
 full.lineTo(.855,-.885);
 full.quadraticCurveTo(.887,-.93,.828,-.93);
 full.lineTo(.39,-.93);full.quadraticCurveTo(.35,-.93,.33,-.896);
 full.lineTo(-.086,-.185);full.quadraticCurveTo(-.106,-.15,-.092,-.1);
 full.lineTo(-.023,.097);full.quadraticCurveTo(-.011,.138,.038,.138);
 full.lineTo(.21,.138);
 full.bezierCurveTo(.56,.138,.674,.62,.282,.62);
 full.closePath();
 const stem=new T.Shape();
 stem.moveTo(-.494,.377);stem.quadraticCurveTo(-.48,.384,-.44,.384);
 stem.lineTo(-.217,.384);stem.quadraticCurveTo(-.168,.384,-.192,.314);
 stem.lineTo(-.616,-.884);stem.quadraticCurveTo(-.632,-.93,-.672,-.93);
 stem.lineTo(-.956,-.93);stem.quadraticCurveTo(-1.,-.93,-.98,-.88);
 stem.lineTo(-.53,.33);stem.quadraticCurveTo(-.51,.371,-.50,.374);stem.lineTo(-.494,.377);
 return [full,stem].map((shape,i)=>{
  let g=new T.ExtrudeGeometry(shape,{depth:.29,bevelEnabled:true,bevelThickness:.086,bevelSize:.057,bevelSegments:10,curveSegments:32,steps:2});
  g.translate(0,0,-.145);
  g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g,.0001);g.computeVertexNormals();g.edge=edgeMap(shape);return g
 })
}
export function make(canvas){
 const context=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'low-power'});
 if(!context)return;
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,30);
 camera.position.z=5.67;
 const root=new T.Group();scene.add(root);
 const time={value:0},light={value:0};
 function lens(pearl=0,accent=[.14,.81,1.1]){return new T.ShaderMaterial({uniforms:{edge:{value:null},tm:time,light,pearl:{value:pearl},accent:{value:new T.Vector3(...accent)}},vertexShader:vs,fragmentShader:fs});}

 const parts=makeMark().map(g=>{const face=lens();face.uniforms.edge={value:g.edge};const m=new T.Mesh(g,face);root.add(m);return m});
 const spheres=new T.SphereGeometry(1,40,32);
 const drops=[
 [-1.16,.78,.26,.132],[1.08,.91,-.13,.065],[1.25,-.15,.4,.159],[-.91,-.97,.42,.048],
 [.88,-1.15,-.31,.092],[-1.21,.52,.3,.042],[.97,.99,-.15,.034],[-1.03,-.04,.56,.061],
 [.13,1.23,-.58,.04],[1.31,-.36,.41,.031],[.04,-.72,.57,.036]
 ].map(([x,y,z,r],i)=>{
  const m=new T.Mesh(spheres,lens(1,i%2?[.27,.48,1.]:[.28,.76,1.]));m.scale.setScalar(r);scene.add(m);return {m,x,y,z}
 });
 function draw(t,px=0,py=0,angle=0,progress=1,scroll=0){
  time.value=t;light.value=px*.12;
  const intro=1-progress;
  root.rotation.set(-.285+Math.sin(t*.68)*.083+py*.275+intro*1.1+scroll*.5,-.415+Math.sin(.66*t)*.14+px*.43+angle+intro*1.8+scroll*1.05,.072+.042*Math.sin(t*.54)+intro*.43-scroll*.32);
  root.position.set(.04+px*.06,.02+Math.sin(1.3*t)*.049-py*.04,0);
  root.scale.setScalar(.94-.31*intro-.14*scroll);
  parts[0].position.set(intro*.84,intro*.57,0);parts[1].position.set(-intro*.82,-intro*.96,intro*.4);
  drops.forEach(({m,x,y,z},i)=>{
   const a=t*.7+i*1.9;
   m.position.set(x*(1+.03*Math.sin(a))+.037*Math.sin(a*1.46)+px*z*.18,y+.069*Math.cos(a*1.3)-py*z*.18,z+Math.sin(a*.74)*.11);
   m.position.multiplyScalar(.25+.75*progress);m.position.y+=scroll*(i%3-.7)*.62;
  });
  renderer.render(scene,camera)
 }
 return {draw,size:d=>renderer.setSize(d,d,false)}
}
