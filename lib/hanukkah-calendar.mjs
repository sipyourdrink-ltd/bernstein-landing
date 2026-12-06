/* Browser-only calendar: no network, location lookup, storage, or dependencies.
 * The artwork advances at 18:00 local time unless coordinates are supplied.
 * Coordinates enable an approximate sunset, not religious lighting-time advice.
 * Calendar references: https://www.hebcal.com/holidays/chanukah
 * Solar equations: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */
const khDayMs = 86400000;
const khDegree = Math.PI / 180;
const khHebrewFormatter = new Intl.DateTimeFormat('en-US-u-ca-hebrew-nu-latn', {
  timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric'
});

function khCivilOrdinal(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.getTime() / khDayMs;
}

function khGregorianFormatter(timeZone) {
  return new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
}

function khParts(instant, formatter) {
  const parts = {};
  for (const part of formatter.formatToParts(instant)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return parts;
}

function khOrdinalOfParts(parts) {
  return khCivilOrdinal(parts.year, parts.month, parts.day);
}

function khWallValue(parts) {
  return khOrdinalOfParts(parts) * khDayMs +
    parts.hour * 3600000 + parts.minute * 60000 + parts.second * 1000;
}

function khHebrewAt(ordinal) {
  const parts = {};
  const date = new Date(ordinal * khDayMs + khDayMs / 2);
  for (const part of khHebrewFormatter.formatToParts(date)) {
    if (part.type === 'month') parts.month = part.value;
    if (part.type === 'year' || part.type === 'day') parts[part.type] = Number(part.value);
  }
  return parts;
}

function khIsFirstDay(ordinal) {
  const hebrew = khHebrewAt(ordinal);
  return hebrew.month === 'Kislev' && hebrew.day === 25;
}

// Resolve a wall time through Intl offsets, not the computer's own time zone.
// In a DST fold use its first occurrence; in a gap shift forward by the gap.
function khWallInstant(ordinal, minutes, formatter) {
  const target = ordinal * khDayMs + minutes * 60000;
  const offsets = new Set();
  for (const adjustment of [-2, -1, 0, 1, 2]) {
    const sample = target + adjustment * khDayMs;
    offsets.add(khWallValue(khParts(sample, formatter)) - sample);
  }
  const candidates = [...offsets].map(offset => target - offset);
  const exact = candidates.filter(instant => khWallValue(khParts(instant, formatter)) === target);
  if (exact.length) return Math.min(...exact);
  const later = candidates.map(instant => ({ instant, parts: khParts(instant, formatter) }))
    .filter(({ parts }) => khOrdinalOfParts(parts) === ordinal && khWallValue(parts) > target)
    .sort((a, b) => khWallValue(a.parts) - khWallValue(b.parts) || a.instant - b.instant);
  return later.length ? later[0].instant : null;
}

function khValidCoordinates(latitude, longitude) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) &&
    latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

// NOAA's general solar-position approximation; 90.833° includes standard
// refraction and solar-disc correction. Actual horizon/weather/elevation vary.
function khSolarCandidate(baseOrdinal, latitude, longitude) {
  let estimate = baseOrdinal * khDayMs + khDayMs / 2;
  const lat = latitude * khDegree;
  for (let iteration = 0; iteration < 3; iteration++) {
    const date = new Date(estimate);
    const year = date.getUTCFullYear();
    const yearStart = khCivilOrdinal(year, 1, 1);
    const yearLength = khCivilOrdinal(year + 1, 1, 1) - yearStart;
    const dayFraction = (estimate / khDayMs - yearStart) - 0.5;
    const gamma = 2 * Math.PI / yearLength * dayFraction;
    const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma)
      - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma)
      - 0.040849 * Math.sin(2 * gamma));
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
    const cosHourAngle = Math.cos(90.833 * khDegree) / (Math.cos(lat) * Math.cos(decl))
      - Math.tan(lat) * Math.tan(decl);
    if (!Number.isFinite(cosHourAngle) || cosHourAngle < -1 || cosHourAngle > 1) return null;
    const hourAngle = Math.acos(cosHourAngle) / khDegree;
    const utcMinutes = 720 - 4 * (longitude - hourAngle) - eqTime;
    // Keep negative/overflow UTC minutes: wrapping them loses the civil date
    // near the International Date Line and in large-offset time zones.
    estimate = baseOrdinal * khDayMs + utcMinutes * 60000;
  }
  return Math.round(estimate / 1000) * 1000;
}

function khSunsetAt(ordinal, formatter, latitude, longitude) {
  if (!khValidCoordinates(latitude, longitude)) return null;
  const candidates = [];
  for (let offset = -2; offset <= 2; offset++) {
    const instant = khSolarCandidate(ordinal + offset, latitude, longitude);
    if (instant !== null && khOrdinalOfParts(khParts(instant, formatter)) === ordinal) {
      candidates.push(instant);
    }
  }
  return candidates.length ? Math.min(...candidates) : null;
}

