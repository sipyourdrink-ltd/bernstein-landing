import { localizedHomeResponse } from '@/lib/localized-home';
import { getFeaturedPosts } from '@/lib/mdx';

export const dynamic = 'force-static';

export async function GET(): Promise<Response> {
  return localizedHomeResponse('zh-hans', await getFeaturedPosts());
}
