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
