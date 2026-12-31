import { crear, foto, leerProyectos } from './datos.js';

const aviso = document.getElementById('aviso');

try {
  const proyectos = await leerProyectos();
  aviso.textContent = proyectos.length ? '' : 'Todavía no hay proyectos publicados.';
  document.getElementById('grilla').append(...proyectos.map((p) =>
    crear('a', { href: `/proyecto.html?id=${p.id}` },
      crear('div', { className: 'marco' }, foto(p.imagenes[0])),
      crear('h2', { textContent: p.descripcion }),
      crear('p', { textContent: p.descripcion_larga || '' }))));
} catch (error) {
  console.error(error);
  aviso.textContent = 'No pudimos cargar los proyectos. Probá de nuevo en unos minutos.';
}
