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
    const defaults = {
      viewPrompt: "View prompt", hidePrompt: "Hide prompt", copyPrompt: "Copy prompt",
      viewCommands: "View commands", hideCommands: "Hide commands", copyCommands: "Copy commands",
      copied: "Copied", copiedStatus: "Copied to clipboard.",
      unavailable: "Copy unavailable. Select the text below and copy it manually.",
      unavailableHidden: "Copy unavailable. Open the preview to copy the text manually."
    };
    let supplied = {};
    try { supplied = JSON.parse(box.dataset.quickLabels || "{}"); } catch { /* Keep the English fallback. */ }
    const messages = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) =>
      [key, typeof supplied?.[key] === "string" && supplied[key].trim() ? supplied[key] : fallback]));

    function verticalVisibility(control) {
      const rect = control.getBoundingClientRect();
      let top = 0, bottom = window.innerHeight;
      for (let parent = control.parentElement; parent; parent = parent.parentElement) {
        if (parent === document.documentElement || parent === document.scrollingElement) continue;
        if (getComputedStyle(parent).overflowY === "visible") continue;
        const bounds = parent.getBoundingClientRect();
        top = Math.max(top, bounds.top + parent.clientTop);
        bottom = Math.min(bottom, bounds.top + parent.clientTop + parent.clientHeight);
      }
      return {
        visible: rect.bottom > top && rect.top < bottom && bottom > top,
        complete: rect.top >= top && rect.bottom <= bottom && rect.bottom > rect.top,
      };
    }

    function announce(message) {
      const focused = document.activeElement;
      const before = focused && focused !== document.body && focused !== document.documentElement
        ? verticalVisibility(focused) : null;
      status.textContent = message;
      // A translated status can displace the next control even with a closed
      // preview. Preserve its visible position without changing user focus.
      if (before?.visible) {
        const after = verticalVisibility(focused);
        if (!after.visible || (before.complete && !after.complete)) {
          focused.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
        }
      }
    }

    let generation = 0;
    let noun;
    let selectedOption;
    function expand(open) {
      preview.hidden = !open;
      view.setAttribute("aria-expanded", String(open));
      view.textContent = messages[(open ? "hide" : "view") + noun];
      if (!open) status.textContent = "";
    }

    function select(index) {
      const option = options[index];
      if (option === selectedOption) return;
      selectedOption = option;
      generation++;
      options.forEach(item => {
        item.setAttribute("aria-checked", String(item === option));
        item.tabIndex = item === option ? 0 : -1;
      });
      hints.forEach(hint => { hint.hidden = hint.dataset.hint !== option.dataset.source; });
      noun = option.dataset.kind === "prompt" ? "Prompt" : "Commands";
      label.textContent = messages["copy" + noun];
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
    view.addEventListener("click", () => {
      const opening = preview.hidden;
      if (!opening) {
        generation++;
        label.textContent = messages["copy" + noun];
      } else if (status.textContent === messages.unavailableHidden) {
        status.textContent = "";
      }
      expand(opening);
    });
    copy.hidden = typeof navigator.clipboard?.writeText !== "function";
    copy.addEventListener("click", async () => {
      const request = ++generation;
      const initialFocus = document.activeElement;
      label.textContent = messages["copy" + noun];
      status.textContent = "";
      try {
        await navigator.clipboard.writeText(preview.textContent);
        if (request !== generation) return;
        label.textContent = messages.copied;
        announce(messages.copiedStatus);
        setTimeout(() => {
          if (request === generation) label.textContent = messages["copy" + noun];
        }, 1800);
      } catch {
        if (request !== generation) return;
        const focused = document.activeElement;
        if (focused === copy || focused === initialFocus) expand(true);
        announce(messages[preview.hidden ? "unavailableHidden" : "unavailable"]);
        if (focused === copy) preview.focus();
      }
    });

    select(Math.max(0, options.findIndex(item => item.getAttribute("aria-checked") === "true")));
    box.hidden = false;
  }

  document.querySelectorAll("[data-quick-install]").forEach(mount);
})();
