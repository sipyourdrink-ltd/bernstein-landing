(() => {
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
