// Reçoit les évènements du jeu : hello (inscription / lancement), beat (temps de jeu), race (fin de course), fb (avis)
import { db, CORS } from './_db.js';
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
export const onRequestOptions = () => new Response(null, { headers: CORS });
export async function onRequestPost({ request, env }) {
  const res = (b, s = 200) => new Response(b, { status: s, headers: CORS });
  let d; try { d = JSON.parse(await request.text()); } catch { return res('bad json', 400); }
  const pid = str(d.pid, 40); if (!/^[a-z0-9-]{8,40}$/i.test(pid)) return res('bad pid', 400);
  const D = await db(env); if (!D) return res('no db', 503);
  const now = Date.now(), name = str(d.name, 40), stage = num(d.stage, 0, 999), score = num(d.score, 0, 1e9);
  if (d.t === 'hello') {
    const ua = request.headers.get('user-agent') || '', device = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mobile/.test(ua) ? 'Mobile' : 'Ordinateur';
    await D.prepare(`INSERT INTO players (pid,name,src,first,last,secs,sessions,device) VALUES (?1,?2,?3,?4,?4,0,1,?5)
      ON CONFLICT(pid) DO UPDATE SET name=excluded.name, src=COALESCE(NULLIF(excluded.src,''),players.src), last=excluded.last, sessions=players.sessions+1, device=excluded.device`).bind(pid, name, str(d.src, 30), now, device).run();
  } else if (d.t === 'beat') {
    await D.prepare(`UPDATE players SET secs=secs+?1, last=?2, best_stage=MAX(best_stage,?3), best_score=MAX(best_score,?4) WHERE pid=?5`).bind(num(d.sec, 0, 60), now, stage, score, pid).run();
  } else if (d.t === 'race') {
    await D.batch([
      D.prepare(`UPDATE players SET races=races+1, last=?1, best_stage=MAX(best_stage,?2), best_score=MAX(best_score,?3) WHERE pid=?4`).bind(now, stage, score, pid),
      D.prepare(`INSERT INTO races (pid,stage,pos,score,at) VALUES (?1,?2,?3,?4,?5)`).bind(pid, stage, num(d.pos, 0, 9), score, now),
    ]);
  } else if (d.t === 'save') {
    const code = str(d.code, 10).toUpperCase(), data = String(d.data ?? '').slice(0, 12000); if (!/^[A-Z0-9]{7}$/.test(code) || !data) return res('bad save', 400);
    try { await D.prepare(`INSERT INTO saves (pid,code,data,at) VALUES (?1,?2,?3,?4) ON CONFLICT(pid) DO UPDATE SET data=excluded.data, at=excluded.at`).bind(pid, code, data, now).run(); } catch { return res('code taken', 409); }
  } else if (d.t === 'ghost') {
    const id = str(d.id, 10).toUpperCase(), data = JSON.stringify(Array.isArray(d.ghost) ? d.ghost.slice(0, 4000) : []); if (!/^[A-Z0-9]{7}$/.test(id) || data.length > 60000) return res('bad ghost', 400);
    await D.prepare(`INSERT OR IGNORE INTO ghosts (id,pid,name,seed,t,data,at) VALUES (?1,?2,?3,?4,?5,?6,?7)`).bind(id, pid, str(d.gname || name, 40), num(d.seed, 0, 4294967296), Math.max(0, Math.min(3600, Number(d.time) || 0)), data, now).run();
  } else if (d.t === 'step') {
    const st = str(d.step, 24); if (!/^[a-z0-9_]+$/.test(st)) return res('bad step', 400);
    await D.prepare(`INSERT OR IGNORE INTO steps (pid,step,at) VALUES (?1,?2,?3)`).bind(pid, st, now).run();
  } else if (d.t === 'fb') {
    const comment = str(d.comment, 1000), rating = num(d.rating, 0, 5); if (!comment && !rating) return res('empty', 400);
    await D.prepare(`INSERT INTO feedback (pid,name,rating,comment,stage,at) VALUES (?1,?2,?3,?4,?5,?6)`).bind(pid, name, rating, comment, stage, now).run();
  } else return res('bad type', 400);
  return res('ok');
}
