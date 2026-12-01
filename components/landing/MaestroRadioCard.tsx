'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SydIcon } from '@/components/icons/SydIcon';

type Mount = 'valve' | 'clean';

const STREAMS: Record<Mount, string> = {
  valve: 'https://patefona.com/radio-world-warm.mp3',
  clean: 'https://patefona.com/radio-world.mp3',
};

const FALLBACK_TRACK = '24/7 Literary & Classical Radio · −17 LUFS';

export function MaestroRadioCard() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [mount, setMount] = useState<Mount>('valve');
  const [track, setTrack] = useState<string>(FALLBACK_TRACK);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    setPlaying(false);
  }, []);

  const refreshTrack = useCallback(async () => {
    try {
      const res = await fetch('/api/radio-status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { title?: string };
      if (data?.title) setTrack(data.title);
    } catch {
      // Keep calm fallback.
    }
  }, []);

  const playMount = useCallback(async (target: Mount) => {
    const el = audioRef.current;
    if (!el) return;
    el.src = `${STREAMS[target]}?t=${Date.now()}`;
    try {
      await el.play();
      setPlaying(true);
      void refreshTrack();
    } catch {
      setPlaying(false);
    }
  }, [refreshTrack]);

  const togglePlay = () => {
    if (playing) {
      stop();
    } else {
      void playMount(mount);
    }
  };

  const switchMount = (next: Mount) => {
    if (next === mount) return;
    setMount(next);
    if (playing) {
      void playMount(next);
    }
  };

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      void refreshTrack();
    }, 20_000);
    return () => window.clearInterval(id);
  }, [playing, refreshTrack]);

  useEffect(() => () => stop(), [stop]);

  return (
    <div className="opacity-75 hover:opacity-100 transition-opacity">
      <p className="v2-rc-label">why “bernstein”? · radio</p>
      <div
        style={{
          border: '1px solid var(--border-subtle, rgba(128,128,128,0.22))',
          borderRadius: '4px',
          padding: '0.75rem 0.85rem',
          fontSize: 'var(--text-xs, 0.8125rem)',
          lineHeight: 1.55,
        }}
      >
        <p style={{ margin: '0 0 0.6rem' }}>
          bernstein.run takes its name from Leonard Bernstein, in tribute to his grace on the podium. This site is about computers. You can hear the maestro himself{' '}
          <a
            href="https://patefona.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            here
          </a>
          .
        </p>

        <audio
          ref={audioRef}
          preload="none"
          onPause={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.4rem 0.65rem',
            paddingTop: '0.5rem',
            borderTop: '1px dashed var(--border-subtle, rgba(128,128,128,0.22))',
            fontFamily: 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
            fontSize: '0.74rem',
          }}
        >
          <button
            type="button"
            onClick={togglePlay}
            style={{
              background: 'none',
              border: '1px solid currentColor',
              borderRadius: '2px',
              padding: '0.18rem 0.45rem',
              font: 'inherit',
              color: 'inherit',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            {playing ? (
              <>
                [ <SydIcon name="pause-fill" size={11} style={{ verticalAlign: 0 }} /> Pause · Patefona ]
              </>
            ) : (
              <>
                [ <SydIcon name="play-fill" size={11} style={{ verticalAlign: 0 }} /> Tune in · Patefona ]
              </>
            )}
          </button>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', opacity: 0.85 }}>
            <button
              type="button"
              onClick={() => switchMount('valve')}
              aria-pressed={mount === 'valve'}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                font: 'inherit',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: mount === 'valve' ? 'underline' : 'none',
                fontWeight: mount === 'valve' ? 600 : 400,
              }}
            >
              Valve
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => switchMount('clean')}
              aria-pressed={mount === 'clean'}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                font: 'inherit',
                color: 'inherit',
                cursor: 'pointer',
                textDecoration: mount === 'clean' ? 'underline' : 'none',
                fontWeight: mount === 'clean' ? 600 : 400,
              }}
            >
              Clean
            </button>
            <span>·</span>
            <a
              href="https://patefona.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: 'none' }}
            >
              patefona.com <SydIcon name="arrow-up-right" size={11} />
            </a>
            <span>·</span>
            <a
              href="https://patefona.com/#credits"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: 'none' }}
            >
              AI IDs · Credits <SydIcon name="arrow-up-right" size={11} />
            </a>
          </span>
        </div>

        <p
          aria-live="polite"
          style={{
            margin: '0.4rem 0 0',
            fontFamily: 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
            fontSize: '0.7rem',
            opacity: 0.72,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {playing ? `● ${track}` : track}
        </p>
      </div>
    </div>
  );
}
