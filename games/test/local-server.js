// 本番と同じ Cloudflare の実行環境を手元で起動する。
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const freePort = () => new Promise((resolve) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});

export async function startServer() {
  const [port, inspector] = [await freePort(), await freePort()];
  const data = mkdtempSync(join(tmpdir(), 'games-'));
  const child = spawn('npx', ['wrangler', 'dev', '--port', port, '--inspector-port', inspector, '--persist-to', data], {
    cwd: new URL('..', import.meta.url), detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1' },
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const stop = () => {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* 終了済み */ }
    rmSync(data, { recursive: true, force: true });
  };
  for (let i = 0; i < 100 && !log.includes('failed to start'); i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return { host: `127.0.0.1:${port}`, stop };
    } catch { /* 起動待ち */ }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  stop();
  throw new Error(`起動できませんでした\n${log}`);
}
