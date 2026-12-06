'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';

const GALLERY_PATH = '/hanukkah/bernstein-hanukkah.html';
const MIN_HEIGHT = 400;
const MAX_HEIGHT = 4000;

export function HanukkahGallery() {
  const frame = useRef<HTMLIFrameElement>(null);
  const captionId = useId();
  const [height, setHeight] = useState(1050);

  const requestHeight = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'bernstein-hanukkah:measure' },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    function receiveHeight(event: MessageEvent<unknown>) {
      if (
        event.origin !== window.location.origin ||
        event.source !== frame.current?.contentWindow ||
        typeof event.data !== 'object' ||
        event.data === null
      ) {
        return;
      }

      const message = event.data as Record<string, unknown>;
      if (
        message.type !== 'bernstein-hanukkah:height' ||
        typeof message.height !== 'number' ||
        !Number.isFinite(message.height)
      ) {
        return;
      }

      setHeight(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.ceil(message.height))));
    }

    window.addEventListener('message', receiveHeight);
    requestHeight();
    return () => window.removeEventListener('message', receiveHeight);
  }, [requestHeight]);

  return (
    <figure style={{ margin: 'var(--space-6, 2rem) 0', minWidth: 0 }}>
      <iframe
        ref={frame}
        src={`${GALLERY_PATH}?embed=1`}
        title="Ten Bernstein Hanukkah menorahs: live candle count and interactive illustrations"
        aria-describedby={captionId}
        allow="geolocation 'self'; clipboard-write 'self'"
        sandbox="allow-scripts allow-same-origin allow-downloads"
        loading="lazy"
        onLoad={requestHeight}
        style={{
          display: 'block',
          width: '100%',
          height,
          border: 0,
          background: '#F6F1E6',
        }}
      />
      <figcaption
        id={captionId}
        style={{
          marginTop: 'var(--space-2, .5rem)',
          color: 'var(--text-muted, #777568)',
          fontSize: '13px',
          lineHeight: 1.6,
        }}
      >
        Choose a version and try its controls. Favourites are browser-local unless a shared poll is explicitly connected.{' '}
        <a href={GALLERY_PATH} target="_blank" rel="noopener noreferrer">
          Open the gallery separately
        </a>
        .
      </figcaption>
    </figure>
  );
}
