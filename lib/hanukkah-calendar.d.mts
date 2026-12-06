export interface HanukkahCalendarOptions {
  /** Defaults to the visitor's Intl-resolved browser time zone. */
  timeZone?: string;
  /** Minutes after local midnight; default 1080 (18:00). */
  lightingMinutes?: number;
  /** Supplying both coordinates enables an approximate local sunset boundary. */
  latitude?: number;
  longitude?: number;
}

export interface HanukkahCalendarState {
  candles: number;
  shamash: boolean;
  /** Hebrew date at the selected artwork boundary, not a ritual-time service. */
  hebrewDate: string;
  hebrew: { day: number; month: string; year: number };
  label: string;
  /** ISO instant of the next candle-count change; may be next year's festival. */
  nextChangeAt: string | null;
  boundaryAt: string;
  boundaryLabel: string;
  mode: 'fixed' | 'sunset' | 'sunset-fallback';
  timeZone: string;
  localDate: string;
}

export function hanukkahState(now?: Date, options?: HanukkahCalendarOptions): HanukkahCalendarState;
export function sunsetForDate(
  civilDate: { year: number; month: number; day: number },
  options: { latitude: number; longitude: number; timeZone?: string }
): Date | null;
