'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { SydIcon } from '@/components/icons/SydIcon';
import { AGENT_INSTALL_PROMPT } from '@/lib/agent-install-prompt';
import '@/styles/quick-install.css';
import './QuickInstall.css';

const METHODS = [
  { id: 'pipx', command: 'pipx install bernstein' },
  { id: 'brew', command: 'brew tap chernistry/tap && brew install bernstein' },
  { id: 'uv', command: 'uv tool install bernstein' },
  { id: 'docker', command: 'docker run --rm ghcr.io/sipyourdrink-ltd/bernstein' },
];
const INIT = 'bernstein init';
const DOCKER_NOTE = 'Runs the server inside Docker. The CLI stays in the container. No project folder or port is shared.';
const AGENT_HINT = 'We recommend Claude Code for this prompt. You can also use another coding assistant. Review its plan before approving any changes.';
type CopyOutcome = 'copied' | 'manual';

/* Keep the site's individual command and init copy targets. A copy of the
   prompt never matches the command analytics allowlist. */
function CommandRow({ id, command }: { id: string; command: string }) {
  const text = useRef<HTMLElement>(null);
  const copySequence = useRef(0);
  const focusBeforeFeedback = useRef<{ element: Element; fullyVisible: boolean } | undefined>(undefined);
  const [feedback, setFeedback] = useState<{ outcome: CopyOutcome }>();
  const status = feedback?.outcome;
  const init = id === 'init';

  const showFeedback = useCallback((outcome?: CopyOutcome) => {
    const element = document.activeElement;
    const bounds = element?.getBoundingClientRect();
    focusBeforeFeedback.current = element && bounds && bounds.top < innerHeight && bounds.bottom > 0
      ? { element, fullyVisible: bounds.top >= 0 && bounds.bottom <= innerHeight }
      : undefined;
    setFeedback(outcome ? { outcome } : undefined);
  }, []);

  useLayoutEffect(() => {
    const previous = focusBeforeFeedback.current;
    focusBeforeFeedback.current = undefined;
    if (!previous || document.activeElement !== previous.element) return;
    const { top, bottom } = previous.element.getBoundingClientRect();
    const isClipped = top < 0 || bottom > innerHeight;
    if (bottom <= 0 || top >= innerHeight || (previous.fullyVisible && isClipped)) {
      previous.element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [feedback]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => showFeedback(), feedback.outcome === 'copied' ? 1800 : 6000);
    return () => clearTimeout(timer);
  }, [feedback, showFeedback]);

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const request = ++copySequence.current;
    showFeedback();
    let outcome: CopyOutcome = 'copied';
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      outcome = 'manual';
    }
    const code = text.current;
    if (request !== copySequence.current || !code?.getClientRects().length) return;
    showFeedback(outcome);
    if (outcome === 'manual' && document.activeElement === button) {
      code.focus();
      window.getSelection()?.selectAllChildren(code);
    }
  }

  return (
    <div
      className={init ? 'install-line install-init' : 'install-line'}
      id={init ? undefined : 'install-body-' + id}
      role="group"
      aria-label={init ? 'post-install init command' : id + ' install command'}
    >
      <code dir="ltr" ref={text} tabIndex={-1}>{command}</code>
      <button
        type="button"
        className="v2-install-copy"
        onClick={copy}
        aria-live="polite"
        aria-label={status === 'copied' ? 'Copied' : init ? 'Copy bernstein init command' : 'Copy command: ' + command}
      >
        <SydIcon name={status === 'copied' ? 'check' : 'copy'} size={16} />
        {status === 'copied' ? 'Copied' : init ? 'Copy' : 'Copy command'}
      </button>
      {status === 'manual' && <p role="status">Copy unavailable. Select and copy the command above.</p>}
    </div>
  );
}

/* The shared script owns the radio group, preview and prompt clipboard.
   Load it after hydration, once per instance, including client navigation.
   Without it the native disclosures below remain usable. */
export const QuickInstall = memo(function QuickInstall({ scriptUrl }: { scriptUrl: string }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = panel.current;
    if (!root || root.querySelector('script')) return;
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.defer = true;
    root.appendChild(script);
  }, [scriptUrl]);

  return (
    <section id="quick-install" className="bernstein-install" aria-labelledby="quick-heading">
      <header className="install-title">
        <h2 id="quick-heading">Quick install</h2>
        <a href="https://docs.bernstein.run/en/latest/getting-started/install/">
          Setup guide <SydIcon name="arrow-up-right" size={14} />
        </a>
      </header>
      <div ref={panel} data-quick-install="" hidden>
        <div className="quick-head">
          <div className="quick-options" role="radiogroup" aria-label="Installation method">
            <button type="button" role="radio" data-source="setup-prompt" data-kind="prompt" aria-checked="true">
              Agent prompt
            </button>
            {METHODS.map(({ id }) => (
              <button type="button" role="radio" key={id} data-source={'setup-' + id} data-kind="commands"
                aria-checked="false" tabIndex={-1}>{id}</button>
            ))}
          </div>
        </div>
        <div className="quick-row" data-hint="setup-prompt">
          <p>{AGENT_HINT}</p>
          <button type="button" className="quick-view" aria-controls="quick-text" aria-expanded="false">
            View prompt
          </button>
          <button type="button" className="quick-copy" aria-live="polite" hidden>
            <SydIcon name="copy" size={16} />
            <span data-copy-label="">Copy prompt</span>
          </button>
        </div>
        <span className="quick-status" role="status" />
        <pre data-quick-text="" id="quick-text" role="region" dir="ltr" tabIndex={0} aria-label="Full installation text" hidden />
        {METHODS.map(({ id, command }) => (
          <div key={id} data-hint={'setup-' + id} hidden>
            <CommandRow id={id} command={command} />
            {id === 'docker' && <p className="install-note">{DOCKER_NOTE}</p>}
          </div>
        ))}
        <CommandRow id="init" command={INIT} />
      </div>
      <div className="install-guide">
        <details>
          <summary>Agent prompt</summary>
          <p>{AGENT_HINT}</p>
          <pre id="setup-prompt" dir="ltr" tabIndex={0}>{AGENT_INSTALL_PROMPT}</pre>
        </details>
        {METHODS.map(({ id, command }) => (
          <details key={id}>
            <summary>{id}</summary>
            <pre id={'setup-' + id} dir="ltr">{command}</pre>
            {id === 'docker' && <p>{DOCKER_NOTE}</p>}
          </details>
        ))}
        <details>
          <summary>Initialize after pipx, brew or uv</summary>
          <pre dir="ltr">{INIT}</pre>
        </details>
      </div>
    </section>
  );
});
