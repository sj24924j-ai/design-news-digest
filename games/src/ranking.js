// アプリ1つにつき1つのランキング。1人1行、自己ベストだけを残す。
//   GET    /scores/<アプリ名>          上位の一覧
//   GET    /scores/<アプリ名>/<id>     その人のプレイの記録
//   POST   /scores/<アプリ名>          { key, replay } を登録（自己ベストのときだけ更新）
//   DELETE /scores/<アプリ名>          { key } の行を消す
// key は端末ごとの秘密の値。一覧にはそこから作った id だけを出す。
import { DurableObject } from 'cloudflare:workers';
import { APPS } from './apps.js';
import { publicId, validKey } from './id.js';

const SHOWN = 50;
const KEPT = 1000;
const MAX_BYTES = 32 * 1024;

export class Ranking extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS scores (id TEXT PRIMARY KEY, name TEXT, score REAL, at INTEGER, replay TEXT)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_score ON scores (score DESC, at)');
  }

  async fetch(request) {
    const [, , app, id] = new URL(request.url).pathname.split('/');
    if (request.method === 'GET') {
      if (!id) return Response.json(this.sql.exec('SELECT id, name, score, at FROM scores ORDER BY score DESC, at LIMIT ?', SHOWN).toArray());
      const [row] = this.sql.exec('SELECT replay FROM scores WHERE id = ?', id).toArray();
      return row ? Response.json(row) : new Response('Not found', { status: 404 });
    }

    const text = await request.text();
    if (text.length > MAX_BYTES) return new Response('Too large', { status: 413 });
    let body;
    try { body = JSON.parse(text); } catch { /* 下で弾く */ }
    if (!validKey(body?.key)) return new Response('Bad request', { status: 400 });
    const me = await publicId(body.key);

    if (request.method === 'DELETE') {
      this.sql.exec('DELETE FROM scores WHERE id = ?', me);
      return Response.json({ id: me });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    const run = typeof body.replay === 'string' && APPS[app].verify(body.replay);
    if (!run) return new Response('Bad replay', { status: 400 });
    this.sql.exec(
      `INSERT INTO scores (id, name, score, at, replay) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, score = excluded.score, at = excluded.at, replay = excluded.replay
       WHERE excluded.score > score OR excluded.name <> name AND excluded.score = score`,
      me, run.name, run.score, Date.now(), body.replay,
    );
    this.sql.exec('DELETE FROM scores WHERE id IN (SELECT id FROM scores ORDER BY score DESC, at LIMIT -1 OFFSET ?)', KEPT);
    return Response.json({ id: me });
  }
}
