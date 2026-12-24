"""台本(stories/*.json)を1行ずつ音声合成し、ナレーション音声とタイムラインを作る。

出力:
  public/narration.wav  … 全ナレーションをつないだ1本の音声
  public/timeline.json  … 各シーン・各行の開始秒と長さ（映像側はこれだけを見て動く）

使い方:
  .venv/bin/python tools/narrate.py --script stories/xxx.json
  .venv/bin/python tools/narrate.py --script stories/xxx.json --engine voicevox --style 11
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SR = 48000

LEAD_IN = 0.6  # 動画冒頭の無音
LINE_GAP = 0.35  # 行と行の間
SCENE_GAP = 0.9  # シーンとシーンの間
TAIL = 2.5  # 最後の余韻

VOICEVOX_DIR = ROOT / ".voicevox"


def resample(x: np.ndarray, sr: int) -> np.ndarray:
    if sr == SR:
        return x
    n = int(round(len(x) * SR / sr))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


class OpenJTalk:
    """無料・同意不要の音声合成。声は機械的だが、仕組みの検証には十分。"""

    def __init__(self, speed: float):
        import pyopenjtalk

        self._tts = pyopenjtalk.tts
        self.speed = speed
        self.credit = "Open JTalk"

    def __call__(self, text: str) -> np.ndarray:
        x, sr = self._tts(text, speed=self.speed)
        return resample(x / 32768.0, sr)


class Voicevox:
    """VOICEVOX コア（Python wheel）を使う。音声モデルの利用規約への同意が必要。

    既定では video/.voicevox（onnxruntime/, dict/, models/vvms/ を置く）を使う。導入手順は README を参照。
    """

    def __init__(self, speed: float, style: int, vv_dir: Path):
        from voicevox_core.blocking import (
            Onnxruntime,
            OpenJtalk,
            Synthesizer,
            VoiceModelFile,
        )

        ort = Onnxruntime.load_once(
            filename=str(vv_dir / "onnxruntime/lib" / Onnxruntime.LIB_RECOMMENDED_VERSIONED_FILENAME)
        )
        self.synth = Synthesizer(ort, OpenJtalk(str(vv_dir / "dict/open_jtalk_dic_utf_8-1.11")))
        for vvm in sorted((vv_dir / "models/vvms").glob("*.vvm")):
            with VoiceModelFile.open(str(vvm)) as m:
                self.synth.load_voice_model(m)
        self.style = style
        self.speed = speed

    @property
    def credit(self) -> str:
        """規約で必要なクレジット表記（例: VOICEVOX:四国めたん）。"""
        metas = self.synth.metas()
        for c in metas:
            if any(st.id == self.style for st in c.styles):
                return f"VOICEVOX:{c.name}"
        raise ValueError(f"スタイルID {self.style} の声が読み込まれていません")

    def __call__(self, text: str) -> np.ndarray:
        import io

        q = self.synth.create_audio_query(text, self.style)
        q.speed_scale = self.speed
        wav = self.synth.synthesis(q, self.style)
        x, sr = sf.read(io.BytesIO(wav), dtype="float32")
        return resample(x, sr)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", required=True, help="台本ファイル（stories/*.json）")
    ap.add_argument("--engine", choices=["openjtalk", "voicevox"])
    ap.add_argument("--style", type=int, help="VOICEVOX のスタイルID（省略時は script.json の voice.style）")
    ap.add_argument("--out", default=str(ROOT / "public"), help="出力先フォルダ（既定: public）")
    ap.add_argument("--voicevox-dir", default=str(VOICEVOX_DIR))
    args = ap.parse_args()

    script = json.loads(Path(args.script).read_text(encoding="utf-8"))
    voice = script.get("voice", {})
    timing = script.get("timing", {})  # 間の長さは台本ごとに変えられる
    lead_in = float(timing.get("lead_in", LEAD_IN))
    line_gap = float(timing.get("line_gap", LINE_GAP))
    scene_gap = float(timing.get("scene_gap", SCENE_GAP))
    tail = float(timing.get("tail", TAIL))
    engine = args.engine or voice.get("engine", "openjtalk")
    speed = float(voice.get("speed", 1.0))
    tts = (
        Voicevox(speed, args.style if args.style is not None else int(voice.get("style", 2)), Path(args.voicevox_dir))
        if engine == "voicevox"
        else OpenJTalk(speed)
    )

    chunks: list[np.ndarray] = [np.zeros(int(lead_in * SR))]
    t = lead_in
    scenes_out = []
    for si, scene in enumerate(script["scenes"]):
        if si > 0:
            gap = float(scene.get("gap", scene_gap))  # 章の変わり目だけ長くできる
            chunks.append(np.zeros(int(gap * SR)))
            t += gap
        scene_start = t
        lines_out = []
        for li, line in enumerate(scene["lines"]):
            if li > 0:
                chunks.append(np.zeros(int(line_gap * SR)))
                t += line_gap
            audio = tts(line.get("say", line["text"])).astype(np.float32)
            dur = len(audio) / SR
            lines_out.append({**line, "start": round(t, 3), "duration": round(dur, 3)})
            print(f"  [{t:6.2f}s +{dur:4.2f}s] {line['text']}")
            chunks.append(audio)
            t += dur
        scenes_out.append({**scene, "lines": lines_out, "start": round(scene_start, 3)})

    chunks.append(np.zeros(int(tail * SR)))
    t += tail
    # 各シーンの終わり = 次のシーンの始まり（最後は動画の終わり）
    for a, b in zip(scenes_out, scenes_out[1:]):
        a["end"] = b["start"]
    scenes_out[-1]["end"] = round(t, 3)

    audio = np.concatenate(chunks)
    peak = np.abs(audio).max()
    if peak > 0:
        audio = audio / peak * 0.89  # 約 -1 dBFS に正規化

    pub = Path(args.out)
    pub.mkdir(parents=True, exist_ok=True)
    sf.write(pub / "narration.wav", audio, SR, subtype="PCM_16")
    timeline = {"title": script["title"], "engine": engine, "voice_credit": tts.credit, "duration": round(t, 3), "scenes": scenes_out}
    (pub / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"声: {tts.credit}")
    print(f"ナレーション {t:.1f} 秒 → {pub}/narration.wav, timeline.json")


if __name__ == "__main__":
    main()
