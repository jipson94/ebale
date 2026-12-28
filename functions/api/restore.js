// Récupération d'une partie sur un autre appareil grâce au code joueur
import { db, CORS } from './_db.js';
export const onRequestOptions = () => new Response(null, { headers: CORS });
export async function onRequestGet({ request, env }) {
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const code = (new URL(request.url).searchParams.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 7) return J({ error: 'Code invalide' }, 400);
  const D = await db(env); if (!D) return J({ error: 'Service indisponible' }, 503);
  const r = await D.prepare(`SELECT pid, code, data FROM saves WHERE code = ?1`).bind(code).first();
  if (!r) return J({ error: 'Aucun joueur avec ce code' }, 404);
  return J({ pid: r.pid, code: r.code, data: r.data });
}
