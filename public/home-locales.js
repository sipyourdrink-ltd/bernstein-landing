(() => {
  const header = document.querySelector('body > header');
  function syncHeader() {
    const scrolled = window.scrollY > 8;
    header.classList.toggle('nav-top', !scrolled);
    header.classList.toggle('nav-scrolled', scrolled);
  }
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  fetch('/api/stats')
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!Number.isSafeInteger(data?.stars) || data.stars <= 0) return;
      for (const node of document.querySelectorAll('[data-stars]')) {
        node.textContent = data.stars.toLocaleString('en-US');
      }
    }).catch(() => { /* Keep the value rendered at build time. */ });

  const questions = document.querySelector('[data-questions]');
  const input = document.getElementById('home-question');
  if (questions && input) {
    questions.hidden = false;
    for (const button of questions.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        input.value = button.textContent;
        input.focus();
      });
    }
  }

  const notice = document.getElementById('beta-notice');
  const dismiss = document.querySelector('[data-dismiss-notice]');
  if (dismiss && notice) {
    dismiss.hidden = false;
    dismiss.addEventListener('click', () => {
      try { localStorage.setItem('beta-notice:dismissed', '1'); } catch { /* Keep an in-page dismissal. */ }
      notice.hidden = true;
    });
  }

  const dialog = document.querySelector('[data-gallery-dialog]');
  const shots = [...document.querySelectorAll('[data-gallery-shot]')];
  let index = 0;
  let opener;
  let touchStart;
  function show(step) {
    index = (index + step + shots.length) % shots.length;
    const shot = shots[index];
    const image = shot.querySelector('img');
    const preview = dialog.querySelector('[data-dialog-image]');
    preview.src = (image.currentSrc || image.src).replace('-1440.webp', '-2880.webp');
    preview.alt = image.alt;
    dialog.querySelector('[data-dialog-caption]').textContent = shot.querySelector('figcaption').textContent;
  }
  if (dialog && typeof dialog.showModal === 'function') {
    for (const link of document.querySelectorAll('[data-open-shot]')) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        opener = link;
        opener.focus({ preventScroll: true });
        index = Number(link.dataset.openShot);
        show(0);
        dialog.showModal();
        dialog.querySelector('[data-gallery-close]').focus();
      });
    }
    dialog.querySelector('[data-gallery-close]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-gallery-previous]').addEventListener('click', () => show(-1));
    dialog.querySelector('[data-gallery-next]').addEventListener('click', () => show(1));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    dialog.addEventListener('touchstart', event => { touchStart = event.touches[0]?.clientX; }, { passive: true });
    dialog.addEventListener('touchend', event => {
      if (touchStart === undefined || !event.changedTouches[0]) return;
      const distance = event.changedTouches[0].clientX - touchStart;
      touchStart = undefined;
      if (Math.abs(distance) > 50) show(distance < 0 ? 1 : -1);
    }, { passive: true });
    dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  }

  const newsletter = document.querySelector('[data-newsletter]');
  if (newsletter) {
    newsletter.hidden = false;
    newsletter.addEventListener('submit', async event => {
      event.preventDefault();
      const button = newsletter.querySelector('button');
      if (button.disabled) return;
      const output = newsletter.querySelector('[data-newsletter-status]');
      button.disabled = true;
      output.textContent = '';
      try {
        const response = await fetch('/api/notify', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: newsletter.querySelector('input').value }),
        });
        const result = await response.json();
        if (!response.ok || result.ok !== true || !['subscribed', 'already_subscribed'].includes(result.status)) throw new Error('Not confirmed');
        output.textContent = newsletter.dataset.success;
        newsletter.querySelector('input').disabled = true;
      } catch {
        output.textContent = newsletter.dataset.error;
        button.disabled = false;
      }
    });
  }
})();

// Like the English radio card, the visitor chooses when to contact Patefona.
(() => {
  const card = document.querySelector('[data-radio]');
  if (!card) return;
  const audio = card.querySelector('audio');
  const toggle = card.querySelector('[data-play]');
  const mounts = [...card.querySelectorAll('[data-stream]')];
  const track = card.querySelector('[data-track]');
  const fallback = track.textContent;
  let selected = mounts[0];
  let generation = 0;
  let timer;

  function update(active, caption = fallback) {
    toggle.children[0].hidden = active;
    toggle.children[1].hidden = !active;
    track.textContent = caption;
  }

  function stop(failed = false) {
    generation++;
    clearInterval(timer);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    update(false, failed ? track.dataset.error : fallback);
  }

  async function start() {
    const session = ++generation;
    clearInterval(timer);
    audio.src = selected.dataset.stream + '?t=' + Date.now();
    update(true);
    async function refresh() {
      try {
        const response = await fetch('/api/radio-status', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (session === generation && typeof data.title === 'string' && data.title) track.textContent = data.title;
      } catch { /* Keep the accessible fallback during a network outage. */ }
    }
    try {
      await audio.play();
      if (session !== generation) return;
      void refresh();
      timer = setInterval(refresh, 20000);
    } catch {
      if (session === generation) stop(true);
    }
  }

  toggle.addEventListener('click', () => audio.hasAttribute('src') ? stop() : start());
  for (const mount of mounts) {
    mount.addEventListener('click', () => {
      if (selected === mount) return;
      selected = mount;
      mounts.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
      if (audio.hasAttribute('src')) void start();
    });
  }
  audio.addEventListener('error', () => { if (audio.error) stop(true); });
  audio.addEventListener('ended', () => stop());
  audio.addEventListener('pause', () => {
    if (audio.paused && audio.hasAttribute('src')) stop();
  });
  window.addEventListener('pagehide', () => { if (audio.hasAttribute('src')) stop(); });
  card.hidden = false;
})();
