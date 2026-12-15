# Bazar Tiny – Bazar virtual

Escaparate estático de productos para comprar y enviar a Cuba. Cada producto tiene su propia página optimizada para SEO y enlaza a las tiendas donde se vende. No tiene backend, base de datos ni cuentas de usuario; los favoritos se guardan en el navegador del visitante (`localStorage`).

Está hecho con [Astro](https://astro.build): genera HTML estático, así que se puede publicar gratis en GitHub Pages, Vercel o Cloudflare Pages.

## Comandos

```bash
npm install       # una sola vez
npm run dev       # servidor local en http://localhost:4321
npm run build     # genera el sitio en dist/
npm run preview   # sirve dist/ para revisarlo
```

## Cómo cargar los productos

Los productos salen del Excel `src/data/productos.xlsx` (se lee directamente, no hace falta exportarlo). Se usa la hoja llamada **Productos** o, si no existe, la primera.

**Una fila por producto y plataforma.** Las filas con el mismo *Código del producto* se agrupan en una sola página de producto, con un botón de compra por plataforma.

| Columna | Obligatoria | Descripción |
|---|---|---|
| Código del producto | recomendada | Agrupa las filas del mismo producto. Si falta, se agrupa por título. |
| Título | sí | Nombre del producto. Es el título de la página en Google y forma la URL (`/producto/<titulo>/`), así que conviene que sea completo (ej. "Picadillo mixto sazonado Bravo 400 g"). |
| Descripción | recomendada | Texto de la ficha. Las primeras ~155 letras se usan como descripción en Google. |
| Plataforma | sí | Nombre de la tienda, se muestra en el botón "Comprar en …". |
| Link del producto | sí | Enlace a tu producto en esa plataforma. |
| Link de la imagen del producto | recomendada | Una o varias URLs separadas por `\|`. Se juntan las imágenes de todas las filas del producto. |
| Precio | no | Precio en esa plataforma. Si varía entre tiendas, se muestra "desde" el más bajo. |
| Familia | sí | Categoría (ej. Carnicos). |
| Subfamilia | no | Se muestra junto a la categoría y se usa en el buscador. |

Columnas opcionales que también se reconocen: `Descripción corta`, `Marca`, `Etiquetas` (separadas por `|`), `Destacado` (`si` para salir en la portada), `Slug` (para fijar la URL a mano). Cualquier otra columna se ignora. Mayúsculas y tildes en los nombres de columna dan igual.

**Importante:** la URL de cada producto sale del título. Si cambias el título de un producto ya publicado, cambia su URL y pierde el posicionamiento ganado; en ese caso rellena la columna `Slug` con la URL antigua.

### `src/data/categorias.csv`

`slug,nombre,descripcion,orden`. La descripción aparece en la página de la categoría y como meta descripción, así que conviene escribirla pensando en las búsquedas (ej. "Alimentos para enviar a Cuba…"). Si una familia del Excel no está aquí, se crea sola con el nombre tal como viene en el Excel.

### Datos del sitio

Nombre, eslogan, descripción, moneda, WhatsApp y correo: en `src/config.ts`. La imagen que sale al compartir en redes es `public/img/social.png` (1200×630).

## SEO incluido

- Una página estática por producto y por categoría, con título, meta descripción y URL canónica.
- Datos estructurados schema.org: `Product` con `Offer` por tienda, `BreadcrumbList`, `ItemList` y `WebSite` con buscador.
- Open Graph para que los enlaces se vean bien en WhatsApp y Facebook.
- `sitemap-index.xml` y `robots.txt` generados automáticamente.
- Imágenes con carga diferida; la página no necesita JavaScript para mostrarse.

Para que Google indexe el sitio, añade el dominio en [Google Search Console](https://search.google.com/search-console) y envía el sitemap (`https://tu-dominio/sitemap-index.xml`).

## Publicar

El sitio necesita saber su dirección pública para generar el sitemap y las URLs canónicas. Se indica con dos variables de entorno:

- `SITE_URL`: el dominio, ej. `https://bazar360.com` o `https://usuario.github.io`.
- `BASE_PATH`: solo para GitHub Pages **sin** dominio propio, ej. `/bazar-tiny-catalogo`. En cualquier otro caso, vacío.

### Opción A: Vercel o Cloudflare Pages (recomendada)

1. Sube el proyecto a un repositorio de GitHub.
2. Importa el repositorio en Vercel o Cloudflare Pages; detectan Astro solos (build `npm run build`, salida `dist`).
3. Añade la variable `SITE_URL` con el dominio final.
4. Opcional: conecta tu dominio propio desde su panel.

Cada `git push` vuelve a publicar el sitio.

### Opción B: GitHub Pages (configurada)

El repositorio es `vestefano/bazar-tiny-catalogo` y el sitio se publica en **https://vestefano.github.io/bazar-tiny-catalogo/**.

1. Una sola vez: en el repositorio, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que compila y publica. También se puede lanzar a mano desde la pestaña **Actions**.

La dirección y la ruta base ya están en el workflow. Si más adelante conectas un dominio propio, crea las variables `SITE_URL` (ej. `https://bazartiny.com`) y `BASE_PATH` (`/`) en **Settings → Secrets and variables → Actions → Variables**.

Nota: con una dirección de tipo `usuario.github.io/repo/`, Google no lee el `robots.txt` (solo lo busca en la raíz del dominio). El sitemap se puede enviar igual desde Search Console, pero para SEO conviene un dominio propio.

### Cloudflare delante (opcional)

Si el dominio está en Cloudflare, basta con apuntarlo a Vercel o GitHub Pages y dejar el proxy activado: da caché y HTTPS. No hace falta configurar nada más.
