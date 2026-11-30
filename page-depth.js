// Keep native document coordinates for links, focus, scroll restoration and print.
(() => {
  const media = matchMedia('screen and (prefers-reduced-motion: no-preference)');
  const selectors = [
    '.login-brand', '.login-layout .container', '#top > .hero > .wrap', '#recentRequests',
    '#top > section > .wrap', '#myRequests > .wrap', '#adminOverview .desk-card',
    '#adminPanels > :not(#adminOverview)', 'body > footer',
    '#studio .workspace > .panel', '#hub #catalog', '#hub #work'
  ];
  const chapters = [...document.querySelectorAll(selectors.join(','))];
  const atmosphere = document.createElement('div');
  atmosphere.className = 'rdc-atmosphere';
  atmosphere.setAttribute('aria-hidden','true');
  atmosphere.innerHTML = '<i></i><i></i><b></b>';
  document.body.append(atmosphere);
  const active = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) active.add(entry.target);
      else active.delete(entry.target);
    }
    queue();
  }, {rootMargin:'12% 0px'});
  let frame = 0;
  function render() {
    frame = 0;
    if (!media.matches) return;
    const h = document.documentElement.clientHeight;
    const distance = document.documentElement.scrollHeight - h;
    const progress = distance > 0 ? Math.min(1, Math.max(0,scrollY / distance)) : 0;
    const lightweight = innerWidth < 700;
    // Use layout bounds. The CSS perspective is applied to the contents
    // through individual transforms; a central reading zone stays level.
    const samples = Array.from(active, el => {
      let top = -scrollY;
      for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
      const bounds = {top, bottom:top + el.offsetHeight};
      const entering = Math.max(0,(bounds.top - h*.55)/(h*.50));
      const exiting = Math.max(0,(h*.28 - bounds.bottom)/(h*.36));
      return [el, Math.min(1,entering)-Math.min(1,exiting)];
    });
    atmosphere.style.setProperty('--travel', progress);
    atmosphere.style.setProperty('--hue', (279+progress*45)+'deg');
    atmosphere.style.setProperty('--orbit', (progress*135-45)+'deg');
    for (const [el,phase] of samples) {
      el.style.setProperty('--pitch', (phase*(lightweight?7:13)).toFixed(2)+'deg');
      el.style.setProperty('--recede', (1-Math.abs(phase)*(lightweight?.045:.085)).toFixed(4));
      el.style.setProperty('--lift', (phase*(lightweight?16:30)).toFixed(2)+'px');
    }
  }
  function queue() {
    if (media.matches && !frame) frame=requestAnimationFrame(render);
  }
  function configure() {
    observer.disconnect();active.clear();
    document.body.classList.toggle('has-page-depth', media.matches);
    chapters.forEach((element,index) => {
      element.dataset.depthSide = index%2 ? 'left' : 'right';
      if (media.matches) observer.observe(element);
    });
    queue();
  }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  addEventListener('pageshow',queue);
  if (window.ResizeObserver) new ResizeObserver(queue).observe(document.body);
  media.addEventListener('change',configure);
  configure();
})();
