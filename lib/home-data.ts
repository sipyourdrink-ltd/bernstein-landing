import { getFeaturedPosts, getPostCount } from '@/lib/mdx';
import { fetchPackageStats } from '@/lib/pkg-stats';
import { localizedHomeResponse } from '@/lib/localized-home';
import type { TranslatedIntro } from '@/lib/intro-locales';

export async function translatedHomepage(id: TranslatedIntro['id']): Promise<Response> {
  const [posts, postCount, stats] = await Promise.all([
    getFeaturedPosts(), getPostCount(), fetchPackageStats(),
  ]);
  return localizedHomeResponse(id, posts, { ...stats, postCount });
}
