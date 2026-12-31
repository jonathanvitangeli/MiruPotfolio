import { supabase } from './supabaseClient.js';
import { crear, foto, leerProyectos } from './datos.js';

const $ = (id) => document.getElementById(id);
const BUCKET = 'proyectos';
const LADO_MAXIMO = 1800;

let proyectos = [];
let editando = null; // proyecto abierto en el editor; null si es nuevo
let fotos = [];      // [{ url }] ya subidas o [{ archivo, url }] por subir
let arrastrado = null;
let ocupado = false;

function avisar(texto, esError = false) {
  $('estado').textContent = texto;
  $('estado').classList.toggle('error', esError);
}

function boton(texto, etiqueta, accion, desactivado = false) {
  const b = crear('button', { type: 'button', className: 'enlace', textContent: texto, disabled: desactivado, onclick: accion });
  b.setAttribute('aria-label', etiqueta);
  return b;
}

// ---------- Sesión ----------

async function entrar() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return verIngreso();
  const { data: esAdmin, error } = await supabase.rpc('es_admin');
  if (error || !esAdmin) {
    await supabase.auth.signOut({ scope: 'local' });
    verIngreso();
    return avisar(error ? 'No pudimos verificar tu acceso. Probá de nuevo.' : 'Esta cuenta no tiene permiso para administrar.', true);
  }
  $('ingreso').hidden = true;
  $('gestion').hidden = $('salir').hidden = false;
  avisar('');
  await recargar();
}

function verIngreso() {
  $('ingreso').hidden = false;
  $('gestion').hidden = $('salir').hidden = true;
}

$('ingreso').onsubmit = async (e) => {
  e.preventDefault();
  avisar('Entrando…');
  const { error } = await supabase.auth.signInWithPassword({ email: $('email').value.trim(), password: $('clave').value });
  if (error) {
    return avisar(error.code === 'invalid_credentials' ? 'El email o la contraseña no coinciden.' : 'No pudimos entrar. Probá de nuevo.', true);
  }
  $('clave').value = '';
  await entrar();
};

$('salir').onclick = async () => {
  await supabase.auth.signOut({ scope: 'local' });
  verIngreso();
  avisar('');
};

// ---------- Lista ----------

async function recargar() {
  try {
    proyectos = await leerProyectos();
    pintarLista();
  } catch (error) {
    console.error(error);
    avisar('No pudimos cargar los proyectos. Recargá la página.', true);
  }
}

function pintarLista() {
  const busqueda = $('buscar').value.trim().toLowerCase();
  const visibles = proyectos.filter((p) => p.descripcion.toLowerCase().includes(busqueda));
  const ordenable = !busqueda; // con un filtro activo las posiciones no son las reales

  $('lista').replaceChildren(...visibles.map((p) => {
    const i = proyectos.indexOf(p);
    const n = p.imagenes.length;
    const li = crear('li', { draggable: ordenable },
      crear('div', { className: 'mini' }, foto(p.imagenes[0])),
      crear('div', {}, crear('strong', { textContent: p.descripcion }), crear('small', { textContent: n === 1 ? '1 foto' : `${n} fotos` })),
      crear('div', { className: 'botones' },
        boton('Subir', `Subir ${p.descripcion}`, () => mover(i, i - 1), !ordenable || i === 0),
        boton('Bajar', `Bajar ${p.descripcion}`, () => mover(i, i + 1), !ordenable || i === proyectos.length - 1),
        boton('Editar', `Editar ${p.descripcion}`, () => abrirEditor(p)),
        boton('Eliminar', `Eliminar ${p.descripcion}`, () => eliminar(p))));
    li.ondragstart = () => { arrastrado = i; li.classList.add('arrastrando'); };
    li.ondragend = () => { arrastrado = null; li.classList.remove('arrastrando'); };
    li.ondragover = (e) => { if (arrastrado !== null) e.preventDefault(); };
    li.ondrop = (e) => { e.preventDefault(); if (arrastrado !== null && arrastrado !== i) mover(arrastrado, i); };
    return li;
  }));
  if (!visibles.length) $('lista').append(crear('li', { textContent: proyectos.length ? 'Ningún proyecto coincide.' : 'Todavía no hay proyectos.' }));
}

$('buscar').oninput = pintarLista;

async function mover(desde, hasta) {
  if (ocupado) return;
  ocupado = true;
  proyectos.splice(hasta, 0, proyectos.splice(desde, 1)[0]);
  pintarLista();
  avisar('Guardando el orden…');
  const cambios = proyectos.map((p, orden) => ({ p, orden })).filter(({ p, orden }) => p.orden !== orden);
  const respuestas = await Promise.all(cambios.map(({ p, orden }) => supabase.from('proyectos').update({ orden }).eq('id', p.id).select('id')));
  ocupado = false;
  if (respuestas.some((r) => r.error || !r.data.length)) {
    await recargar();
    return avisar('No se pudo guardar el orden. Probá de nuevo.', true);
  }
  cambios.forEach(({ p, orden }) => { p.orden = orden; });
  avisar('Orden guardado.');
}

