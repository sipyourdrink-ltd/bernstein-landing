'use client';

import {
  createContext, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from 'react';
import { hanukkahState, type HanukkahCalendarState } from '@/lib/hanukkah-calendar.mjs';
import {
  GARLAND_SVG, DREIDEL_SVG, OIL_JUG_SVG, SUFGANIYOT_SVG, miniHanukkiahSvg,
} from './hanukkah-art';

type DecorContext = {
  active: boolean;
  visible: boolean;
  candles: number;
  preview: boolean;
  hidden: boolean;
  toggleHidden: () => void;
};

const Context = createContext<DecorContext>({
  active: false, visible: false, candles: 0, preview: false,
  hidden: false, toggleHidden: () => {},
});

export function useHanukkahSeason() {
  return useContext(Context).active;
}

interface HanukkahDecorProviderProps {
  children: ReactNode;
  /** Optional owner-supplied coordinates; never prompts for or fetches location. */
  latitude?: number;
  longitude?: number;
}

/**
 * No DOM wrapper, no changes to layout height and no server-time guess.
 * First client render matches SSR exactly (no decoration); the effect computes
 * the visitor's local Hebrew date and the next artwork-light change.
 * The default artwork boundary is 18:00 local time. It is not a ritual-time UI.
 */
export function HanukkahDecorProvider({
  children, latitude, longitude,
}: HanukkahDecorProviderProps) {
  const [calendar, setCalendar] = useState<HanukkahCalendarState | null>(null);
  const [hidden, setHidden] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;
    const query = new URLSearchParams(window.location.search);
    const preview = query.get('hn') === 'preview';
    const requested = Number(query.get('hn-lights') ?? '8');
    const previewLights = Number.isInteger(requested) && requested >= 0 && requested <= 8
      ? requested : 8;
    setPreviewCount(preview ? previewLights : null);
    function refresh() {
      if (cancelled) return;
      if (timer !== undefined) window.clearTimeout(timer);
      const now = new Date();
      let state: HanukkahCalendarState;
      try {
        state = hanukkahState(now, { latitude, longitude });
      } catch {
        // An unsupported calendar must never make the homepage unusable.
        setCalendar(null);
        return;
      }
      setCalendar(state);
      const next = state.nextChangeAt ? Date.parse(state.nextChangeAt) - now.getTime() + 100 : 3_600_000;
      // Re-evaluate timezone/clock changes at least hourly; switch candles at the
      // exact next boundary when it is closer. No visual animation is scheduled.
      timer = window.setTimeout(refresh, Math.max(1_000, Math.min(3_600_000, next)));
    }
    function whenVisible() {
      if (!document.hidden) refresh();
    }
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', whenVisible);
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', whenVisible);
    };
  }, [latitude, longitude]);

  const value = useMemo<DecorContext>(() => {
    const preview = previewCount !== null;
    const candles = previewCount ?? calendar?.candles ?? 0;
    const active = calendar !== null && (preview || candles > 0);
    return {
      active, visible: active && !hidden, candles, preview, hidden,
      toggleHidden() {
        setHidden((previous) => !previous);
      },
    };
  }, [calendar, hidden, previewCount]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

function Ornament({ className, svg }: { className: string; svg: string }) {
  const { visible } = useContext(Context);
  if (!visible) return null;
  return (
    <span
      className={`hn-home-ornament ${className}`}
      aria-hidden="true"
      // All SVG is locally authored; variable markup is a clamped count only.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function HanukkahNavDecor() {
  const { active, hidden, preview, toggleHidden } = useContext(Context);
  if (!active) return null;
  return (
    <div className="hn-nav-decor">
      <Ornament className="hn-garland" svg={GARLAND_SVG} />
      <button
        type="button"
        className="hn-decor-toggle"
        onClick={toggleHidden}
        aria-pressed={hidden}
        title={preview ? 'Seasonal decoration preview' : undefined}
      >
        {hidden ? 'Show decorations' : 'Hide decorations'}
      </button>
    </div>
  );
}

export function HanukkahInstallDecor() {
  const { candles } = useContext(Context);
  return <Ornament className="hn-mini-menorah" svg={miniHanukkiahSvg(candles)} />;
}

export function HanukkahDreidel() {
  return <Ornament className="hn-dreidel" svg={DREIDEL_SVG} />;
}

export function HanukkahOilJug() {
  return <Ornament className="hn-oil-jug" svg={OIL_JUG_SVG} />;
}

export function HanukkahSufganiyot() {
  return <Ornament className="hn-doughnuts" svg={SUFGANIYOT_SVG} />;
}
