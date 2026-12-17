import { useId } from 'react';
import { cuts, alice, queen, swings, lifts, tilts } from './run-scene-data';

function Leg({ pose, royal, far }: { pose: number[]; royal: boolean; far: boolean }) {
  const [x, y, shin, shoe] = pose;
  const ink = '#191815';
  return (
    <g transform={`translate(${x} ${y}) scale(${royal ? 1.15 : 1})`} stroke={ink} strokeWidth="5" strokeLinejoin="round">
      <g transform={`rotate(${shin})`}>
        <path fill={royal ? '#a05a41' : '#fffdf8'} d="M-18 6Q-17-31-27-69C-41-132-36-158 0-162Q43-162 26-86L17 5Z" />
        <path fill="none" strokeWidth={far ? 6 : 3} d="M-33-131l30-25m-30 38l32-26m-31 39l28-25m-26 36l22-19m-20 31l17-16m-15 27l15-14m-12 26l15-13m-13 24l11-10m-10 21l10-10m-9 21l12-10" />
      </g>
      <g transform={`rotate(${shoe})`}>
        <path fill={ink} d="M-21-13Q-3 4 19-13L32 2C57 12 69-6 81 3Q87 12 72 23Q53 35 28 28L3 24V33H-21L-21 23Q-30 15-21-13Z" />
        <path fill="none" stroke="#fffdf8" strokeWidth="3" d="M-18 21Q-4 17 28 24Q64 32 79 10M-17-5L-20 6M41 8Q60 10 70 5" />
        <path fill={royal ? '#a05a41' : ink} stroke="#fffdf8" strokeWidth="3" d="M9 0L22-9L31 2L17 12Z" />
      </g>
    </g>
  );
}

export function RunScene({ frame, onReady }: { frame: number; onReady?: () => void }) {
  const id = useId();
  const step = frame % 5;
  const far = (frame + 5) % 10;
  const swing = swings[frame];
  const lift = lifts[step];
  const tilt = tilts[step];
  const plate = (cut: keyof typeof cuts, transform?: string) => (
    <g transform={transform}>
      <use href={`#${id}-print`} clipPath={`url(#${id}-${cut})`} />
    </g>
  );

  return (
    <svg viewBox="0 0 1448 1086" aria-hidden="true" data-run-frame={frame} focusable="false">
      <defs>
        <image id={`${id}-print`} href="/illustrations/red-queen.svg" width="1448" height="1086" onLoad={onReady} />
        {Object.entries(cuts).map(([name, d]) => (
          <clipPath key={name} id={`${id}-${name}`}><path d={d} /></clipPath>
        ))}
        <pattern id={`${id}-checks`} width="180" height="48" patternUnits="userSpaceOnUse"
          patternTransform={`translate(${180 - frame * 18} 835) rotate(1.45) skewX(-55)`}>
          <path fill="#191815" d="M0 0H90V24H0ZM90 24H180V48H90Z" />
        </pattern>
      </defs>
      {plate('base')}
      <path d={cuts.belt} fill="var(--run-paper, #f5f7f9)" />
      <path d={cuts.belt} stroke="#191815" strokeWidth="4" fill={`url(#${id}-checks)`} />
      <g transform={`translate(0 ${lift})`}>
        <g transform={`rotate(${tilt} 743 451)`}>
          <g clipPath={`url(#${id}-aliceLegs)`}>
            <g transform={`rotate(${-tilt} 743 451) translate(0 ${-lift})`}>
              <Leg pose={alice[far]} royal={false} far />
              <Leg pose={alice[frame]} royal={false} far={false} />
            </g>
          </g>
          {plate('sleeve', `rotate(${-swing * 0.83} 432 428)`)}
          <path fill="var(--run-paper, #f5f7f9)" d="M231 615L397 542L447 516L453 466L509 513L579 665L357 706Z" />
          {plate('alice')}
        </g>
        <g transform={`rotate(${-tilt * 0.6} 743 451)`}>
          <g clipPath={`url(#${id}-queenLegs)`}>
            <g transform={`rotate(${tilt * 0.6} 743 451) translate(0 ${-lift})`}>
              <Leg pose={queen[far]} royal far />
              <Leg pose={queen[frame]} royal far={false} />
            </g>
          </g>
          {plate('fist', `rotate(${swing} 1148 402)`)}
          {plate('queen')}
        </g>
      </g>
    </svg>
  );
}