async function eliminar(p) {
  if (!confirm(`¿Eliminar "${p.descripcion}" y sus fotos? No se puede deshacer.`)) return;
  const { data, error } = await supabase.from('proyectos').delete().eq('id', p.id).select('id');
  if (error || !data.length) return avisar('No se pudo eliminar. Probá de nuevo.', true);
  await borrarFotos(p.imagenes);
  await recargar();
  avisar('Proyecto eliminado.');
}

// ---------- Editor ----------

function abrirEditor(p) {
  editando = p;
  fotos = (p?.imagenes || []).map((url) => ({ url }));
  $('formulario').reset();
  $('editorTitulo').textContent = p ? 'Editar proyecto' : 'Nuevo proyecto';
  $('titulo').value = p?.descripcion || '';
  $('texto').value = p?.descripcion_larga || '';
  $('errorEditor').textContent = '';
  pintarFotos();
  $('editor').showModal();
}

function pintarFotos() {
  $('miniaturas').replaceChildren(...fotos.map((f, i) => crear('li', {},
    crear('div', { className: 'mini' }, foto(f.url)),
    crear('div', { className: 'botones' },
      boton('Antes', `Adelantar foto ${i + 1}`, () => { fotos.splice(i - 1, 0, fotos.splice(i, 1)[0]); pintarFotos(); }, i === 0),
      boton('Quitar', `Quitar foto ${i + 1}`, () => { fotos.splice(i, 1); pintarFotos(); })))));
}

$('nuevo').onclick = () => abrirEditor(null);
$('cancelar').onclick = () => $('editor').close();
$('editor').addEventListener('cancel', (e) => { if (ocupado) e.preventDefault(); });
$('archivos').onchange = () => {
  fotos.push(...[...$('archivos').files].map((archivo) => ({ archivo, url: URL.createObjectURL(archivo) })));
  $('archivos').value = '';
  pintarFotos();
};

$('formulario').onsubmit = async (e) => {
  e.preventDefault();
  const titulo = $('titulo').value.trim();
  if (!titulo) { $('errorEditor').textContent = 'Escribí un título.'; return; }
  if (ocupado) return;
  ocupado = true;
  $('guardar').disabled = $('cancelar').disabled = true;
  $('errorEditor').textContent = '';
  const subidas = [];
  try {
    const imagenes = [];
    for (const [i, f] of fotos.entries()) {
      if (f.archivo) {
        $('guardar').textContent = `Subiendo foto ${i + 1} de ${fotos.length}…`;
        const url = await subirFoto(f.archivo);
        subidas.push(url);
        imagenes.push(url);
      } else {
        imagenes.push(f.url);
      }
    }
    const fila = { descripcion: titulo, descripcion_larga: $('texto').value.trim(), imagenes };
    const consulta = editando
      ? supabase.from('proyectos').update({ ...fila, updated_at: new Date().toISOString() }).eq('id', editando.id)
      : supabase.from('proyectos').insert({ ...fila, orden: Math.min(0, ...proyectos.map((p) => p.orden)) - 1 });
    const { data, error } = await consulta.select('id');
    if (error) throw error;
    if (!data.length) throw new Error('La base no aceptó el cambio');
    // Recién ahora es seguro borrar las fotos que se quitaron.
    if (editando) await borrarFotos(editando.imagenes.filter((url) => !imagenes.includes(url)));
    $('editor').close();
    await recargar();
    avisar('Proyecto guardado.');
  } catch (error) {
    console.error(error);
    await borrarFotos(subidas);
    $('errorEditor').textContent = error.mensaje || 'No se pudo guardar. Tus cambios siguen acá: probá de nuevo.';
  } finally {
    ocupado = false;
    $('guardar').disabled = $('cancelar').disabled = false;
    $('guardar').textContent = 'Guardar';
  }
};

// ---------- Fotos ----------

async function achicar(archivo) {
  let mapa;
  try {
    mapa = await createImageBitmap(archivo);
  } catch {
    throw Object.assign(new Error('Formato no soportado'), { mensaje: `No se puede leer "${archivo.name}". Usá JPG, PNG o WebP.` });
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
  const lienzo = crear('canvas', { width: Math.round(mapa.width * escala), height: Math.round(mapa.height * escala) });
  lienzo.getContext('2d').drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  mapa.close();
  // Safari no genera WebP y devuelve PNG, por eso se usa el tipo real del resultado.
  return new Promise((ok) => lienzo.toBlob(ok, 'image/webp', 0.82));
}

async function subirFoto(archivo) {
  let blob = await achicar(archivo);
  if (blob.type !== 'image/webp') blob = archivo.size <= 5242880 && archivo.type === 'image/jpeg' ? archivo : blob;
  const nombre = `${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
  const { error } = await supabase.storage.from(BUCKET).upload(nombre, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(nombre).data.publicUrl;
}

async function borrarFotos(urls) {
  const marca = `/object/public/${BUCKET}/`;
  const nombres = urls.filter((u) => u.includes(marca)).map((u) => decodeURIComponent(u.split(marca)[1]));
  if (!nombres.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(nombres);
  if (error) console.warn('Quedaron fotos sin borrar en Storage:', error);
}

await entrar();
