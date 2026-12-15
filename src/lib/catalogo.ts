// Lee el Excel de productos (src/data/productos.xlsx) y categorias.csv en tiempo de compilación.
// No hay base de datos: cambiar el Excel y volver a compilar actualiza todo el sitio.
//
// Formato del Excel: una fila por producto y plataforma. Las filas con el mismo
// "Código del producto" se agrupan en un solo producto con un botón por plataforma.
import path from 'node:path';
import readXlsxFile from 'read-excel-file/node';
import Papa from 'papaparse';
import categoriasCsv from '../data/categorias.csv?raw';

export interface Tienda {
  nombre: string;
  url: string;
  precio: number | null;
}

export interface Producto {
  id: string; // slug de la URL
  codigo: string;
  nombre: string;
  categoria: string; // slug de la familia
  subfamilia: string;
  descripcionCorta: string;
  descripcion: string;
  precio: number | null; // el más bajo entre tiendas
  precioVaria: boolean; // true si las tiendas tienen precios distintos
  marca: string;
  etiquetas: string[];
  destacado: boolean;
  imagenes: string[];
  tiendas: Tienda[];
}

export interface Categoria {
  slug: string;
  nombre: string;
  descripcion: string;
  orden: number;
}

const ARCHIVO_PRODUCTOS = path.resolve('src/data/productos.xlsx');

export function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const normal = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Nombres de columna aceptados (sin tildes ni mayúsculas). El orden de las columnas da igual.
const COLUMNAS = {
  codigo: ['codigo del producto', 'codigo', 'sku'],
  slug: ['slug', 'url amigable'],
  url: ['link del producto', 'enlace del producto', 'url del producto'],
  imagen: ['link de la imagen del producto', 'link de la imagen', 'imagen', 'imagenes'],
  nombre: ['titulo', 'nombre'],
  descripcion: ['descripcion'],
  descripcionCorta: ['descripcion corta'],
  plataforma: ['plataforma', 'tienda'],
  precio: ['precio'],
  familia: ['familia', 'categoria'],
  subfamilia: ['subfamilia', 'subcategoria'],
  marca: ['marca'],
  etiquetas: ['etiquetas', 'palabras clave'],
  destacado: ['destacado'],
} as const;
type Campo = keyof typeof COLUMNAS;
type Fila = Partial<Record<Campo, string>> & { _fila: number };

const texto = (v: unknown): string => {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
};

