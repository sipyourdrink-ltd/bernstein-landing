'use client';

/**
 * Native radios select one preview even before hydration. Every preview
 * links to its full-size image. JavaScript adds the zoomable dialog.
 * Keep the selection independent of the viewer so Escape always returns
 * focus to the same visible link, even after swiping to another shot.
 */

import { Fragment, useEffect, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
} from 'react';
import capture from '@/data/webui-screens.json';
import {
  WEBUI_SCREENS,
  WEBUI_SCREEN_SIZE,
  webUiScreenSrc,
  webUiScreenSrcSet,
  type WebUiScreen,
} from './webui-screens-data';

const PREVIEW_SIZES = '(max-width: 700px) calc(100vw - 40px), min(648px, 54vw)';
const SWIPE_PX = 50;

function Shot({ screen }: { screen: WebUiScreen }) {
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={webUiScreenSrcSet(screen.slug, 'dark')} sizes={PREVIEW_SIZES} />
      {/* Plain <img> on purpose: the srcset is built by the capture
          script at fixed widths, so next/image would only re-encode it. */}
      <img
        src={webUiScreenSrc(screen.slug, 'light', 1440)}
        srcSet={webUiScreenSrcSet(screen.slug, 'light')}
        sizes={PREVIEW_SIZES}
        width={WEBUI_SCREEN_SIZE.width}
        height={WEBUI_SCREEN_SIZE.height}
        alt={screen.alt}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

export function WebUiScreens() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLAnchorElement | null>(null);
  const touchX = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const count = WEBUI_SCREENS.length;
  const current = WEBUI_SCREENS[index];

  function go(step: number) {
    setIndex((i) => (i + step + count) % count);
    setZoomed(false);
  }

  const open = (event: ReactMouseEvent<HTMLAnchorElement>, i: number) => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== 'function') return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    // Touch activation may not focus the link. Give the native dialog the
    // right return target before it snapshots document.activeElement.
    event.currentTarget.focus({ preventScroll: true });
    openerRef.current = event.currentTarget;
    setIndex(i);
    setZoomed(false);
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("button[data-close]")?.focus();
  };

  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      // close fires later. Keep any focus move made since dismissal.
      if (dialog.open) return;
      setZoomed(false);
      if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
        openerRef.current?.focus();
      }
    };
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, []);

  /* Zooming in starts the pan from the top-left of the screen, where the
     page title and sidebar are; zooming out resets it. */
  useEffect(() => {
    const stage = stageRef.current;
    if (stage) {
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
    }
  }, [zoomed, index]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    /* In the zoomed view the stage scrolls with the arrow keys. */
    if (zoomed && event.target === stageRef.current) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    }
  };

  const onBackdropClick = (event: ReactMouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) close();
  };

  const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    touchX.current = zoomed ? null : event.changedTouches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || zoomed) return;
    const dx = (event.changedTouches[0]?.clientX ?? start) - start;
    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
  };

  const demoLabel = capture.demo?.version ? `v${capture.demo.version}` : 'bernstein';

  return (
    <section className="v2-section v2-shots" id="dashboard" aria-labelledby="webui-screens-heading">
      <div className="v2-shots-gallery" role="group" aria-label="Dashboard screenshots">
        <div className="v2-shots-head">
          <h2 id="webui-screens-heading">
            what you see <em>while agents work</em>.
          </h2>
          <p>
            <a href="https://demo.bernstein.run/" target="_blank" rel="noopener noreferrer">
              demo.bernstein.run
            </a>{' '}
            is read-only. it uses synthetic data and makes no model calls.
          </p>
        </div>

        {WEBUI_SCREENS.map((screen, i) => (
          <Fragment key={screen.slug}>
            <label className="v2-shot-choice">
              <input
                type="radio"
                name="dashboard-screen"
                value={screen.slug}
                defaultChecked={i === 0}
                aria-controls={`shot-${screen.slug}`}
              />
              <span>{screen.title}</span>
            </label>
            <figure className="v2-shot" id={`shot-${screen.slug}`}>
              <a
                className="v2-shot-frame"
                href={webUiScreenSrc(screen.slug, 'light', 2880)}
                onClick={(e) => open(e, i)}
                aria-label={`Open the ${screen.title} screenshot full size`}
              >
                <span className="v2-shot-bar" aria-hidden="true">
                  <span>{demoLabel} · captured {capture.capturedAt}</span>
                  <span>enlarge</span>
                </span>
                <Shot screen={screen} />
              </a>
              <figcaption>{screen.description}</figcaption>
            </figure>
          </Fragment>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="v2-shots-dialog"
        aria-labelledby="webui-shot-title"
        aria-describedby="webui-shot-desc"
        onKeyDown={onKeyDown}
        onClick={onBackdropClick}
      >
        <div className="v2-shots-dialog-inner">
          <div className="v2-shots-dialog-head">
            <p id="webui-shot-title" className="v2-shots-dialog-title">
              {current.title}{' '}
              <span className="v2-shots-dialog-count">
                {index + 1} / {count}
              </span>
            </p>
            <div className="v2-shots-dialog-actions">
              <button type="button" onClick={() => go(-1)} aria-label="Previous screenshot">
                prev
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next screenshot">
                next
              </button>
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Fit screenshot to screen' : 'Zoom in on screenshot'}
              >
                {zoomed ? 'fit' : 'zoom'}
              </button>
              <button type="button" onClick={close} aria-label="Close screenshot" data-close>
                close
              </button>
            </div>
          </div>
          <div
            ref={stageRef}
            className="v2-shots-stage"
            data-zoomed={zoomed ? 'true' : 'false'}
            role="region"
            aria-label="Screenshot"
            tabIndex={0}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onDoubleClick={() => setZoomed((z) => !z)}
          >
            <picture key={current.slug}>
              <source media="(prefers-color-scheme: dark)" srcSet={webUiScreenSrc(current.slug, 'dark', 2880)} />
              <img
                src={webUiScreenSrc(current.slug, 'light', 2880)}
                width={WEBUI_SCREEN_SIZE.width}
                height={WEBUI_SCREEN_SIZE.height}
                alt={current.alt}
                loading="lazy"
                decoding="async"
              />
            </picture>
          </div>
          <p id="webui-shot-desc" className="v2-shots-dialog-desc">
            {current.description}
          </p>
        </div>
      </dialog>
    </section>
  );
}
