import type { ImageMetadata } from 'astro';
import { postSlug, type Post } from './posts';

// Totes les imatges que l'Idea Studio desa a src/assets/posts/<slug>/
const files = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/posts/*/*.{jpg,jpeg,png,webp,avif,gif}',
  { eager: true },
);

export interface Cover {
  image: ImageMetadata;
  alt: string;
  /** true si ve del frontmatter (`cover:`), false si s'ha agafat de la carpeta del post. */
  explicit: boolean;
}

/** Portada d'un post: `cover` del frontmatter, o la primera imatge de la seva carpeta. */
export function getCover(post: Post): Cover | undefined {
  const alt = post.data.coverAlt ?? post.data.title;
  if (post.data.cover) return { image: post.data.cover, alt, explicit: true };
  const prefix = `/src/assets/posts/${postSlug(post)}/`;
  const key = Object.keys(files).sort().find((k) => k.startsWith(prefix));
  return key ? { image: files[key].default, alt, explicit: false } : undefined;
}

/** Hash petit i estable per generar portades diferents per a cada post. */
export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