function khClockLabel(instant, formatter) {
  const parts = khParts(instant, formatter);
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
}

function khBoundaryAt(ordinal, formatter, options) {
  const requested = options.latitude !== undefined || options.longitude !== undefined;
  const sunset = requested ? khSunsetAt(ordinal, formatter, options.latitude, options.longitude) : null;
  const instant = sunset ?? khWallInstant(ordinal, options.lightingMinutes, formatter);
  const mode = !requested ? 'fixed' : sunset !== null ? 'sunset' : 'sunset-fallback';
  const clock = instant === null ? 'unavailable' : `${khClockLabel(instant, formatter)} local time`;
  const boundaryLabel = mode === 'sunset' ? `Approx. sunset · ${clock}`
    : mode === 'sunset-fallback' ? `${clock} · sunset unavailable` : clock;
  return { instant, mode, boundaryLabel };
}

/** Approximate sunset for one civil date in an explicit time zone; null if none.
 * @param {{year:number,month:number,day:number}} civilDate
 * @param {{latitude:number,longitude:number,timeZone?:string}} options
 * @returns {Date|null}
 */
export function sunsetForDate(civilDate, options = {}) {
  const { year, month, day } = civilDate;
  if (![year, month, day].every(Number.isInteger)) throw new RangeError('Invalid civil date.');
  const ordinal = khCivilOrdinal(year, month, day);
  const date = new Date(ordinal * khDayMs);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) {
    throw new RangeError('Invalid civil date.');
  }
  const timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
  const instant = khSunsetAt(ordinal, khGregorianFormatter(timeZone), options.latitude, options.longitude);
  return instant === null ? null : new Date(instant);
}

/** Pure display state. Browser time zone is the default; no 2026-only constants.
 * Hebrew dates use the selected evening boundary. All day arithmetic uses
 * Gregorian civil-date ordinals, never elapsed local milliseconds / 24 hours.
 * nextChangeAt means the next candle-count change (possibly next year's start).
 * @param {Date} now
 * @param {{timeZone?:string,lightingMinutes?:number,latitude?:number,longitude?:number}} options
 */
export function hanukkahState(now = new Date(), options = {}) {
  const instant = now instanceof Date ? now.getTime() : NaN;
  if (!Number.isFinite(instant)) throw new RangeError('A valid Date is required.');
  const lightingMinutes = options.lightingMinutes ?? 1080;
  if (!Number.isInteger(lightingMinutes) || lightingMinutes < 0 || lightingMinutes >= 1440) {
    throw new RangeError('lightingMinutes must be an integer from 0 to 1439.');
  }
  const timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
  const formatter = khGregorianFormatter(timeZone);
  const settings = { ...options, lightingMinutes };
  const local = khParts(instant, formatter);
  const ordinal = khOrdinalOfParts(local);
  const boundary = khBoundaryAt(ordinal, formatter, settings);
  if (boundary.instant === null) throw new RangeError('Cannot resolve the evening boundary.');
  const effectiveOrdinal = ordinal + (instant >= boundary.instant ? 1 : 0);
  const hebrew = khHebrewAt(effectiveOrdinal);
  let candles = 0;
  // Searching only eight civil dates automatically handles both lengths of
  // Kislev and a festival crossing a Gregorian month or year boundary.
  for (let daysSinceStart = 0; daysSinceStart < 8; daysSinceStart++) {
    if (khIsFirstDay(effectiveOrdinal - daysSinceStart)) { candles = daysSinceStart + 1; break; }
  }
  let nextChange = null;
  if (candles > 0) {
    const nextOrdinal = ordinal + (instant >= boundary.instant ? 1 : 0);
    nextChange = khBoundaryAt(nextOrdinal, formatter, settings).instant;
  } else {
    // A Hebrew year is shorter than 400 civil days, including a leap year.
    for (let offset = 0; offset < 400; offset++) {
      const festivalDay = effectiveOrdinal + offset;
      if (khIsFirstDay(festivalDay)) {
        const candidate = khBoundaryAt(festivalDay - 1, formatter, settings).instant;
        if (candidate !== null && candidate > instant) { nextChange = candidate; break; }
      }
    }
  }
  return {
    candles,
    shamash: candles > 0,
    hebrewDate: `${hebrew.day} ${hebrew.month} ${hebrew.year}`,
    hebrew,
    label: candles ? `Hanukkah · night ${candles} of 8` : 'Outside Hanukkah',
    nextChangeAt: nextChange === null ? null : new Date(nextChange).toISOString(),
    boundaryAt: new Date(boundary.instant).toISOString(),
    boundaryLabel: boundary.boundaryLabel,
    mode: boundary.mode,
    timeZone: formatter.resolvedOptions().timeZone,
    localDate: `${String(local.year).padStart(4, '0')}-${String(local.month).padStart(2, '0')}-${String(local.day).padStart(2, '0')}`
  };
}
