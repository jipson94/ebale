// Données pour la page admin, protégées par le mot de passe ADMIN_PASS (variable chiffrée du projet Cloudflare)
import { db } from './_db.js';
const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
export async function onRequestGet({ request, env }) {
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (!env.ADMIN_PASS) return J({ error: 'ADMIN_PASS non configuré' }, 503);
  if (!same(request.headers.get('x-admin-key') || '', env.ADMIN_PASS)) return J({ error: 'Mot de passe incorrect' }, 401);
  const D = await db(env); if (!D) return J({ error: 'Base DB non liée' }, 503);
  const [p, f, r, st] = await D.batch([
    D.prepare(`SELECT * FROM players ORDER BY last DESC LIMIT 2000`),
    D.prepare(`SELECT * FROM feedback ORDER BY at DESC LIMIT 1000`),
    D.prepare(`SELECT stage, COUNT(*) n, SUM(pos=1) wins FROM races GROUP BY stage ORDER BY stage`),
    D.prepare(`SELECT step, COUNT(*) n FROM steps GROUP BY step`),
  ]);
  return J({ players: p.results, feedback: f.results, stages: r.results, steps: st.results, now: Date.now() });
}
