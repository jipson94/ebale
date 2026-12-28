// Base D1 (liaison « DB » dans les réglages du projet Cloudflare Pages)
let ready = false;
export async function db(env) {
  const d = env.DB; if (!d) return null;
  if (!ready) {
    await d.batch([
      d.prepare(`CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, name TEXT, src TEXT, first INTEGER, last INTEGER, secs INTEGER DEFAULT 0, sessions INTEGER DEFAULT 0, races INTEGER DEFAULT 0, best_stage INTEGER DEFAULT 0, best_score INTEGER DEFAULT 0, device TEXT)`),
      d.prepare(`CREATE TABLE IF NOT EXISTS races (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, stage INTEGER, pos INTEGER, score INTEGER, at INTEGER)`),
      d.prepare(`CREATE TABLE IF NOT EXISTS saves (pid TEXT PRIMARY KEY, code TEXT UNIQUE, data TEXT, at INTEGER)`),
      d.prepare(`CREATE TABLE IF NOT EXISTS ghosts (id TEXT PRIMARY KEY, pid TEXT, name TEXT, seed INTEGER, t REAL, data TEXT, at INTEGER)`),
      d.prepare(`CREATE TABLE IF NOT EXISTS steps (pid TEXT, step TEXT, at INTEGER, PRIMARY KEY (pid, step))`),
      d.prepare(`CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, name TEXT, rating INTEGER, comment TEXT, stage INTEGER, at INTEGER)`),
    ]);
    ready = true;
  }
  return d;
}
export const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
