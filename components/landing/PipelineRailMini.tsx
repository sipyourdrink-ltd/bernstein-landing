'use client';

/**
 * The site's four-stage overview. Preserve #how for existing incoming
 * links and the optional cross-model review in the verification stage.
 */

import { useEffect, useRef, useState, type RefObject } from 'react';
import { SectionIllustration } from '@/components/design/Illustrations';
import { RunScene } from './RunScene';
import './PipelineRailMini.css';

interface Stage {
  n: string;
  label: string;
  detail: string;
}

const STAGES: Stage[] = [
  { n: '01', label: 'decompose', detail: 'manager → tasks · roles · signals' },
  { n: '02', label: 'spawn', detail: 'agents → isolated worktrees' },
  {
    n: '03',
    label: 'verify',
    detail: 'janitor → tests · types · lint · optional cross-model review',
  },
  { n: '04', label: 'merge', detail: 'only verified diffs land' },
];

const FRAMES = 10;
const FRAME_MS = 1000 / 12;

// Keep the clock local to the illustration. The stage text stays selectable
// and does not need to re-render with each change of pose.
function RunningPlate({ stages }: { stages: RefObject<HTMLDivElement | null> }) {
  const plate = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [looping, setLooping] = useState(false);
  const [frame, setFrame] = useState<number | null>(null);

  useEffect(() => {
    const art = plate.current!;
    const button = toggle.current!;
    const rail = stages.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const options = { signal: events.signal };
    let visible = false;
    let loop = false;
    let lastMove = -Infinity;
    let timer: number | undefined;

    function pause() {
      window.clearInterval(timer);
      timer = undefined;
      setFrame(null);
    }

    function stop() {
      loop = false;
      setLooping(false);
      pause();
    }

    function run() {
      if (timer !== undefined || !visible || document.hidden || button.disabled) return;
      let index = 0;
      setFrame(index);
      timer = window.setInterval(() => {
        index = (index + 1) % FRAMES;
        // Complete a short preview at the stride boundary. Moving from
        // one stage to another extends it without resetting the clock.
        if (!index && !loop && performance.now() - lastMove > 2 * FRAME_MS) {
          pause();
        } else {
          setFrame(index);
        }
      }, FRAME_MS);
    }

    function syncVisibility() {
      if (!visible || document.hidden) pause();
      else if (loop) run();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) setMounted(true);
      syncVisibility();
    });
    observer.observe(art);
    document.addEventListener('visibilitychange', syncVisibility, options);
    reduced.addEventListener('change', stop, options);
    rail.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || event.buttons || reduced.matches || loop) return;
      lastMove = performance.now();
      run();
    }, options);
    button.addEventListener('click', () => {
      if (loop) return stop();
      loop = true;
      setLooping(true);
      run();
    }, options);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
        stop();
      }
    }, options);
    return () => {
      events.abort();
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [stages]);

  return (
    <div className="v2-rail-art">
      <div className="v2-rail-run" ref={plate} data-frame={frame}>
        <SectionIllustration
          src="/illustrations/red-queen.svg"
          width={1448}
          height={1086}
          alt="The Red Queen and Alice run on a chessboard treadmill attached to a laptop."
        />
        {mounted && (
          <div className="v2-rail-scene" aria-hidden="true">
            <RunScene frame={frame ?? 0} onReady={() => setReady(true)} />
          </div>
        )}
      </div>
      <button
        ref={toggle}
        type="button"
        className="v2-rail-loop"
        disabled={!ready}
        aria-label="Loop or stop animation"
        aria-pressed={looping}
        title={looping ? 'Stop animation (Esc)' : 'Play animation on repeat'}
      >
        <span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <path d={looping ? 'M2 2h8v8H2z' : 'M2 1l9 5-9 5z'} />
          </svg>
          {looping ? 'stop' : 'loop'}
        </span>
      </button>
    </div>
  );
}

export function PipelineRailMini() {
  const stages = useRef<HTMLDivElement>(null);
  return (
    <section
      className="v2-rail"
      id="how"
      aria-labelledby="pipeline-rail-mini-heading"
    >
      <div className="v2-rail-inner">
        <div className="v2-rail-intro">
          <div>
            <h2 id="pipeline-rail-mini-heading">
              one run, <em>four stages</em>.
            </h2>
            <p>see how a task moves from the initial plan to the merge.</p>
            <a href="https://docs.bernstein.run/en/latest/getting-started/first-run/">
              follow your first run <span aria-hidden="true">↗</span>
            </a>
          </div>
          <RunningPlate stages={stages} />
        </div>
        <div className="v2-rail-pipe" role="list" ref={stages}>
          {STAGES.map((s) => (
            <div className="v2-rail-ph" role="listitem" key={s.n}>
              <div className="v2-n">{s.n}</div>
              <div className="v2-label">
                <em>{s.label}</em>
              </div>
              <div className="v2-det">{s.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