const lista = (v: string | undefined) =>
  (v ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

const esSi = (v: string | undefined) => /^(si|sí|s|yes|y|1|true|x)$/i.test((v ?? '').trim());

function parsePrecio(v: string | undefined): number | null {
  if (!v) return null;
  const n = Number(v.replace(/[^0-9.,-]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

// Quita un "Descripción:" repetido al inicio del texto.
const limpiarDescripcion = (s: string) => s.replace(/^\s*descripci[oó]n\s*:\s*/i, '').trim();

function resumen(s: string, max = 155): string {
  const plano = s.replace(/\s+/g, ' ').trim();
  if (plano.length <= max) return plano;
  const corte = plano.slice(0, max);
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`;
}

async function leerExcel(): Promise<Fila[]> {
  const hojas = await readXlsxFile(ARCHIVO_PRODUCTOS);
  // Usa la hoja "Productos" si existe; si no, la primera.
  const hoja = hojas.find((h) => normal(h.sheet) === 'productos') ?? hojas[0];
  const [cabecera = [], ...filas] = hoja.data;

  const indice = new Map<Campo, number>();
  cabecera.forEach((celda, i) => {
    const h = normal(texto(celda));
    for (const [campo, nombres] of Object.entries(COLUMNAS) as [Campo, readonly string[]][]) {
      if (nombres.includes(h) && !indice.has(campo)) indice.set(campo, i);
    }
  });
  for (const req of ['nombre', 'plataforma', 'url'] as const) {
    if (!indice.has(req)) {
      throw new Error(
        `productos.xlsx: falta la columna "${COLUMNAS[req][0]}". Columnas encontradas: ${cabecera.map(texto).join(', ')}`,
      );
    }
  }

  return filas
    .map((celdas, i) => {
      const f: Fila = { _fila: i + 2 };
      for (const [campo, col] of indice) f[campo] = texto(celdas[col]);
      return f;
    })
    .filter((f) => f.nombre || f.url);
}

function agrupar(filas: Fila[]): Producto[] {
  const grupos = new Map<string, Fila[]>();
  for (const f of filas) {
    if (!f.nombre) throw new Error(`productos.xlsx fila ${f._fila}: falta el título.`);
    const clave = f.codigo || `titulo:${normal(f.nombre)}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }

  const usados = new Set<string>();
  const productos: Producto[] = [];
  for (const grupo of grupos.values()) {
    const primero = (campo: Campo) => grupo.map((f) => f[campo]).find(Boolean) ?? '';
    const codigo = primero('codigo');
    const nombre = primero('nombre');

    let id = slugify(primero('slug') || nombre);
    if (usados.has(id)) id = slugify(`${id}-${codigo || productos.length + 1}`);
    usados.add(id);

    const tiendas: Tienda[] = [];
    for (const f of grupo) {
      if (!f.url || !f.plataforma) continue;
      if (tiendas.some((t) => t.url === f.url)) continue;
      tiendas.push({ nombre: f.plataforma, url: f.url, precio: parsePrecio(f.precio) });
    }
    const precios = tiendas.map((t) => t.precio).filter((p): p is number => p != null);
    const imagenes = [...new Set(grupo.flatMap((f) => lista(f.imagen)))];
    const descripcion = limpiarDescripcion(primero('descripcion'));
    const subfamilia = primero('subfamilia');
    const etiquetas = [...new Set([...lista(primero('etiquetas')), ...(subfamilia ? [subfamilia] : [])])];

    productos.push({
      id,
      codigo,
      nombre,
      categoria: slugify(primero('familia') || 'otros'),
      subfamilia,
      descripcionCorta: primero('descripcionCorta') || resumen(descripcion || nombre),
      descripcion,
      precio: precios.length ? Math.min(...precios) : null,
      precioVaria: new Set(precios).size > 1,
      marca: primero('marca'),
      etiquetas,
      destacado: grupo.some((f) => esSi(f.destacado)),
      imagenes,
      tiendas,
    });
  }
  return productos;
}

function leerCsv(t: string): Record<string, string>[] {
  const res = Papa.parse<Record<string, string>>(t.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
    transform: (v) => (v ?? '').trim(),
  });
  if (res.errors.length) throw new Error(`categorias.csv (fila ${res.errors[0].row}): ${res.errors[0].message}`);
  return res.data;
}

function cargarCategorias(productos: Producto[], filas: Fila[]): Categoria[] {
  const definidas = leerCsv(categoriasCsv).map((f, i) => ({
    slug: slugify(f.slug || f.nombre),
    nombre: f.nombre || f.slug,
    descripcion: f.descripcion || '',
    orden: Number(f.orden) || 100 + i,
  }));
  // Familias del Excel que no están en categorias.csv se crean con el nombre tal cual viene.
  for (const p of productos) {
    if (!definidas.some((c) => c.slug === p.categoria)) {
      const original = filas.find((f) => slugify(f.familia || 'otros') === p.categoria)?.familia;
      definidas.push({ slug: p.categoria, nombre: original || 'Otros', descripcion: '', orden: 999 });
    }
  }
  return definidas
    .filter((c) => productos.some((p) => p.categoria === c.slug))
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
}

const filas = await leerExcel();
export const productos = agrupar(filas);
export const categorias = cargarCategorias(productos, filas);

export const categoriaPorSlug = (slug: string) => categorias.find((c) => c.slug === slug);
export const productosDeCategoria = (slug: string) => productos.filter((p) => p.categoria === slug);

export function relacionados(p: Producto, max = 4): Producto[] {
  return productos
    .filter((o) => o.id !== p.id)
    .map((o) => ({
      o,
      score:
        (o.categoria === p.categoria ? 3 : 0) +
        (o.subfamilia && o.subfamilia === p.subfamilia ? 2 : 0) +
        o.etiquetas.filter((e) => p.etiquetas.includes(e)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.o);
}
