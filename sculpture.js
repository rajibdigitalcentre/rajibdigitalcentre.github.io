// A tubular trefoil, rendered in perspective without a WebGL dependency.
(() => {
  const tau = Math.PI * 2;
  const rings = 84, sides = 9;
  const vertices = [], faces = [];
  function spine(t) {
    const radius = 1.48 + .55 * Math.cos(3*t);
    return [radius*Math.cos(2*t), radius*Math.sin(2*t), .72*Math.sin(3*t)];
  }
  function unit(v) { return v.map(n => n / Math.hypot(...v)); }
  function cross(a,b) {
    return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  }
  for (let i=0; i<rings; i++) {
    const t = tau*i/rings, center = spine(t), next = spine(t+.001);
    const tangent = unit(next.map((n,k) => n-center[k]));
    const normal = unit(cross(tangent,[0,0,1])), binormal = cross(tangent,normal);
    for (let j=0; j<sides; j++) {
      const a = tau*j/sides;
      vertices.push(center.map((n,k) => n+.29*(normal[k]*Math.cos(a)+binormal[k]*Math.sin(a))));
      const row = (i+1)%rings, col = (j+1)%sides;
      faces.push([i*sides+j,row*sides+j,row*sides+col,i*sides+col]);
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set(), scenes = new Map();
  let frame = 0;
  function paint(canvas, phase) {
    const ctx = scenes.get(canvas);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio || 1,1.5);
    const w = Math.round(width*density), h = Math.round(height*density);
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
    ctx.setTransform(density,0,0,density,0,0);
    ctx.clearRect(0,0,width,height);
    const yaw = -.28+phase*1.85, tilt = .57+phase*.64;
    const cy=Math.cos(yaw), sy=Math.sin(yaw), ct=Math.cos(tilt), st=Math.sin(tilt);
    const scale = Math.min(width*.20,height*.235);
    const points = vertices.map(([x,y,z]) => {
      const u=x*cy+z*sy, v=z*cy-x*sy;
      const depth=v*ct+y*st, vertical=y*ct-v*st;
      const k=scale*7/(7-depth);
      return [width*.5+u*k,height*.50+vertical*k,depth,u,vertical];
    });
    const ordered = faces.map(face => {
      const pts=face.map(i=>points[i]);
      return {pts,depth:pts.reduce((a,p)=>a+p[2],0)/4};
    }).sort((a,b)=>a.depth-b.depth);
    for (const {pts,depth} of ordered) {
      const [a,b,c]=pts;
      const n=unit(cross([b[3]-a[3],b[4]-a[4],b[2]-a[2]],[c[3]-a[3],c[4]-a[4],c[2]-a[2]]));
      const light=Math.abs(-.32*n[0]-.70*n[1]+.63*n[2]);
      const sheen=light**6;
      ctx.fillStyle='hsl('+(272+depth*13+sheen*26)+',78%,'+(27+light*29+sheen*32)+'%)';
      ctx.strokeStyle=ctx.fillStyle; ctx.lineWidth=.65;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);
      for(let i=1;i<4;i++)ctx.lineTo(pts[i][0],pts[i][1]);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
  }
  // Each section has its own camera movement. Sample its untransformed
  // viewport position so reversing a scroll retraces exactly the same pose.
  const sets = new Map();
  for (const [selector, kind, count] of [
    ['#services .head','sheets',5],
    ['#schemes .head','tunnel',8],
    ['#adminOverview .desk-tools','prism',6]
  ]) {
    const host = document.querySelector(selector);
    if (!host) continue;
    const stage = document.createElement('div');
    stage.className = 'depth-scene ' + kind;
    stage.setAttribute('aria-hidden','true');
    const model = document.createElement('div');
    model.className = 'depth-model';
    for (let i = 0; i < count; i++) {
      const layer = document.createElement('i');
      layer.style.setProperty('--i', i);
      model.append(layer);
    }
    stage.append(model);
    host.prepend(stage);
    sets.set(stage,kind);
  }
  function pose(stage, kind, phase) {
    const style = stage.firstElementChild.style;
    if (kind === 'sheets') {
      style.transform = 'rotateX('+(26+phase*24)+'deg) rotateY('+(-30+phase*58)+'deg) rotateZ(-13deg)';
      style.setProperty('--gap',(3+phase*11)+'px');
    } else if (kind === 'tunnel') {
      style.transform = 'translateZ('+(-48+phase*85)+'px) rotateY('+(-26+phase*48)+'deg) rotateZ('+(phase*62)+'deg)';
    } else {
      style.transform = 'rotateX('+(-18-phase*12)+'deg) rotateY('+(phase*122)+'deg)';
    }
  }
  const engine = window.rdcMotionEngine;
  const progress = new Map(), renderers = new Map();
  function track(element) {
    if (engine) engine.connect(element, value => { progress.set(element,value); queue(); });
    if (observer) observer.observe(element); else visible.add(element);
  }
  function draw() {
    frame=0;
    for (const canvas of visible) {
      const top=canvas.getBoundingClientRect().top;
      const phase=reduced.matches ? .32 : progress.get(canvas) ?? Math.max(0,Math.min(1,(innerHeight-top)/(innerHeight+canvas.clientHeight)));
      if (sets.has(canvas)) {
        pose(canvas, sets.get(canvas), phase);
        continue;
      }
      if (!renderers.has(canvas))
        renderers.set(canvas, engine?.makeSculpture(canvas.parentNode));
      const rendered = renderers.get(canvas)?.(phase);
      canvas.style.opacity = rendered ? 0 : 1;
      if (!rendered) paint(canvas,phase);
      canvas.parentNode.style.setProperty('--horizon', (phase*28).toFixed(1)+'px');
    }
  }
  function queue() { if (!frame && visible.size) frame=requestAnimationFrame(draw); }
  const observer=window.IntersectionObserver && new IntersectionObserver(entries=>{
    for(const e of entries) {
      if(e.isIntersecting)visible.add(e.target);
      else visible.delete(e.target);
    }
    queue();
  });
  for (const stage of sets.keys()) {
    track(stage);
  }
  for(const host of document.querySelectorAll('.desk-hero,.hero .panel,.login-brand')) {
    const stage=document.createElement('div'), canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)continue;
    stage.className='orbital-stage'; stage.setAttribute('aria-hidden','true');
    stage.append(canvas);host.prepend(stage); scenes.set(canvas,ctx);
    track(canvas);
  }
  addEventListener('scroll',()=>{if(!reduced.matches)queue();},{passive:true,capture:true});
  addEventListener('resize',queue);
  reduced.addEventListener('change',queue);
  queue();
})();
