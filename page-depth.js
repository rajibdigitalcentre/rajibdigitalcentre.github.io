// Give touch, mouse and keyboard activation the same short depth cue.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = '.box, .btn, .main-btn, .gov-link, .tool-card, .hero .panel a, .role-picker button';
  let last;
  document.addEventListener('click', event => {
    if (reduced.matches || !Element.prototype.animate) return;
    const control = event.target.closest?.(selector);
    if (!control || !control.getClientRects().length || control.matches(':disabled')) return;
    last?.cancel();
    last = control.animate([
      {scale:'.976',rotate:'1 0 0 3deg'},
      {scale:'1.006',rotate:'1 0 0 -.7deg',offset:.68},
      {scale:'1',rotate:'1 0 0 0deg'}
    ],{duration:210,easing:'cubic-bezier(.22,.76,.24,1)'});
  },true);
  reduced.addEventListener('change',()=>last?.cancel());
})();
