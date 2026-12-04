import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    pubDatetime: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // Idioma del post. Les traduccions van a src/content/blog/<lang>/<slug>.md
    lang: z.enum(['en', 'es', 'ca']).default('en'),
    // Imatge de portada opcional (ruta relativa, p. ex. ../../assets/posts/<slug>/cover.jpg).
    // Si no n'hi ha, s'usa la primera imatge de src/assets/posts/<slug>/ o se'n genera una.
    cover: image().optional(),
    coverAlt: z.string().optional(),
  }),
});

export const collections = { blog };
