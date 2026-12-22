export type Line = {
  text: string;
  say?: string;
  start: number;
  duration: number;
  step?: number;
  bar?: number;
  flash?: boolean;
  swap?: boolean;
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
  duration: number;
  scenes: Scene[];
};

/** シーンに渡す共通の値。t はシーン開始からの秒数。 */
export type SceneProps = { scene: Scene; t: number };
