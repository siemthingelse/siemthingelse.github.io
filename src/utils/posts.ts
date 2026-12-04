import { getCollection, type CollectionEntry } from 'astro:content';
import { DEFAULT_LANG, type Lang } from '../config';

export type Post = CollectionEntry<'blog'>;

/** Slug del post sense el prefix d'idioma ("es/el-meu-post" → "el-meu-post"). */
export function postSlug(post: Post): string {
  return post.id.replace(/^(en|es|ca)\//, '');
}

/** URL pública del post en el seu idioma. */
export function postUrl(post: Post): string {
  const lang = post.data.lang;
  return lang === DEFAULT_LANG ? `/posts/${postSlug(post)}/` : `/${lang}/posts/${postSlug(post)}/`;
}

/** Articles publicats (sense esborranys) d'un idioma, del més nou al més antic. */
export async function getPosts(lang: Lang = DEFAULT_LANG): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft && data.lang === lang);
  return posts.sort((a, b) => b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime());
}

/** Totes les versions publicades d'un post (inclosa la mateixa), ordenades en, es, ca. */
export async function getTranslations(post: Post): Promise<Post[]> {
  const slug = postSlug(post);
  const all = await getCollection('blog', (p) => !p.data.draft && postSlug(p) === slug);
  const order = ['en', 'es', 'ca'];
  return all.sort((a, b) => order.indexOf(a.data.lang) - order.indexOf(b.data.lang));
}

/** Tags amb el nombre d'articles, ordenats per ús. */
export function getTags(posts: Post[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Temps de lectura aproximat en minuts. */
export function readingTime(body: string | undefined): number {
  const words = (body ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
