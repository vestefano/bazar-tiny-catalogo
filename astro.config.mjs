// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL: dominio público final (p. ej. https://bazar360.com).
// BASE_PATH: solo si se publica en https://usuario.github.io/<repo>/ (p. ej. /bazar-tiny-catalogo).
// En Vercel, Cloudflare Pages o con dominio propio, BASE_PATH se deja vacío.
const site = process.env.SITE_URL || 'https://example.com';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    // La página de favoritos es personal (noindex), así que no va al sitemap.
    sitemap({ filter: (page) => !page.includes('/favoritos/') }),
  ],
  build: { format: 'directory' },
});
