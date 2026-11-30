import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const FALLBACK_TITLE = '24/7 Literary & Classical Radio · −17 LUFS';

function cleanTitle(raw: string): string {
  return raw.split(' · ')[0]?.trim() || raw.trim() || FALLBACK_TITLE;
}

export async function GET() {
  try {
    const npRes = await fetch('https://patefona.com/nowplaying-world.json', {
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (npRes.ok && npRes.headers.get('content-type')?.includes('json')) {
      const np = (await npRes.json()) as { title?: string };
      if (np?.title) {
        return NextResponse.json(
          { live: true, title: cleanTitle(np.title) },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } },
        );
      }
    }
  } catch {
    // Fall back to Icecast JSON status.
  }

  try {
    const res = await fetch('https://patefona.com/status-json.xsl', {
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as {
        icestats?: { source?: Array<{ listenurl?: string; title?: string }> | { listenurl?: string; title?: string } };
      };
      const raw = data.icestats?.source;
      const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
      const main =
        list.find((s) => s.listenurl?.endsWith('/radio-world-warm.mp3')) ??
        list.find((s) => s.listenurl?.endsWith('/radio-world.mp3')) ??
        list[0];
      if (main?.title) {
        return NextResponse.json(
          { live: true, title: cleanTitle(main.title) },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } },
        );
      }
    }
  } catch {
    // Graceful fallback below.
  }

  return NextResponse.json(
    { live: false, title: FALLBACK_TITLE },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}
