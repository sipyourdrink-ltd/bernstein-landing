'use client';

import { useEffect, useRef, useState } from 'react';
import { SydIcon } from '@/components/icons/SydIcon';

// Hash navigation is shared by all headings on the page. Only the latest
// click may act on a clipboard promise that resolves after another click.
let latestCopy = 0;

// Per-heading anchor: on click it updates the URL hash AND copies the
// deep-link to the clipboard, with a brief "Link copied" affordance.
// Rendered by the custom MDX h2/h3 so readers can share sections.
export function AnchorLink({ slug, label }: { slug: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const clearFeedback = useRef<(() => void) | null>(null);

  useEffect(() => () => clearFeedback.current?.(), []);

  const onClick = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    const anchor = event.currentTarget;
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const attempt = ++latestCopy;
    const origin = window.location.href;
    const current = () => anchor.isConnected && attempt === latestCopy && window.location.href === origin;
    clearFeedback.current?.();
    setCopied(false);
    if (!navigator.clipboard?.writeText) return;

    event.preventDefault();
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${slug}`);
    } catch {
      // preventDefault already ran. Restore fragment navigation if the user
      // is still on this page and has not selected a newer section.
      if (current()) window.location.hash = anchor.hash;
      return;
    }
    if (!current()) return;
    history.replaceState(null, '', `#${slug}`);
    const toast = anchor.querySelector<HTMLElement>('.anchor-link-toast');
    const heading = anchor.parentElement;
    const header = document.querySelector('body > header');
    const positionToast = () => {
      if (!toast || !heading) return;
      const box = toast.getBoundingClientRect();
      const headingBox = heading.getBoundingClientRect();
      const gap = toast.hasAttribute('data-below') ? box.top - headingBox.bottom : headingBox.top - box.bottom;
      const aboveTop = headingBox.top - gap - box.height;
      const below = aboveTop < (header?.getBoundingClientRect().bottom ?? 0);
      if (below) heading.style.setProperty('--anchor-toast-space', `${box.height + 2 * gap}px`);
      heading.toggleAttribute('data-anchor-toast-below', below);
      toast.toggleAttribute('data-below', below);
    };
    if (toast && heading) {
      positionToast();
      window.addEventListener('scroll', positionToast, { passive: true });
      window.addEventListener('resize', positionToast);
    }
    setCopied(true);
    const timer = window.setTimeout(() => {
      clearFeedback.current?.();
      setCopied(false);
    }, 1600);
    clearFeedback.current = () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', positionToast);
      window.removeEventListener('resize', positionToast);
      heading?.removeAttribute('data-anchor-toast-below');
      heading?.style.removeProperty('--anchor-toast-space');
      toast?.removeAttribute('data-below');
      clearFeedback.current = null;
    };
  };

  return (
    <a
      href={`#${slug}`}
      className="anchor-link"
      aria-label={`Copy link to ${label}`}
      onClick={onClick}
    >
      <SydIcon name={copied ? 'check' : 'link-simple'} size={14} />
      <span className="anchor-link-toast" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </a>
  );
}
