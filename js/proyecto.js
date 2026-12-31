import { crear, foto, leerProyectos } from './datos.js';

const $ = (id) => document.getElementById(id);
const id = new URLSearchParams(location.search).get('id');
let fotos = [];
let actual = 0;

function mostrar(i) {
  actual = (i + fotos.length) % fotos.length;
  $('visorFoto').src = fotos[actual];
  $('visorFoto').alt = `${$('titulo').textContent}, foto ${actual + 1}`;
  $('cuenta').textContent = `${actual + 1} / ${fotos.length}`;
}

$('anterior').onclick = () => mostrar(actual - 1);
$('proxima').onclick = () => mostrar(actual + 1);
$('cerrar').onclick = () => $('visor').close();
$('visor').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') mostrar(actual - 1);
  if (e.key === 'ArrowRight') mostrar(actual + 1);
});

try {
  const proyectos = await leerProyectos();
  const pos = proyectos.findIndex((p) => String(p.id) === id);
  if (pos < 0) {
    $('titulo').textContent = 'No encontramos ese proyecto';
  } else {
    const p = proyectos[pos];
    fotos = p.imagenes;
    document.title = `${p.descripcion} | Miriam`;
    $('titulo').textContent = p.descripcion;
    $('texto').textContent = p.descripcion_larga || '';
    $('anterior').hidden = $('proxima').hidden = fotos.length < 2;
    $('fotos').append(...fotos.map((src, i) => {
      const boton = crear('button', { type: 'button' }, foto(src, `${p.descripcion}, foto ${i + 1}`));
      boton.onclick = () => { mostrar(i); $('visor').showModal(); };
      return boton;
    }));
    if (proyectos.length > 1) {
      const otro = proyectos[(pos + 1) % proyectos.length];
      $('siguiente').href = `/proyecto.html?id=${otro.id}`;
      $('siguiente').querySelector('strong').textContent = otro.descripcion;
      $('siguiente').hidden = false;
    }
  }
} catch (error) {
  console.error(error);
  $('titulo').textContent = 'No pudimos cargar el proyecto';
  $('texto').textContent = 'Probá de nuevo en unos minutos.';
}
