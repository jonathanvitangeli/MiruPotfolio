import { SUPABASE_URL, SUPABASE_CLAVE_PUBLICA } from '../js/config.js';

// Vercel llama a esto una vez por día. Hace una lectura mínima para que
// Supabase registre actividad: el plan gratis pausa el proyecto tras una semana sin uso.
export default async function handler(req, res) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/proyectos?select=id&limit=1`, { headers: { apikey: SUPABASE_CLAVE_PUBLICA } });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
  } catch {
    return res.status(502).json({ ok: false });
  }
}
