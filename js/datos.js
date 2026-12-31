import { supabase } from './supabaseClient.js';

// Todos los proyectos, en el orden elegido desde el panel.
export async function leerProyectos() {
  const { data, error } = await supabase
    .from('proyectos')
    .select('id, descripcion, descripcion_larga, imagenes, orden')
    .order('orden')
    .order('id', { ascending: false });
  if (error) throw error;
  return data.map((p) => ({ ...p, imagenes: Array.isArray(p.imagenes) ? p.imagenes : [] }));
}

export function crear(etiqueta, props = {}, ...hijos) {
  const el = Object.assign(document.createElement(etiqueta), props);
  el.append(...hijos);
  return el;
}

// Imagen que deja ver el fondo gris si la foto falta o no carga.
export function foto(src, alt = '') {
  if (!src) return '';
  const img = crear('img', { alt, loading: 'lazy', src });
  img.addEventListener('error', () => img.remove());
  return img;
}
