import { translatedHomepage } from '@/lib/home-data';

export const dynamic = 'force-static';

export async function GET(): Promise<Response> {
  return translatedHomepage('zh-hans');
}
