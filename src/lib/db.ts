import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('tasmee.db');

db.execSync(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,              -- recite | test
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  from_s INTEGER, from_a INTEGER, to_s INTEGER, to_a INTEGER,
  words INTEGER DEFAULT 0, correct INTEGER DEFAULT 0, mistakes INTEGER DEFAULT 0, missed INTEGER DEFAULT 0,
  duration_ms INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS word_results (
  session_id INTEGER NOT NULL,
  s INTEGER NOT NULL, a INTEGER NOT NULL, w INTEGER NOT NULL,
  status TEXT NOT NULL,
  PRIMARY KEY (session_id, s, a, w)
);
CREATE INDEX IF NOT EXISTS word_results_word ON word_results (s, a, w);
CREATE TABLE IF NOT EXISTS memorized (
  s INTEGER NOT NULL, a INTEGER NOT NULL, PRIMARY KEY (s, a)
);
CREATE TABLE IF NOT EXISTS bookmarks (
  page INTEGER PRIMARY KEY, created_at INTEGER NOT NULL, note TEXT
);
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);

export function getKV<T>(k: string, fallback: T): T {
  const r = db.getFirstSync<{ v: string }>('SELECT v FROM kv WHERE k = ?', k);
  return r ? (JSON.parse(r.v) as T) : fallback;
}
export function setKV(k: string, v: unknown) {
  db.runSync('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v));
}

export type SessionRow = {
  id: number; kind: string; started_at: number; ended_at: number | null;
  from_s: number; from_a: number; to_s: number; to_a: number;
  words: number; correct: number; mistakes: number; missed: number; duration_ms: number;
};

export type WordMark = { s: number; a: number; w: number; status: string };

export function saveSession(
  s: Omit<SessionRow, 'id'>,
  marks: WordMark[],
): number {
  let id = 0;
  db.withTransactionSync(() => {
    const r = db.runSync(
      `INSERT INTO sessions (kind, started_at, ended_at, from_s, from_a, to_s, to_a, words, correct, mistakes, missed, duration_ms)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      s.kind, s.started_at, s.ended_at, s.from_s, s.from_a, s.to_s, s.to_a, s.words, s.correct, s.mistakes, s.missed, s.duration_ms,
    );
    id = Number(r.lastInsertRowId);
    for (const m of marks) {
      db.runSync('INSERT OR REPLACE INTO word_results (session_id, s, a, w, status) VALUES (?,?,?,?,?)', id, m.s, m.a, m.w, m.status);
    }
  });
  return id;
}

export function listSessions(limit = 100) {
  return db.getAllSync<SessionRow>('SELECT * FROM sessions ORDER BY started_at DESC LIMIT ?', limit);
}
export function getSession(id: number) {
  return db.getFirstSync<SessionRow>('SELECT * FROM sessions WHERE id = ?', id);
}
export function sessionMarks(id: number) {
  return db.getAllSync<WordMark>('SELECT s, a, w, status FROM word_results WHERE session_id = ? ORDER BY s, a, w', id);
}

/**
 * How a word has gone lately, over the last 12 sessions that reached it:
 * red = wrong in most, orange = several, yellow = once, green = always right.
 */
export type Heat = 'red' | 'orange' | 'yellow' | 'green';
export function wordHeat(ayahs: [number, number][]): Map<string, Heat> {
  const out = new Map<string, Heat>();
  if (!ayahs.length) return out;
  const where = ayahs.map(() => '(s = ? AND a = ?)').join(' OR ');
  const rows = db.getAllSync<{ s: number; a: number; w: number; statuses: string }>(
    `SELECT s, a, w, group_concat(status) AS statuses FROM (
       SELECT r.s, r.a, r.w, r.status,
              row_number() OVER (PARTITION BY r.s, r.a, r.w ORDER BY r.session_id DESC) AS n
       FROM word_results r WHERE ${where}
     ) WHERE n <= 12 GROUP BY s, a, w`,
    ...ayahs.flat(),
  );
  for (const r of rows) {
    const list = r.statuses.split(',');
    const bad = list.filter((x) => x === 'wrong' || x === 'missed').length;
    const heat: Heat = bad === 0 ? 'green' : bad === 1 ? 'yellow' : bad / list.length >= 0.5 ? 'red' : 'orange';
    out.set(`${r.s}:${r.a}:${r.w}`, heat);
  }
  return out;
}

export function mistakeWords(limit = 200) {
  return db.getAllSync<{ s: number; a: number; w: number; n: number; last: number }>(
    `SELECT r.s, r.a, r.w, count(*) AS n, max(x.started_at) AS last
     FROM word_results r JOIN sessions x ON x.id = r.session_id
     WHERE r.status IN ('wrong', 'missed') GROUP BY r.s, r.a, r.w ORDER BY n DESC, last DESC LIMIT ?`,
    limit,
  );
}

export function setMemorized(ayahs: [number, number][], on: boolean) {
  db.withTransactionSync(() => {
    for (const [s, a] of ayahs) {
      if (on) db.runSync('INSERT OR IGNORE INTO memorized (s, a) VALUES (?, ?)', s, a);
      else db.runSync('DELETE FROM memorized WHERE s = ? AND a = ?', s, a);
    }
  });
}
export function memorizedList() {
  return db.getAllSync<{ s: number; a: number }>('SELECT s, a FROM memorized ORDER BY s, a');
}
export function memorizedCountBySurah() {
  return db.getAllSync<{ s: number; n: number }>('SELECT s, count(*) AS n FROM memorized GROUP BY s');
}

export function toggleBookmark(page: number) {
  const has = db.getFirstSync('SELECT page FROM bookmarks WHERE page = ?', page);
  if (has) db.runSync('DELETE FROM bookmarks WHERE page = ?', page);
  else db.runSync('INSERT INTO bookmarks (page, created_at) VALUES (?, ?)', page, Date.now());
  return !has;
}
export function isBookmarked(page: number) {
  return !!db.getFirstSync('SELECT page FROM bookmarks WHERE page = ?', page);
}
export function listBookmarks() {
  return db.getAllSync<{ page: number; created_at: number }>('SELECT * FROM bookmarks ORDER BY created_at DESC');
}

/** Days in a row, ending today or yesterday, with at least one session. */
export function streak() {
  const days = db.getAllSync<{ d: string }>(
    "SELECT DISTINCT date(started_at / 1000, 'unixepoch', 'localtime') AS d FROM sessions ORDER BY d DESC LIMIT 400",
  ).map((r) => r.d);
  const fmt = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const day = new Date();
  if (days[0] !== fmt(day)) day.setDate(day.getDate() - 1);
  let n = 0;
  for (const d of days) {
    if (d !== fmt(day)) break;
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

export function todayStats() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return db.getFirstSync<{ sessions: number; words: number; ms: number }>(
    'SELECT count(*) AS sessions, coalesce(sum(words), 0) AS words, coalesce(sum(duration_ms), 0) AS ms FROM sessions WHERE started_at >= ?',
    start.getTime(),
  ) ?? { sessions: 0, words: 0, ms: 0 };
}
