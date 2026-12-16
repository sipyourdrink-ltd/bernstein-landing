'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { SydIcon } from '@/components/icons/SydIcon';
import { ScrollReveal } from '@/components/ScrollReveal';

// No updates after hydration. The server snapshot keeps the JS-only form inert
// until React can intercept submission and send the expected JSON request.
const subscribe = () => () => undefined;

export function EmailCapture() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = new FormData(form).get('email_address') as string;
    setStatus('submitting');
    try {
      const resp = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      // Parse body so we can distinguish real subscribe from dev-noop. The
      // route returns ok:false for dev-noop and 503 in prod when the
      // audience env var is unset.
      let body: { ok?: unknown; status?: unknown } = {};
      try {
        body = (await resp.json()) as typeof body;
      } catch {
        // Fall through with empty body; response.ok still gates UI below.
      }
      const confirmed =
        resp.ok &&
        body.ok === true &&
        (body.status === 'subscribed' || body.status === 'already_subscribed');
      if (confirmed) {
        setStatus('success');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  return (
    <ScrollReveal>
      <div className={`email-section${status === 'success' ? ' success' : ''}`}>
        <div className="email-inner">
          <p className="email-kicker">Monthly newsletter</p>
          <h2>
            One engineering <em className="italic-accent">post a month</em>.
          </h2>
          <p>Deep dives on what broke this month. No product announcements, no roundups, no calls to action. Unsubscribe link on every email.</p>
          <form className="email-form" method="post" onSubmit={handleSubmit}>
            <input
              type="email"
              name="email_address"
              placeholder="you@company.com"
              disabled={!ready}
              required
              aria-label="Email address"
              aria-invalid={status === 'error' ? true : undefined}
            />
            <button
              type="submit"
              disabled={!ready || status === 'submitting' || status === 'success'}
              className={status === 'success' ? 'email-btn-success' : undefined}
            >
              {status === 'submitting' ? (
                <span className="email-spinner" aria-label="Submitting">
                  <SydIcon name="circle-notch" size={16} className="spin" style={{ verticalAlign: 0 }} />
                </span>
              ) : status === 'success' ? 'you\u2019re in' : 'Subscribe'}
            </button>
          </form>
          <p
            className={`email-note${
              status === 'success' ? ' email-note-success' : status === 'error' ? ' email-note-error' : ''
            }`}
          >
            {status === 'success'
              ? 'Check your inbox to confirm.'
              : status === 'error'
                ? 'Something went wrong. Try again.'
                : ready ? 'No spam. Unsubscribe anytime.' : 'JavaScript is required to subscribe.'}
          </p>
        </div>
      </div>
    </ScrollReveal>
  );
}
