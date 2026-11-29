(() => {
  const finder = document.querySelector("#finder");
  const input = document.querySelector("#finderInput");
  const list = document.querySelector("#finderList");
  const trigger = document.querySelector("#quickFind");
  const cards = [...document.querySelectorAll("#serviceGrid .box, #schemeGrid .box")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const entries = cards.map(card => ({
    name: card.querySelector("h3").textContent.trim(),
    kind: card.hasAttribute("data-c") ? "Scheme" : "Service",
    card
  }));

  function render() {
    const words = input.value.toLowerCase().trim().split(/\s+/);
    const matches = entries.filter(entry => words.every(word =>
      (entry.name + " " + entry.kind + " " + entry.card.textContent).toLowerCase().includes(word)
    ));
    list.replaceChildren();
    for (const entry of matches) {
      const option = document.createElement("button");
      const kind = document.createElement("small");
      kind.textContent = entry.kind;
      option.type = "button";
      option.append(entry.name, kind);
      option.addEventListener("click", () => {
        finder.close();
        entry.card.click();
        document.querySelector("#dlg input, #dlg textarea, #dlg button")?.focus();
      });
      list.append(option);
    }
    document.querySelector("#finderCount").textContent = matches.length
      ? matches.length + (matches.length === 1 ? " result" : " results")
      : "No matches. Try a different service name.";
  }

  function openFinder() {
    if (document.body.dataset.workspace !== "customer" ||
        document.querySelector("dialog[open], #modal.on")) return;
    input.value = "";
    render();
    finder.showModal();
    input.focus();
  }
  trigger.addEventListener("click", openFinder);
  document.querySelector("#finderClose").addEventListener("click", () => finder.close());
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      list.firstElementChild?.focus();
    } else if (event.key === "Enter") list.firstElementChild?.click();
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" &&
        document.body.dataset.workspace === "customer") {
      event.preventDefault();
      if (finder.open) finder.close();
      else openFinder();
    }
  });

  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const revealStyles = {
    heading: [{ clipPath: "inset(0 0 100% 0)", transform: "translateY(9px)" }, { clipPath: "inset(0)", transform: "none" }],
    bar: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
    service: [{ opacity: .52, transform: "perspective(850px) translate3d(0,26px,-65px) rotateX(22deg)" }, { opacity: 1, transform: "none" }],
    scheme: [{ opacity: .55, transform: "perspective(850px) translateZ(-48px) rotateY(-23deg)" }, { opacity: 1, transform: "none" }],
    contact: [{ opacity: .58, transform: "translateY(10px) scale(.988)" }, { opacity: 1, transform: "none" }],
    wipe: [{ opacity: .6, clipPath: "inset(0 65% 0 0 round 16px)" }, { opacity: 1, clipPath: "inset(0 round 16px)" }],
    push: [{ opacity: .55, transform: "translateX(-18px)" }, { opacity: 1, transform: "none" }],
    zoom: [{ opacity: .65, transform: "perspective(900px) translateZ(-110px) rotateY(12deg)" }, { opacity: 1, transform: "none" }],
    desk: [{ opacity: .62, transform: "perspective(900px) translateZ(-55px) rotateX(-14deg)" }, { opacity: 1, transform: "none" }]
  };
  const active = new Set();
  const animations = new Map();
  const targets = new Set();
  const print = matchMedia("print");
  let frame = 0;

  function release(element) {
    animations.get(element)?.cancel();
    animations.delete(element);
    active.delete(element);
  }

  function update() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    const rows = new Map();
    const samples = [];
    for (const element of active) {
      const rect = element.getBoundingClientRect();
      if (!rect.height) continue;
      // Subtract our small vertical translation to keep progress stable at rest.
      const transform = getComputedStyle(element).transform;
      const dy = animations.has(element) && transform !== "none"
        ? new DOMMatrixReadOnly(transform).m42 : 0;
      const top = rect.top - dy;
      const row = element.parentElement;
      const isCard = ["service", "scheme"].includes(element.dataset.reveal);
      const offset = isCard && rows.get(row)?.top === element.offsetTop
        ? Math.min(rows.get(row).offset + 18, 72) : 0;
      rows.set(row, {top: element.offsetTop, offset});
      const travel = Math.min(220, height * 0.32);
      const distance = Math.max(0, document.documentElement.scrollHeight - height - scrollY);
      const available = Math.max(1, Math.min(travel, height - top + distance - offset));
      samples.push([element, element.contains(document.activeElement) ? 1 :
        Math.max(0, Math.min(1, (height - top - offset) / available))]);
    }
    for (const [element, progress] of samples) {
      if (progress >= 1) {
        release(element);
        observer.unobserve(element);
        targets.delete(element);
        continue;
      }
      let animation = animations.get(element);
      if (!animation) {
        animation = element.animate(revealStyles[element.dataset.reveal], {
          duration: 1000, easing: "ease-out", fill: "both"
        });
        animation.id = "rdc-scroll-reveal";
        animation.pause();
        animations.set(element, animation);
      }
      animation.currentTime = progress * 1000;
    }
  }
  function schedule() {
    if (active.size && !frame) frame = requestAnimationFrame(update);
  }
  const observer = new IntersectionObserver(records => {
    if (reduce.matches || print.matches) return;
    for (const record of records) {
      if (record.isIntersecting) active.add(record.target);
      else release(record.target);
    }
    schedule();
  }, { rootMargin: "80px 0px" });
  function sync() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    for (const element of active) release(element);
    if (!reduce.matches && !print.matches)
      for (const element of targets) observer.observe(element);
  }
  addEventListener("scroll", schedule, {capture: true, passive: true});
  addEventListener("resize", schedule);
  document.addEventListener("focusin", schedule);
  reduce.addEventListener("change", sync);
  print.addEventListener("change", sync);
  const revealTargets = {
    heading: ".head h2, .head p",
    bar: ".desk-rate-track, .report-stack",
    service: "#serviceGrid .box",
    scheme: "#schemeGrid .box",
    contact: "#contact .cbox",
    desk: ".desk-hero, .desk-recent, #adminAnalytics .metric",
    wipe: ".desk-calendar, .desk-tools, #contact .head h2",
    push: ".desk-totals, #recentRequests h2, #customerProgress .customer-progress-copy",
    zoom: ".desk-completion, #adminAnalytics .report-card, #adminPortals .gov-link, #customerProgress .progress-dial"
  };
  for (const [style, selector] of Object.entries(revealTargets)) {
    for (const element of document.querySelectorAll(selector)) {
      element.dataset.reveal = style;
      targets.add(element);
    }
  }
  sync();
})();

for (const nav of document.querySelectorAll("#adminNavigation, #customerTabs")) {
  const marker = document.createElement("span");
  marker.className = "rdc-tab-marker";
  marker.setAttribute("aria-hidden","true");
  nav.append(marker);
  function position() {
    const active = nav.querySelector('[aria-pressed="true"], [aria-current="page"]');
    if (!active || !active.offsetWidth) return;
    const box = active.getBoundingClientRect();
    const parent = nav.getBoundingClientRect();
    marker.style.transform = "translate(" + (box.left-parent.left+box.width/2-9) + "px," + (box.bottom-parent.top-4) + "px)";
  }
  new MutationObserver(position).observe(nav,{subtree:true,attributes:true,attributeFilter:["aria-pressed","aria-current","hidden"]});
  if (window.ResizeObserver) new ResizeObserver(position).observe(nav);
  position();
}

document.getElementById("modal").addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const controls = [...event.currentTarget.querySelectorAll("button,input,select,textarea,a[href]")]
    .filter(el => !el.disabled && el.getClientRects().length);
  const first = controls[0], last = controls[controls.length-1];
  if (first && ((event.shiftKey && document.activeElement === first) ||
      (!event.shiftKey && document.activeElement === last))) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
