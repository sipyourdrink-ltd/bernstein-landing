/**
 * Original, dependency-free SVG ornaments. Only the bounded integer candle count
 * is variable; none of these strings contain user HTML, external URLs or images.
 * Shapes use the existing Bernstein white / graphite / terracotta palette.
 */
const svgStart = (viewBox: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true" focusable="false" fill="none">`;

const ink = 'var(--syd-ink, #1F242B)';
const rust = 'var(--syd-bernstein-fill, #A05A41)';
const paper = 'var(--syd-page, #FFFFFF)';
const rule = 'var(--syd-rule, #D5D8DB)';

/** Decorative string lights, deliberately static; these are not a menorah. */
export const GARLAND_SVG = svgStart('0 0 1120 30') + `
  <path d="M3 3Q70 23 135 5Q202 24 270 4Q337 24 405 5Q474 24 540 4Q610 24 675 5Q742 24 810 4Q878 24 945 5Q1017 24 1117 3"
    stroke="${rust}" stroke-width="1.15" stroke-linecap="round" opacity=".68"/>
  ${[70,202,337,474,610,742,878,1017].map((x, i) => `
    <g transform="translate(${x} 15)">
      <path d="M0 0v4" stroke="${rust}" stroke-width="1"/>
      ${i % 2 ? `<path d="M0 4l4 5-4 5-4-5Z" fill="${paper}" stroke="${rust}" stroke-width="1.1"/>`
        : `<path d="M-2.5 4h5v4q3 4-2.5 5Q-5.5 12-2.5 8Z" fill="${rust}" fill-opacity=".16" stroke="${rust}" stroke-width="1.1"/>`}
    </g>`).join('')}
</svg>`;

/**
 * Eight equal-height ritual positions + one raised shamash. Numbering proceeds
 * from the viewer's right to left; unlit candles remain physically present.
 */
export function miniHanukkiahSvg(candleCount: number): string {
  const count = Math.max(0, Math.min(8, Math.trunc(candleCount)));
  const positions = [30, 56, 82, 108, 162, 188, 214, 240];
  const aFlame = (x: number, y: number, lit: boolean, marker: string) => `
    <g ${marker} data-lit="${lit}" opacity="${lit ? 1 : 0}">
      <path d="M${x} ${y}c-6-2-6-7-2-11 1 4 3 1 3-5 5 6 8 11 4 14-2 2-3 2-5 2Z" fill="${rust}"/>
      <path d="M${x} ${y-2}q-3-3 0-6 3 4 0 6Z" fill="${paper}"/>
    </g>`;
  let svg = svgStart('0 0 270 134');
  svg += `<g stroke="${rust}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">`;
  positions.forEach((x) => {
    const join = 83 + Math.abs(x - 135) * .26;
    svg += `<path d="M${x} 75v5L135 ${join}"/>`;
  });
  svg += `<path d="M135 51v74M103 126h64"/></g>`;
  positions.forEach((x, index) => {
    const number = 8 - index;
    svg += `<path d="M${x-4} 51q4-2 8 0v23h-8Z" fill="${paper}" stroke="${ink}" stroke-width="1.15"/>
      <path d="M${x} 51v-5" stroke="${ink}" stroke-width="1.15"/>
      <path d="M${x-2} 55v7q2 3 3 0" stroke="${rule}" stroke-width="1"/>
      ${aFlame(x, 44, number <= count, `data-candle="${number}"`)}`;
  });
  svg += `<path d="M131 30q4-2 8 0v23h-8Z" fill="${paper}" stroke="${ink}" stroke-width="1.15"/>
    <path d="M135 30v-5" stroke="${ink}" stroke-width="1.15"/>
    ${aFlame(135, 24, count > 0, 'data-shamash="true"')}
  </svg>`;
  return svg;
}

export const DREIDEL_SVG = svgStart('0 0 64 86') + `
  <g class="hn-dreidel-rotor">
    <path d="M30 6h6v17h-6Z" fill="${paper}" stroke="${rust}" stroke-width="1.5"/>
    <path d="M12 31l20-12 21 12-2 28-19 19-18-19Z" fill="${paper}" stroke="${rust}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 31l20 12 21-12M32 43v35M14 59l18 9 19-9" stroke="${rust}" stroke-width="1.2"/>
    <path d="M32 43l21-12-2 28-19 19Z" fill="${rust}" fill-opacity=".12"/>
    <path d="M19 40l6 4v12l-5-3" stroke="${rust}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M39 48l6-4m-6 4v12m6-16v12" stroke="${rust}" stroke-width="1.5" stroke-linecap="round"/>
  </g>
</svg>`;

export const OIL_JUG_SVG = svgStart('0 0 72 98') + `
  <path d="M29 8h17v8l-3 6v12q15 7 17 25c2 15-5 28-23 28S12 74 14 59q2-18 17-25V22l-3-6Z" fill="${paper}" stroke="${rust}" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M29 12h17m-15 10h12M23 42q13 6 27 0M16 68q20 8 41 0" stroke="${rust}" stroke-width="1.2"/>
  <path d="M51 39q24-4 16 19-3 9-9 12" stroke="${rust}" stroke-width="2" stroke-linecap="round"/>
  <path d="M21 57q-4 12 2 20" stroke="${rust}" stroke-width="1" opacity=".4"/>
  <path d="M33 48q-9 11-6 16 7 10 14 0 3-5-8-16Z" fill="${rust}" fill-opacity=".16" stroke="${rust}" stroke-width="1.2"/>
  <path d="M25 89h25" stroke="${rust}" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

export const SUFGANIYOT_SVG = svgStart('0 0 132 62') + `
  <g transform="translate(76 30) rotate(9)">
    <ellipse cy="10" rx="30" ry="17" fill="${rust}" fill-opacity=".12" stroke="${rust}" stroke-width="1.4"/>
    <ellipse cy="2" rx="29" ry="17" fill="${paper}" stroke="${rust}" stroke-width="1.4"/>
    <path d="M-27 8q27 10 54 0" stroke="${rust}" stroke-width=".9" opacity=".55"/>
    <path d="M-4-1q4-5 8 0l-1 4h-6Z" fill="${rust}"/>
    <path d="M-18-3h2m6-5h2m8 0h2m8 5h2m-21 8h2m9 2h2" stroke="${rule}" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <g transform="translate(34 30) rotate(-7)">
    <ellipse cy="10" rx="29" ry="16" fill="${rust}" fill-opacity=".12" stroke="${rust}" stroke-width="1.4"/>
    <ellipse cy="1" rx="28" ry="17" fill="${paper}" stroke="${rust}" stroke-width="1.4"/>
    <path d="M-26 7q26 10 52 0" stroke="${rust}" stroke-width=".9" opacity=".55"/>
    <path d="M-4-2q4-5 8 0l-1 4h-6Z" fill="${rust}"/>
    <path d="M-18-4h2m6-5h2m8 0h2m8 5h2m-21 8h2m9 2h2" stroke="${rule}" stroke-width="1.8" stroke-linecap="round"/>
  </g>
</svg>`;
