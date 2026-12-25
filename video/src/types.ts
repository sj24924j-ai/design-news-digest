export type Line = {
  text: string;
  say?: string;
  start: number;
  duration: number;
  step?: number;
  bar?: number;
  flash?: boolean;
  swap?: boolean;
  /** news: この行で表示する要点の番号 */
  point?: number;
  /** news: この行で数字カードを出す */
  stat?: boolean;
  /** list: この行で表示する項目（"all" なら全項目を順に） */
  reveal?: number | "all";
  /** toy: 理由をそえる小さな字幕 */
  sub?: string;
  /** shorts: 映像と効果音を合わせる目印 */
  cue?: string;
};

export type Scene = {
  id: string;
  type: string;
  heading: string;
  start: number;
  end: number;
  lines: Line[];
  [key: string]: unknown;
};

export type Timeline = {
  title: string;
  engine: string;
  /** ナレーションのクレジット表記（例: VOICEVOX:四国めたん）。規約上、動画内に必ず表示する */
  voice_credit: string;
  duration: number;
  scenes: Scene[];
};

/** シーンに渡す共通の値。t はシーン開始からの秒数。 */
export type SceneProps = { scene: Scene; t: number };
