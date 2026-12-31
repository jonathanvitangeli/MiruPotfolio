# Portfolio de Miriam

Sitio en Vite, con proyectos e imágenes en Supabase (plan gratis) y publicación en Vercel.

## Ver el sitio en tu máquina

    npm install
    npm run dev

## Base de datos

El proyecto de Supabase ya existe: https://supabase.com/dashboard/project/udhunepzcgvjfkiidgoo
Las tablas, el espacio para fotos y los permisos ya están creados (`supabase/esquema.sql` es la copia de referencia).

Para dar acceso al panel (`/admin.html`):

1. En Authentication > Users > Add user, creá la cuenta de quien administra.
2. En SQL Editor, ejecutá `supabase/dar-acceso.sql` con ese email.

La dirección y la clave pública están en `js/config.js`. No hace falta configurar variables de entorno.

## Publicar

Vercel publica solo cada cambio que llega a `main`.

## Límites del plan gratis de Supabase

500 MB de base, 1 GB de archivos y 5 GB de tráfico por mes, sin copias de seguridad automáticas.
Tras una semana sin actividad el proyecto se pausa. `api/ping.js` hace una lectura diaria
desde Vercel para evitarlo; si igual se pausa, se reactiva desde el panel de Supabase.

El panel achica las fotos a 1800 px antes de subirlas para cuidar esos límites.
