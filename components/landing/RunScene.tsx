import { useId } from 'react';

// Register the moving parts against the original 1448 × 1086 engraving.
// Both runners pivot at the same clasped hand. Keep the print intact at rest.
const cuts = {
  alice: 'M441 420L438 397L267 450V200H720L742 423L760 411L779 405L779 453L772 467L748 487L725 483L660 501L615 573L622 712L571 738L563 711L547 711L510 720L474 737L460 740L456 756L410 763L353 725L323 719L280 712L214 681L183 594L303 542L314 514L334 486L375 486L440 462Z',
  sleeve: 'M221 466L373 416L416 411L447 393L450 450L419 458L385 461L329 489L291 538L226 538Z',
  queen: 'M742 0H1321V266L1240 286L1195 347L1153 362L1123 394L1097 418L1093 444L1260 580V766L1152 770L1118 755L1080 752L1066 768L946 813L845 793L788 766L738 740L648 728L620 673L618 541L713 495L776 467L778 432L779 415L767 399L738 413Z',
  fist: 'M1094 399L1126 375L1157 358L1191 353L1221 300L1318 293L1312 421L1208 474L1105 470Z',
  base: 'M0 650L182 673L214 830L516 841L547 846L574 889L635 851L1116 856L1150 879L1177 861L1270 861L1288 710H1448V1086H0Z',
  // These apertures keep the moving stockings behind the engraved hems.
  aliceLegs: 'M180 613L234 674L307 705L360 725L411 746L462 732L512 704L541 698L589 712L649 628V918H180Z',
  queenLegs: 'M625 678L724 723L798 753L847 762L941 787L1020 764L1091 742L1140 719L1255 682V917H625Z',
  belt: 'M185 835L1226 862L1154 908L265 885L222 914L118 912Z',
};

// Ankle registration, shin angle and shoe pitch. The far foot is half
// a cycle ahead. Land on the heel, roll onto the toe, then tuck to pass.
const alice = [
  [571, 830, -26, -21], [502, 836, -12, 0], [427, 835, 12, 4],
  [347, 802, 35, 25], [286, 761, 56, 48], [265, 734, 71, 73],
  [304, 731, 66, 69], [379, 743, 49, 47], [469, 766, 22, 12], [548, 796, -9, -14],
];
const queen = [
  [1141, 822, -35, -15], [1053, 840, -15, 0], [964, 838, 12, 4],
  [873, 807, 38, 25], [790, 770, 58, 50], [733, 758, 71, 69],
  [776, 741, 68, 62], [887, 751, 48, 44], [1009, 771, 15, 12], [1098, 794, -15, -18],
];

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
  const swing = [0, 5, 16, 28, 35, 38, 35, 26, 13, 3][frame];
  const lift = [0, 17, 22, 14, 1][step];
  const tilt = [0, -1, -2, 0, 0.65][step];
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
