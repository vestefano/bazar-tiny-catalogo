// Lista de deseos guardada solo en el navegador del visitante (localStorage).
const CLAVE = 'bazartiny:favoritos';
export const EVENTO = 'favoritos:cambio';

export function leer(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function guardar(ids: string[]) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ids));
  } catch {
    /* modo privado o almacenamiento lleno: se ignora */
  }
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: ids }));
}

export function alternar(id: string): boolean {
  const ids = leer();
  const i = ids.indexOf(id);
  if (i >= 0) ids.splice(i, 1);
  else ids.unshift(id);
  guardar(ids);
  return i < 0;
}

export function vaciar() {
  guardar([]);
}

function pintar() {
  const ids = new Set(leer());
  document.querySelectorAll<HTMLButtonElement>('[data-wish]').forEach((b) => {
    const activo = ids.has(b.dataset.wish!);
    b.setAttribute('aria-pressed', String(activo));
    const label = b.querySelector('[data-wish-label]');
    if (label) label.textContent = activo ? 'Guardado en favoritos' : 'Guardar en favoritos';
  });
  document.querySelectorAll<HTMLElement>('[data-wish-count]').forEach((el) => {
    el.textContent = String(ids.size);
    el.hidden = ids.size === 0;
  });
}

export function initWishlist() {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-wish]');
    if (!b) return;
    e.preventDefault();
    alternar(b.dataset.wish!);
  });
  window.addEventListener(EVENTO, pintar);
  // Sincroniza si se cambia la lista en otra pestaña.
  window.addEventListener('storage', (e) => e.key === CLAVE && pintar());
  pintar();
}
