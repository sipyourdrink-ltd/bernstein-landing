// Localized adapter for the English QuickInstall markup. No network or persistent state.
(() => {
  'use strict';
  for (const root of document.querySelectorAll('[data-home-install]')) {
    if (root.dataset.homeInstallMounted) continue;
    const box = root.querySelector('[data-quick-install]');
    const options = [...(box?.querySelectorAll('[role="radio"][data-source]') || [])];
    const preview = box?.querySelector('[data-quick-text]');
    const view = box?.querySelector('.quick-view');
    const status = box?.querySelector('[data-copy-status]');
    const hints = box?.querySelectorAll('[data-hint]');
    const buttons = [...(box?.querySelectorAll('[data-copy]') || [])];
    let messages;
    try { messages = JSON.parse(root.dataset.homeInstallLabels); } catch { continue; }
    const payloads = options.map(option => root.querySelector('#' + option.dataset.source)?.textContent);
    if (!box || !preview || !view || !status || !options.length || payloads.some(value => !value) || !messages || typeof messages !== 'object' ||
        !['viewPrompt', 'hidePrompt', 'copied', 'unavailable'].every(key => typeof messages[key] === 'string' && messages[key])) continue;
    const unavailableHidden = typeof messages.unavailableHidden === 'string' && messages.unavailableHidden
      ? messages.unavailableHidden : messages.unavailable;
    root.dataset.homeInstallMounted = 'true';
    let generation = 0;
    let selectedOption;

    function label(button, copied = false) {
      button.querySelector('[data-copy-label]').textContent = copied ? messages.copied : button.dataset.idleLabel;
      button.setAttribute('aria-label', copied ? messages.copied : button.dataset.idleAria);
      button.querySelectorAll('[data-copy-symbol]').forEach(symbol => {
        symbol.toggleAttribute('hidden', symbol.dataset.copySymbol !== (copied ? 'check' : 'copy'));
      });
    }
    function expand(open) {
      preview.hidden = !open;
      view.setAttribute('aria-expanded', String(open));
      view.textContent = messages[open ? 'hidePrompt' : 'viewPrompt'];
    }
    function showStatus(message) {
      const focused = document.activeElement;
      const before = focused?.getBoundingClientRect();
      status.textContent = message;
      // Keep a later keyboard target in view if the status line pushes it offscreen.
      if (!before || before.bottom <= 0 || before.top >= innerHeight) return;
      const after = focused.getBoundingClientRect();
      const wasFullyVisible = before.top >= 0 && before.bottom <= innerHeight;
      const isClipped = after.top < 0 || after.bottom > innerHeight;
      if (after.bottom <= 0 || after.top >= innerHeight || (wasFullyVisible && isClipped)) {
        focused.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    }
    function resetFeedback() {
      buttons.forEach(button => label(button));
      showStatus('');
    }
    function select(index) {
      const selected = options[index];
      if (selected === selectedOption) return;
      selectedOption = selected;
      generation++;
      options.forEach(option => {
        option.setAttribute('aria-checked', String(option === selected));
        option.tabIndex = option === selected ? 0 : -1;
      });
      hints.forEach(hint => { hint.hidden = hint.dataset.hint !== selected.dataset.source; });
      preview.textContent = payloads[index];
      preview.scrollTop = 0;
      resetFeedback();
      expand(false);
    }
    function selectText(target) {
      target.focus();
      window.getSelection()?.selectAllChildren(target);
    }
    options.forEach((option, index) => {
      option.addEventListener('click', () => select(index));
      option.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const rtl = getComputedStyle(box).direction === 'rtl';
        const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 :
          step ? (index + step + options.length) % options.length : undefined;
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        options[next].focus();
      });
    });
    view.addEventListener('click', () => {
      const opening = preview.hidden;
      if (!opening) {
        generation++;
        resetFeedback();
      } else if (status.textContent === unavailableHidden) {
        showStatus('');
      }
      expand(opening);
    });
    for (const button of buttons) {
      // Match the shared installer: command fallback stays available; prompt has a manual preview.
      button.hidden = button.classList.contains('quick-copy') && typeof navigator.clipboard?.writeText !== 'function';
      let latestRequest;
      button.addEventListener('click', async () => {
        const target = root.querySelector('#' + button.dataset.copy);
        if (!target) return;
        const request = ++generation;
        latestRequest = request;
        const initialFocus = document.activeElement;
        button.setAttribute('aria-busy', 'true');
        resetFeedback();
        try {
          await navigator.clipboard.writeText(target.textContent);
          if (request !== generation) return;
          label(button, true);
          showStatus(messages.copied);
          setTimeout(() => {
            if (request === generation) { label(button); showStatus(''); }
          }, 1800);
        } catch {
          if (request !== generation) return;
          const focused = document.activeElement;
          if (target === preview && (focused === button || focused === initialFocus)) expand(true);
          showStatus(target === preview && preview.hidden ? unavailableHidden : messages.unavailable);
          if (focused === button) selectText(target);
        } finally {
          if (request === latestRequest) button.removeAttribute('aria-busy');
        }
      });
    }
    select(Math.max(0, options.findIndex(option => option.getAttribute('aria-checked') === 'true')));
    box.hidden = false;
  }
})();
