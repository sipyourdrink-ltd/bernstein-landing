(() => {
  function setupRunningPlate() {
    const plate = document.querySelector('#how .v2-rail-run');
    const button = document.querySelector('#how [data-run-toggle]');
    const rail = document.querySelector('#how .v2-rail-pipe');
    const scene = plate?.querySelector('.v2-rail-scene');
    const svg = scene?.querySelector('svg[data-run-frame]');
    const print = scene?.querySelector('[data-run-print]');
    if (!plate || !button || !rail || !scene || !svg || !print) return;
    let poses;
    try { poses = JSON.parse(scene.dataset.runPoses); } catch { return; }
    if (!poses || typeof poses !== 'object') return;
    const numeric = (values, count) => Array.isArray(values) && values.length === count && values.every(Number.isFinite);
    if (![poses.alice, poses.queen].every(rows => Array.isArray(rows) && rows.length === 10 && rows.every(row => numeric(row, 4)))
      || !numeric(poses.swings, 10) || !numeric(poses.lifts, 5) || !numeric(poses.tilts, 5)) return;

    const parts = Object.fromEntries(['body', 'alice', 'alice-legs', 'queen', 'queen-legs', 'sleeve', 'fist', 'belt']
      .map(name => [name, scene.querySelector(`[data-run-${name}]`)]));
    const legs = ['alice-far', 'alice-near', 'queen-far', 'queen-near'].map(name => {
      const root = scene.querySelector(`[data-run-leg="${name}"]`);
      return { name, root, shin: root?.querySelector('[data-run-shin]'), shoe: root?.querySelector('[data-run-shoe]') };
    });
    if (Object.values(parts).some(part => !part) || legs.some(leg => !leg.root || !leg.shin || !leg.shoe)) return;

    const label = button.querySelector('[data-run-label]');
    const icon = button.querySelector('[data-run-icon]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const frameMs = 1000 / 12;
    let ready = false;
    let mounted = false;
    let visible = false;
    let loop = false;
    let timer;
    let lastMove = -Infinity;

    function draw(frame) {
      const step = frame % 5;
      const lift = poses.lifts[step];
      const tilt = poses.tilts[step];
      const swing = poses.swings[frame];
      parts.belt.setAttribute('patternTransform', `translate(${180 - frame * 18} 835) rotate(1.45) skewX(-55)`);
      parts.body.setAttribute('transform', `translate(0 ${lift})`);
      parts.alice.setAttribute('transform', `rotate(${tilt} 743 451)`);
      parts['alice-legs'].setAttribute('transform', `rotate(${-tilt} 743 451) translate(0 ${-lift})`);
      parts.queen.setAttribute('transform', `rotate(${-tilt * 0.6} 743 451)`);
      parts['queen-legs'].setAttribute('transform', `rotate(${tilt * 0.6} 743 451) translate(0 ${-lift})`);
      parts.sleeve.setAttribute('transform', `rotate(${-swing * 0.83} 432 428)`);
      parts.fist.setAttribute('transform', `rotate(${swing} 1148 402)`);
      for (const leg of legs) {
        const royal = leg.name.startsWith('queen');
        const index = leg.name.endsWith('far') ? (frame + 5) % 10 : frame;
        const [x, y, shin, shoe] = (royal ? poses.queen : poses.alice)[index];
        leg.root.setAttribute('transform', `translate(${x} ${y}) scale(${royal ? 1.15 : 1})`);
        leg.shin.setAttribute('transform', `rotate(${shin})`);
        leg.shoe.setAttribute('transform', `rotate(${shoe})`);
      }
      svg.dataset.runFrame = String(frame);
      plate.dataset.frame = String(frame);
    }

    function pause() {
      window.clearInterval(timer);
      timer = undefined;
      draw(0);
      plate.removeAttribute('data-frame');
      plate.dataset.runRunning = 'false';
    }

    function syncControl() {
      button.disabled = !ready;
      button.setAttribute('aria-pressed', String(loop));
      button.setAttribute('aria-label', loop ? button.dataset.runStopLabel : button.dataset.runPlayLabel);
      button.title = loop ? button.dataset.runStopLabel + ' (Esc)' : button.dataset.runPlayLabel;
      if (label) label.textContent = loop ? button.dataset.runStopText : button.dataset.runPlayText;
      if (icon) icon.setAttribute('d', loop ? 'M2 2h8v8H2z' : 'M2 1l9 5-9 5z');
      plate.dataset.runReady = String(ready);
      plate.dataset.runMotion = reduced.matches ? 'reduce' : 'allow';
    }

    function stop() {
      loop = false;
      syncControl();
      pause();
    }

    function run() {
      if (timer !== undefined || !visible || document.hidden || !ready) return;
      let frame = 0;
      draw(frame);
      plate.dataset.runRunning = 'true';
      timer = window.setInterval(() => {
        frame = (frame + 1) % 10;
        if (!frame && !loop && performance.now() - lastMove > 2 * frameMs) pause();
        else draw(frame);
      }, frameMs);
    }

    function syncVisibility() {
      if (!visible || document.hidden) pause();
      else if (loop) run();
    }

    function mount() {
      if (mounted) return;
      mounted = true;
      print.addEventListener('load', () => {
        ready = true;
        scene.hidden = false;
        syncControl();
        syncVisibility();
      }, { once: true });
      print.addEventListener('error', () => { ready = false; stop(); }, { once: true });
      print.setAttribute('href', print.dataset.runHref);
    }

    button.hidden = false;
    syncControl();
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) mount();
        syncVisibility();
      });
      observer.observe(plate);
    } else {
      visible = true;
      mount();
    }
    document.addEventListener('visibilitychange', syncVisibility);
    reduced.addEventListener('change', stop);
    rail.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || event.buttons || reduced.matches || loop) return;
      lastMove = performance.now();
      run();
    });
    button.addEventListener('click', () => {
      if (loop) return stop();
      loop = true;
      syncControl();
      run();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) stop();
    });
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', syncVisibility);
  }

  setupRunningPlate();
  const back = document.querySelector('[data-back-to-top]');
  if (back) {
    const update = () => {
      const visible = window.scrollY > 500;
      back.classList.toggle('back-to-top-visible', visible);
      back.setAttribute('aria-hidden', String(!visible));
      back.tabIndex = visible ? 0 : -1;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    back.addEventListener('click', event => {
      event.preventDefault();
      document.querySelector('main')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  }

  const dialog = document.querySelector('[data-gallery-dialog]');
  const stage = dialog?.querySelector('[data-gallery-stage]');
  const zoom = dialog?.querySelector('[data-gallery-zoom]');
  const image = dialog?.querySelector('[data-dialog-image]');
  if (!dialog || !stage || !zoom || !image || typeof dialog.showModal !== 'function') return;
  const shots = [...document.querySelectorAll('[data-gallery-shot]')];
  let zoomed = false;

  function setZoom(value) {
    zoomed = value;
    stage.dataset.zoomed = String(value);
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
    zoom.setAttribute('aria-pressed', String(value));
    zoom.setAttribute('aria-label', value ? zoom.dataset.fitLabel : zoom.dataset.zoomLabel);
    zoom.textContent = value ? zoom.dataset.fitText : zoom.dataset.zoomText;
  }

  function refresh() {
    setZoom(false);
    const index = shots.findIndex(shot => image.src.includes('/' + shot.dataset.shotSlug + '-'));
    if (index < 0) return;
    const title = dialog.querySelector('[data-dialog-title]');
    const count = dialog.querySelector('[data-dialog-count]');
    if (title) title.textContent = shots[index].dataset.shotTitle;
    if (count) count.textContent = (index + 1) + ' / ' + shots.length;
  }

  zoom.hidden = false;
  zoom.addEventListener('click', () => setZoom(!zoomed));
  stage.addEventListener('dblclick', () => setZoom(!zoomed));
  stage.addEventListener('keydown', event => {
    // Keep native panning when focus is in the enlarged screenshot. The
    // existing dialog handler continues to navigate shots in fit mode.
    if (zoomed && event.target === stage && ['ArrowLeft', 'ArrowRight'].includes(event.key)) event.stopPropagation();
  });
  // Enlarged screenshots pan natively; the existing fit-mode swipe handler
  // on the dialog must not interpret the same gesture as a new screenshot.
  for (const name of ['touchstart', 'touchend']) stage.addEventListener(name, event => {
    if (zoomed) event.stopPropagation();
  }, { passive: true });
  new MutationObserver(refresh).observe(image, { attributes: true, attributeFilter: ['src'] });
  dialog.addEventListener('close', () => setZoom(false));
})();
