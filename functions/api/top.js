// Classement public : étape la plus loin atteinte, puis meilleur score. Nom affiché : prénom + initiale.
import { db, CORS } from './_db.js';
const short = (n) => { const p = String(n || '').trim().split(/\s+/); return (p[0] || 'Joueur').slice(0, 14) + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : ''); };
export const onRequestOptions = () => new Response(null, { headers: CORS });
export async function onRequestGet({ request, env }) {
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const D = await db(env); if (!D) return J({ error: 'no db' }, 503);
  const pid = new URL(request.url).searchParams.get('pid') || '';
  const top = await D.prepare(`SELECT pid, name, best_stage, best_score, races FROM players WHERE best_stage > 0 OR best_score > 0 ORDER BY best_stage DESC, best_score DESC, first ASC LIMIT 30`).all();
  let me = null;
  if (pid) {
    const m = await D.prepare(`SELECT best_stage, best_score, first FROM players WHERE pid = ?1`).bind(pid).first();
    if (m) { const r = await D.prepare(`SELECT COUNT(*) n FROM players WHERE best_stage > ?1 OR (best_stage = ?1 AND (best_score > ?2 OR (best_score = ?2 AND first < ?3)))`).bind(m.best_stage, m.best_score, m.first).first(); me = { rank: r.n + 1, stage: m.best_stage, score: m.best_score }; }
  }
  const total = await D.prepare(`SELECT COUNT(*) n FROM players`).first();
  return J({ top: top.results.map((p, i) => ({ rank: i + 1, name: short(p.name), stage: p.best_stage, score: p.best_score, me: p.pid === pid })), me, total: total.n });
}
