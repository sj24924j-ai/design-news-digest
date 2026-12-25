import type { V3 } from "./kit";

export const EARTH_TEX = ["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png"];
/** 経度 lon を正面（+z）に向ける spin。Earth は tilt={0} で使う。 */
export const facing = (lon: number) => (-90 - lon) * (Math.PI / 180);
/** 緯度・経度の地点の位置（tilt=0、中心が原点）。 */
export const globeAt = (lat: number, lon: number, r: number, spin: number): V3 => {
  const a = (lat * Math.PI) / 180, f = ((lon + 180) / 360) * Math.PI * 2, x = -Math.cos(f) * Math.cos(a), z = Math.sin(f) * Math.cos(a), c = Math.cos(spin), s = Math.sin(spin);
  return [(x * c + z * s) * r, Math.sin(a) * r, (-x * s + z * c) * r];
};
