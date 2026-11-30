// All three libraries are served alongside the site on GitHub Pages.
(() => {
  const { THREE, gsap, ScrollTrigger, Lenis } = window;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  function connect(stage, render) {
    const progress = { value: 0 };
    const animation = gsap.to(progress, {
      value: 1, ease: 'none', paused: true,
      onUpdate: () => render(progress.value)
    });
    return ScrollTrigger.create({
      trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true,
      animation, invalidateOnRefresh: true
    });
  }

  let smooth, tick;
  function syncModal() {
    if (!smooth) return;
    if (document.querySelector('dialog[open], #modal.on')) smooth.stop();
    else if (smooth.isStopped) smooth.start();
  }
  function configureScroll() {
    if (smooth) {
      gsap.ticker.remove(tick);
      smooth.destroy();
      smooth = null;
    }
    if (!Lenis || preference.matches) return;
    smooth = new Lenis({
      lerp: .14, smoothWheel: true, syncTouch: false, autoRaf: false,
      prevent: node => node.matches?.('dialog, [role="dialog"], textarea, select, [data-lenis-prevent]')
    });
    smooth.on('scroll', ScrollTrigger.update);
    tick = seconds => smooth.raf(seconds * 1000);
    gsap.ticker.add(tick);
    syncModal();
  }
  configureScroll();
  preference.addEventListener('change', configureScroll);
  const overlays = new MutationObserver(syncModal);
  for (const overlay of document.querySelectorAll('dialog, #modal'))
    overlays.observe(overlay, {attributes:true, attributeFilter:['open','class']});

  // Refresh after a role switch, filter, or tab changes the document height.
  let refreshFrame;
  function refresh() {
    if (!refreshFrame) refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      ScrollTrigger.refresh();
    });
  }
  if (window.ResizeObserver) new ResizeObserver(refresh).observe(document.body);
  addEventListener('pageshow', refresh);

  function makeSculpture(stage) {
    if (!THREE) return null;
    const canvas = document.createElement('canvas');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
    } catch { return null; }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 30);
    const group = new THREE.Group();
    scene.add(group);
    const enamel = new THREE.MeshPhysicalMaterial({
      color:0xa56ada, metalness:.32, roughness:.24, clearcoat:1
    });
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.92,.23,112,12,2,3), enamel);
    group.add(knot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.77,.016,8,96),
      new THREE.MeshStandardMaterial({color:0xffd6be, emissive:0x784163}));
    rim.rotation.set(.94,.21,-.24);
    group.add(rim);
    scene.add(new THREE.HemisphereLight(0xfce7ff,0x45234e,1.9));
    for (const [color,power,x,y,z] of [[0xffe6ef,4,2,4,4],[0xb688ff,4,-3,1,-2],[0xffbd99,2,3,-2,2]]) {
      const light = new THREE.DirectionalLight(color,power);
      light.position.set(x,y,z);scene.add(light);
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    stage.append(canvas);
    let width, height;
    return phase => {
      if (renderer.getContext().isContextLost()) { canvas.hidden=true; return false; }
      const w=stage.clientWidth,h=stage.clientHeight;
      if (!w || !h) return false;
      if (width!==w || height!==h) {
        width=w;height=h;renderer.setSize(w,h,false);
        camera.aspect=w/h;camera.updateProjectionMatrix();
      }
      canvas.hidden=false;
      camera.position.set(.5-phase, .25-phase*.35, 6.9-phase*.9);
      camera.lookAt(0,0,0);
      group.rotation.set(.2+phase*.8,phase*Math.PI*1.5,-.33);
      rim.rotation.z=.3+phase;
      renderer.render(scene,camera);
      return true;
    };
  }
  window.rdcMotionEngine = {connect, makeSculpture};
})();
