// Configuració central del blog. Canvia aquí el nom, la descripció i les xarxes.
export const SITE = {
  title: 'SIEMthing Else',
  tagline: "There's always something else to explore.",
  description:
    'Cybersecurity, threat detection, local IoT, homelab and home automation with Home Assistant.',
  author: 'Jordi',
  lang: 'en',
  locale: 'en-GB',
};

// Idiomes dels posts. L'anglès és el principal (llistats, RSS, tags);
// les versions en castellà i català es veuen des del selector de cada post.
export const LANGS = {
  en: { name: 'English', locale: 'en-GB', allPosts: '← all posts', minRead: 'min read', previous: '← previous', next: 'next →', readIn: 'Read in', onThisPage: 'On this page' },
  es: { name: 'Español', locale: 'es-ES', allPosts: '← todos los posts', minRead: 'min de lectura', previous: '← anterior', next: 'siguiente →', readIn: 'Leer en', onThisPage: 'En esta página' },
  ca: { name: 'Català', locale: 'ca-ES', allPosts: '← tots els posts', minRead: 'min de lectura', previous: '← anterior', next: 'següent →', readIn: 'Llegeix en', onThisPage: 'En aquesta pàgina' },
} as const;
export type Lang = keyof typeof LANGS;
export const DEFAULT_LANG: Lang = 'en';

// Menú de navegació de la capçalera.
export const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Posts', href: '/posts/' },
  { label: 'Tags', href: '/tags/' },
  { label: 'About', href: '/about/' },
];

// Xarxes socials del peu de pàgina.
// Per amagar-ne una, esborra-la de la llista.
export const SOCIALS = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/jordi-auladell-rosell/', icon: 'linkedin' },
  { name: 'Instagram', href: 'https://www.instagram.com/siemthingelse/', icon: 'instagram' },
  { name: 'X', href: 'https://x.com/siemthingelse', icon: 'x' },
  { name: 'GitHub', href: 'https://github.com/siemthingelse', icon: 'github' },
] as const;

// Categories de la portada (icona + tag al qual enllacen).
export const CATEGORIES = [
  { name: 'Cybersecurity', tag: 'cybersecurity', icon: 'shield' },
  { name: 'IoT', tag: 'iot', icon: 'home' },
  { name: 'Homelab', tag: 'homelab', icon: 'chip' },
  { name: 'Experiments', tag: 'experiments', icon: 'wifi' },
] as const;

// Google Analytics 4. Posa aquí el teu "Measurement ID" (format G-XXXXXXXXXX).
// Si el deixes buit, no es carrega res d'Analytics ni surt el bàner de cookies.
export const GA_MEASUREMENT_ID = 'G-BB8HQ65G9M';
