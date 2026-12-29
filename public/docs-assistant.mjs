// The page includes one instance. Client navigation can replace it without a reload.
class BernsteinAsk extends HTMLElement {
  connectedCallback() {
    this.events?.abort();
    this.events = new AbortController();
    const { signal } = this.events;
    const details = this.querySelector('details');
    const summary = details.querySelector('summary');
    const form = details.querySelector('form');
    const input = form?.querySelector('textarea');

    // Preview the pause explanation on hover. A click pins it open.
    if (!form) {
      let preview = false;
      details.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && !details.open) {
          details.open = preview = true;
        }
      }, { signal });
      summary.addEventListener('click', event => {
        if (preview) event.preventDefault();
        preview = false;
      }, { signal });
      details.addEventListener('pointerleave', () => {
        if (preview && !details.matches(':focus-within')) details.open = false;
        preview = false;
      }, { signal });
    }
    details.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) {
        details.open = false;
        summary.focus();
      }
    }, { signal });
    if (!form) return;

    const agreement = form.querySelector('#deepwiki-confirm');
    agreement.checked = false;
    const submit = form.querySelector('[type="submit"]');
    const cancel = form.querySelector('[data-cancel]');
    const status = form.querySelector('[role="status"]');
    const answer = form.querySelector('[data-answer]');
    const sources = form.querySelector('[data-sources]');
    function pending(busy) {
      input.readOnly = busy;
      submit.hidden = busy;
      cancel.hidden = !busy;
    }
    const stop = () => {
      if (!this.request) return;
      this.request.abort();
      this.request = null;
      pending(false);
      status.textContent = status.dataset.stopped;
    };
    cancel.addEventListener('click', () => { stop(); input.focus(); }, { signal });
    details.addEventListener('toggle', () => { if (!details.open) stop(); }, { signal });
    const reset = () => {
      stop();
      agreement.checked = false;
      input.value = '';
      status.textContent = answer.textContent = '';
      sources.replaceChildren();
    };
    window.addEventListener('pagehide', reset, { signal });
    signal.addEventListener('abort', reset, { once: true });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!agreement.checked) { agreement.focus(); return; }
      const question = input.value.trim();
      if (!question || !details.open || this.request) { input.focus(); return; }
      const request = this.request = new AbortController();
      pending(true);
      cancel.focus({ preventScroll: true });
      status.textContent = status.dataset.waiting;
      answer.textContent = '';
      sources.replaceChildren();
      try {
        const { askDeepWiki } = await import('./deepwiki-mcp.mjs');
        const reply = await askDeepWiki(question, request.signal);
        if (request.signal.aborted) return;
        answer.textContent = reply.text;
        for (const source of reply.sources) {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = source.url;
          link.rel = 'noopener noreferrer';
          link.target = '_blank';
          link.textContent = source.title;
          item.append(link);
          sources.append(item);
        }
        status.textContent = status.dataset.done;
      } catch (error) {
        if (!request.signal.aborted) {
          status.textContent = error.message === 'rate-limit' ? status.dataset.rate : status.dataset.error;
        }
      } finally {
        if (this.request === request) {
          this.request = null;
          const returnFocus = document.activeElement === cancel;
          pending(false);
          if (returnFocus) submit.focus({ preventScroll: true });
        }
      }
    }, { signal });
    form.hidden = false;
  }

  disconnectedCallback() {
    this.events?.abort();
  }
}

if (!customElements.get('bernstein-ask')) customElements.define('bernstein-ask', BernsteinAsk);
