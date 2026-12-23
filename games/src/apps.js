// ランキングを使うアプリと、その記録の確かめ方。
// 送られてきた点数は信用せず、プレイの記録から計算し直す。verify は { name, score } を返し、不正なら null。
import { fromCode } from '../public/toge-climb/replay.js';

export const APPS = {
  'toge-climb': {
    verify(replay) {
      const run = fromCode(replay);
      return run && !run.battle && !run.traps.length && { name: run.name, score: run.height };
    },
  },
};
