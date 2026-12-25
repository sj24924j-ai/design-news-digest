// 指定した秒の静止画をまとめて書き出す。sheet.sh から呼ぶ。
// node stills.mjs <video フォルダ> <bundle> <ID> <出力先> <秒>…
import { createRequire } from "module";
import { existsSync, readdirSync } from "fs";
import { resolve } from "path";
const [video, bundle, id, out, ...times] = process.argv.slice(2);
const { selectComposition, renderStill } = createRequire(resolve(video, "package.json"))("@remotion/renderer");
// 入っている確認用ブラウザを探す（版の数字は環境で変わる）
const root = "/opt/pw-browsers";
const found = existsSync(root) ? readdirSync(root).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop() : undefined;
const base = {
  serveUrl: resolve(bundle),
  chromiumOptions: { gl: "swangle" },
  browserExecutable: process.env.REMOTION_BROWSER ?? (found && `${root}/${found}/chrome-headless-shell-linux64/chrome-headless-shell`),
};
const composition = await selectComposition({ ...base, id });
const jobs = times.map((s, i) => [Number(s), i]);
let failed = 0;
await Promise.all([0, 1, 2].map(async () => {
  for (let j; (j = jobs.shift()); ) {
    const [s, i] = j, frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
    try {
      await renderStill({ ...base, composition, frame, output: `${out}/${String(i).padStart(3, "0")}.png`, scale: 0.35, timeoutInMilliseconds: 90000 });
    } catch (e) { failed++; console.error(`${s}秒: ${String(e.message).slice(0, 300)}`); }
  }
}));
process.exit(failed ? 1 : 0);
