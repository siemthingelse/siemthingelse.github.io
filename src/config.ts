// Configuració central del blog. Canvia aquí el nom, la descripció i les xarxes.
export const SITE = {
  title: 'SIEMthing Else',
  tagline: "There's always something else to explore.",
  description:
    'Ciberseguridad, detección de amenazas, IoT local y automatización del hogar con Home Assistant.',
  author: 'Jordi',
  lang: 'es',
  locale: 'es-ES',
};

// Menú de navegació de la capçalera.
export const NAV = [
  { label: 'Inicio', href: '/' },
  { label: 'Artículos', href: '/posts/' },
  { label: 'Tags', href: '/tags/' },
  { label: 'Sobre mí', href: '/about/' },
];

// Xarxes socials del peu de pàgina.
// Per amagar-ne una, esborra-la de la llista.
export const SOCIALS = [
  { name: 'Instagram', href: 'https://www.instagram.com/siemthingelse/', icon: 'instagram' },
  { name: 'X', href: 'https://x.com/siemthingelse', icon: 'x' },
  { name: 'GitHub', href: 'https://github.com/siemthingelse', icon: 'github' },
  { name: 'RSS', href: '/rss.xml', icon: 'rss' },
] as const;

// Categories de la portada (icona + tag al qual enllacen).
export const CATEGORIES = [
  { name: 'Cybersecurity', tag: 'cybersecurity', icon: 'shield' },
  { name: 'IoT', tag: 'iot', icon: 'home' },
  { name: 'Homelab', tag: 'homelab', icon: 'chip' },
  { name: 'Experiments', tag: 'experiments', icon: 'wifi' },
] as const;
