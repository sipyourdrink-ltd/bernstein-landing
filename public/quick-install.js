// Load with defer after the site has rendered the full installation guide.
(function () {
  "use strict";

  function mount(box) {
    const options = Array.from(box.querySelectorAll('[role="radio"][data-source]'));
    const hints = box.querySelectorAll("[data-hint]");
    const view = box.querySelector(".quick-view");
    const copy = box.querySelector(".quick-copy");
    const status = box.querySelector(".quick-status");
    const preview = box.querySelector("[data-quick-text]");
    if (!options.length || !view || !copy || !status || !preview) return;
    const label = copy.querySelector("[data-copy-label]") || copy;
    const payloads = options.map(item => document.getElementById(item.dataset.source)?.textContent.trim());
    if (payloads.some(value => !value)) return;

    let generation = 0;
    let noun;
    function expand(open) {
      preview.hidden = !open;
      view.setAttribute("aria-expanded", String(open));
      view.textContent = (open ? "Hide " : "View ") + noun;
      if (!open) status.textContent = "";
    }

    function select(index) {
      generation++;
      const option = options[index];
      options.forEach(item => {
        item.setAttribute("aria-checked", String(item === option));
        item.tabIndex = item === option ? 0 : -1;
      });
      hints.forEach(hint => { hint.hidden = hint.dataset.hint !== option.dataset.source; });
      noun = option.dataset.kind === "prompt" ? "prompt" : "commands";
      label.textContent = "Copy " + noun;
      preview.textContent = payloads[index];
      preview.scrollTop = 0;
      expand(false);
    }

    options.forEach((item, index) => {
      item.addEventListener("click", () => select(index));
      item.addEventListener("keydown", event => {
        const rtl = getComputedStyle(box).direction === "rtl";
        const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (index + step + options.length) % options.length;
        select(next);
        options[next].focus();
      });
    });
    view.addEventListener("click", () => expand(preview.hidden));
    copy.hidden = typeof navigator.clipboard?.writeText !== "function";
    copy.addEventListener("click", async () => {
      const request = ++generation;
      try {
        await navigator.clipboard.writeText(preview.textContent);
        if (request !== generation) return;
        status.textContent = "";
        label.textContent = "Copied";
        setTimeout(() => {
          if (request === generation) label.textContent = "Copy " + noun;
        }, 1800);
      } catch {
        if (request !== generation) return;
        label.textContent = "Copy " + noun;
        expand(true);
        status.textContent = "Copy unavailable. Select the text below and copy it manually.";
        preview.focus();
      }
    });

    select(Math.max(0, options.findIndex(item => item.getAttribute("aria-checked") === "true")));
    box.hidden = false;
  }

  document.querySelectorAll("[data-quick-install]").forEach(mount);
})();
