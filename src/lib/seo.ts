// Datos estructurados (schema.org) para que Google entienda productos, categorías y migas de pan.
import { SITE } from '../config';
import type { Categoria, Producto } from './catalogo';
import { abs } from './url';

type Site = URL | undefined;

export function ldOrganizacion(site: Site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.nombre,
    description: SITE.descripcion,
    inLanguage: SITE.idioma,
    url: abs('/', site),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${abs('/catalogo/', site)}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function ldMigas(items: { nombre: string; href: string }[], site: Site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.nombre,
      item: abs(it.href, site),
    })),
  };
}

export function ldProducto(p: Producto, cat: Categoria | undefined, site: Site) {
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': abs(`/producto/${p.id}/`, site),
    name: p.nombre,
    description: p.descripcion || p.descripcionCorta,
    sku: p.id,
    url: abs(`/producto/${p.id}/`, site),
    image: p.imagenes.map((i) => abs(i, site)),
  };
  if (cat) ld.category = cat.nombre;
  if (p.marca) ld.brand = { '@type': 'Brand', name: p.marca };
  const ofertas = p.tiendas.filter((t) => (t.precio ?? p.precio) != null);
  if (ofertas.length) {
    ld.offers = ofertas.map((t) => ({
      '@type': 'Offer',
      url: t.url,
      price: (t.precio ?? p.precio)!.toFixed(2),
      priceCurrency: SITE.moneda,
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: t.nombre },
    }));
  }
  return ld;
}

export function ldListado(nombre: string, lista: Producto[], site: Site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: nombre,
    itemListElement: lista.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: abs(`/producto/${p.id}/`, site),
      name: p.nombre,
    })),
  };
}
