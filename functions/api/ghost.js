// Défi fantôme : un joueur partage sa course du jour, son ami court contre son fantôme sur le même parcours
import { db } from './_db.js';
export async function onRequestGet({ request, env }) {
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } });
  const id = (new URL(request.url).searchParams.get('id') || '').toUpperCase(); if (!/^[A-Z0-9]{7}$/.test(id)) return J({ error: 'Lien de défi invalide' }, 400);
  const D = await db(env); if (!D) return J({ error: 'Base indisponible' }, 503);
  const g = await D.prepare(`SELECT name, seed, t, data FROM ghosts WHERE id=?1`).bind(id).first();
  if (!g) return J({ error: 'Défi introuvable' }, 404);
  let ghost = []; try { ghost = JSON.parse(g.data); } catch {}
  return J({ id, name: g.name, seed: g.seed, t: g.t, ghost });
}
