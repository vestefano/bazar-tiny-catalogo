import { SITE } from '../config';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Ruta interna respetando el base path (necesario en GitHub Pages de proyecto). */
export function u(ruta = '/'): string {
  if (/^https?:\/\//.test(ruta)) return ruta;
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${BASE}${limpia}`;
}

/** URL absoluta (para canonical, Open Graph y JSON-LD). */
export function abs(ruta: string, site: URL | undefined): string {
  if (/^https?:\/\//.test(ruta)) return ruta;
  return new URL(u(ruta), site ?? 'https://example.com').href;
}

export function precio(n: number | null): string {
  if (n == null) return '';
  return new Intl.NumberFormat('es-US', { style: 'currency', currency: SITE.moneda }).format(n);
}

export const rutaProducto = (id: string) => u(`/producto/${id}/`);
export const rutaCategoria = (slug: string) => u(`/categoria/${slug}/`);
