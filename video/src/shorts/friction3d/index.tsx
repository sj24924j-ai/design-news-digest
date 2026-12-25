import type { Timeline } from "../../types";
import { Tag, inOut } from "../../toy/hud";
import { Doll, Stage, mixPose, mixV, project, slideSit, slipping, stand, walk, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { Car, Clouds, Daylight, Lawn } from "../../toy/town";
import { GIRL } from "../gravity3d/world";
import { ease, smooth } from "../util";
import { Bowl, Cartons, Family, Fault, Landslide, Phone, SandBox, ShelfRoom, Sneaker, Street, Yard } from "./world";

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const E = 0.86;
const def: ToyDef = {
  dir: "friction3d",
  rows: ["もしも*摩擦*が", "*全部*消えたら？"],
  note: "※もしもの話です。物と物がこすれる摩擦だけ消えるとします",
  build: ({ t, at }) => {
    const T0 = at("slip") - 0.3, q = t - T0;
    // 時計：最初は等速、そのあと早送り
    const keys: [number, number][] = [[T0, 0], [at("phone") - 0.3, at("phone") - 0.3 - T0], [at("lace") - 0.2, 30], [at("screw") - 0.3, 180], [at("sand") - 0.3, 600], [at("fault") - 0.3, 1500], [at("low") - 0.3, 3000], [at("safe") - 0.3, 3600]];
    let e = 0, rate = 1;
    for (let i = 0; i < keys.length - 1; i++) { const [a, x] = keys[i], [b, y] = keys[i + 1]; if (t >= a) { e = x + ((Math.min(t, b) - a) / (b - a)) * (y - x); rate = (y - x) / (b - a); } }
    const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
    const v = 1.15, z = -6 + v * t, fall = ease(q, 1.55, 0.25), turn = Math.max(0, q - 1.4) * 0.45;
    const girl = q < 0 ? walk(t) : mixPose(mixPose(walk(t), slipping(t), ease(q, 0, 0.15)), slideSit(t), fall), papa = q < 0 ? walk(t, 1.0, 2) : mixPose(mixPose(walk(t, 1.0, 2), slipping(t, 2), ease(q, 0.1, 0.15)), slideSit(t, 2), ease(q, 1.8, 0.25));
    const STREET = "ある商店街　朝10時", ROAD = "町の大通り　同じころ";
    const carZ = -30 + 9 * (t - at("car") + 0.3), hitT = at("straight") + 1.05, boxZ = -30 + 9 * (hitT - at("car") + 0.3) + 2.4, phoneY = ease(t, at("phone") + 0.75, 0.55), ph = t - at("phone") - 0.75;
    return {
      title: T0 - 0.75, hits: [T0],
      clock: t < T0 ? { label: "摩擦が消えるまで", value: (T0 - t).toFixed(2) } : t < at("safe") - 0.3 ? { label: "摩擦が消えてから", value: rate < 1.5 ? e.toFixed(2) : `${pad(e / 60)}:${pad(e % 60)}`, unit: rate < 1.5 ? "秒" : "", tag: rate < 1.5 ? "▶ ×1" : `▶▶ ×${Math.round(rate)}`, since: q } : null,
      shots: [
        { from: 0, place: STREET, view: (_, p) => <Stage {...cam([2.4, 2.6, z + 10.5], [1.2, 1.9, z + 7.8], [0, 1.35, z - 2], [0, 1.0, z], ease(p, 0, 1.1), 42)} exposure={E}><Street t={t} center={[0, 0, z]}><Family t={t} z={z} girl={girl} papa={papa} /></Street></Stage> },
        { from: at("vanish") - 0.1, place: STREET, view: (_, p) => <Stage {...cam([-1.6, 0.42, z + 2.6], [-1.4, 0.36, z + 2.3], [-0.45, 0.5, z], [-0.45, 0.5, z], p, 40)} exposure={E}><Street t={t} center={[0, 0, z]}><Family t={t} z={z} girl={girl} papa={papa} /></Street></Stage> },
        { from: T0 - 0.5, place: STREET, view: (_, p) => <Stage {...cam([0.3, 1.5, z + 6.4], [0.2, 1.4, z + 5.8], [0, 0.72, z], [0, 0.55, z], p, 42)} exposure={E}><Street t={t} center={[0, 0, z]}><Family t={t} z={z} girl={girl} papa={papa} turn={turn} dog={ease(q, 0.2, 0.3)} /></Street></Stage> },
        { from: at("glide") - 0.15, place: STREET, view: (u, p) => { const zz = z + 2.6 * u; return <Stage {...cam([3.0, 1.5, zz + 4.6], [-2.6, 1.7, zz + 4.8], [0, 0.55, zz], [0, 0.5, zz], p, 46)} exposure={E}><Street t={t} center={[0, 0, zz]}><Family t={t} z={zz} girl={girl} papa={papa} turn={turn} dog={1} /></Street></Stage>; } },
        { from: at("car") - 0.3, place: ROAD, view: (_, p) => <Stage {...cam([3.6, 1.3, carZ + 6.6], [3.0, 1.0, carZ + 5.6], [0.6, 0.62, carZ], [0.7, 0.6, carZ + 0.4], p, 46)} exposure={E}><Street t={t} center={[0, 0, carZ]}><Car p={[0.7, 0, carZ]} r={[0, Math.sin(t * 2.3) * 0.05, 0]} lights /><Cartons p={[0.7, 0, boxZ]} q={-1} /><Skid z={carZ} t={t} /></Street></Stage>,
          over: (u, p) => { const c = cam([3.6, 1.3, carZ + 6.6], [3.0, 1.0, carZ + 5.6], [0.6, 0.62, carZ], [0.7, 0.6, carZ + 0.4], p, 46), [x, y] = project(c, [1.55, 0.36, carZ + 1.25]); return <Tag x={x} y={y} dx={30} dy={-330} o={inOut(u, 0.9, 9)} color="#FFC23A">タイヤは止まっている</Tag>; } },
        { from: at("straight") - 0.15, place: ROAD, view: (_, p) => <Stage {...cam([-2.4, 2.4, boxZ + 9.5], [-2.2, 2.0, boxZ + 8.5], [0.5, 0.85, boxZ - 3], [0.4, 0.75, boxZ], p, 46)} exposure={E}><Street t={t} center={[0, 0, boxZ]}><Car p={[0.7, 0, carZ]} steer={0.62} lights /><Cartons p={[0.7, 0, boxZ]} q={t - hitT} /><Skid z={carZ} t={t} /></Street></Stage>,
          over: (u, p) => { const c = cam([-2.4, 2.4, boxZ + 9.5], [-2.2, 2.0, boxZ + 8.5], [0.5, 0.85, boxZ - 3], [0.4, 0.75, boxZ], p, 46), [x, y] = project(c, [-0.1, 0.4, carZ + 1.25]); return <Tag x={x} y={y} dx={40} dy={-300} o={inOut(u, 0.25, 1.05)} color="#FFC23A">切っているのに…</Tag>; } },
        { from: at("phone") - 0.3, place: "駅前の広場", view: (_, p) => <Stage {...cam([0.7, 1.35, 3.5], [0.55, 1.3, 3.1], [0, 0.98, 0], [0, 1.0, 0], p, 40)} exposure={E}><Daylight area={6} /><Clouds t={t} /><Lawn clear={6} /><Paved /><Doll p={[0, 0, 0]} s={0.78} look={GIRL} t={t} pose={ph < 0 ? { ...stand(t), lh: [0.1, 1.05, 0.44], rh: [-0.1, 1.05, 0.44], turn: 0, nod: 0.24 } : { ...stand(t), lh: [0.2 + 0.1 * Math.sin(t * 17), 1.2 + 0.12 * Math.sin(t * 13), 0.42], rh: [-0.2 + 0.1 * Math.sin(t * 15), 1.2 - 0.12 * Math.sin(t * 13), 0.42], turn: 0, nod: -0.12, mouth: "open", eyes: 1.5, brow: 1.6 }} /><Phone p={[ph > 0 ? 0.42 * smooth(ph, 0, 0.45) + 0.04 * Math.sin(ph * 5) : 0, 0.86 + (ph > 0 ? Math.max(-0.8, 2.6 * ph - 2.6 * ph * ph) : 0), 0.42 + phoneY * 0.06]} r={[-0.5 + phoneY * 0.5 + Math.max(0, ph) * 2, Math.PI + Math.PI * smooth(ph, 0, 0.35) + Math.max(0, ph - 0.35) * 0.5, -Math.max(0, ph) * 1.6]} /></Stage> },
        { from: at("lace") - 0.2, place: "駅前の広場", view: (_, p) => <Stage {...cam([1.9, 2.0, 4.4], [1.6, 1.9, 3.9], [0, 0.62, 0.15], [0, 0.55, 0.2], p, 40)} exposure={E}><Daylight area={5} /><Clouds t={t} /><Lawn clear={9} /><Paved /><Sneaker p={[-0.05, 0, 0]} ry={0.25} k={smooth(t, at("lace") + 0.25, at("lace") + 1.6)} t={t} /></Stage> },
        { from: at("cloth") - 0.15, place: "ある家の庭", view: (u, p) => <Stage {...cam([0.5, 1.7, 8.6], [0.1, 1.6, 7.9], [-0.35, 1.4, 0], [-0.35, 1.3, 0], p, 42)} exposure={E}><Yard t={t} k={smooth(u, 0.35, 2.7)} /></Stage> },
        { from: at("screw") - 0.3, place: "ある家の居間", view: (u, p) => <Stage {...cam([-0.7, 1.9, 5.8], [-0.3, 1.9, 7.4], [0.0, 1.95, 0], [0.35, 1.35, 0.4], smooth(p, 0.25, 0.85), 44)} exposure={E}><ShelfRoom t={t} q={u - 0.15} /></Stage>,
          over: (u, p) => { const c = cam([-0.7, 1.9, 5.8], [-0.3, 1.9, 7.4], [0.0, 1.95, 0], [0.35, 1.35, 0.4], smooth(p, 0.25, 0.85), 44), [x, y] = project(c, [-0.85, 1.7, 0.4]); return <Tag x={x} y={y} dx={60} dy={120} o={inOut(u, 0.3, 1.5)}>勝手に回るネジ</Tag>; } },
        { from: at("sand") - 0.3, place: "公園の砂場", view: (u, p) => <Stage {...cam([1.6, 3.1, 9.8], [1.0, 2.9, 9.0], [-0.15, 0.35, 0], [-0.15, 0.3, 0], p, 44)} exposure={E}><SandBox t={t} k={smooth(u, 0.55, 2.2)} /></Stage> },
        { from: at("slope") - 0.2, place: "町のはずれの山", view: (u, p) => <Stage {...cam([-3, 6.5, 29], [-1.5, 5.6, 25], [1, 8.6, -30], [1, 7.6, -30], p, 46)} roll={Math.sin(t * 40) * 0.004} exposure={E}><Landslide t={t} q={Math.max(0, u - 0.35)} /></Stage> },
        { from: at("fault") - 0.3, place: "地面の下", view: (u, p) => <Stage {...cam([2.6, 2.2, 14.5], [1.8, 1.8, 13.4], [0.6, -1.5, 0], [0.6, -1.5, 0], p, 44)} exposure={E}><Fault t={t} q={u - 0.7} shake={smooth(u, 0.7, 1.2)} /></Stage>,
          over: (u, p) => { const c = cam([2.6, 2.2, 14.5], [1.8, 1.8, 13.4], [0.6, -1.5, 0], [0.6, -1.5, 0], p, 44), [x, y] = project(c, [0.9, -1.6, 0.1]); return <Tag x={x} y={y} dx={-190} dy={-40} o={inOut(u, 0.35, 9)} color="#FFD04D">断層</Tag>; } },
        { from: at("quake") - 0.2, place: "地面の下", view: (u, p) => <Stage {...cam([-3.6, 3.0, 13.0], [-3.0, 2.7, 12.2], [0.7, 0.3, -2.6], [0.7, 0.2, -2.6], p, 46)} roll={Math.sin(t * 38) * 0.014 * (1 - 0.5 * p)} exposure={E}><Fault t={t} q={1.6 + u} shake={1.8} /></Stage> },
        { from: at("low") - 0.3, place: "町でいちばん低い谷", view: (u, p) => <Stage {...cam([2, 23, 27], [1, 19, 22], [0, 0.4, 0], [0, 0.2, 0], p, 42)} exposure={E}><Bowl t={t} k={smooth(u, 0, 2.7)} /></Stage> },
        { from: at("lowest") - 0.15, place: "町でいちばん低い谷", view: (_, p) => <Stage {...cam([1.2, 6.6, 12.4], [0.5, 5.6, 11.0], [0, 0.1, 0], [0, 0.0, 0], p, 42)} exposure={E}><Bowl t={t} k={1} /></Stage> },
        { from: at("safe") - 0.3, place: "いつもの商店街", view: (_, p) => <Stage {...cam([2.0, 2.0, z - 26], [1.4, 1.8, z - 27], [0, 1.0, z - 34], [0, 0.95, z - 34], p, 42)} exposure={E}><Street t={t} center={[0, 0, z - 34]}><Family t={t} z={z - 34} girl={walk(t)} papa={walk(t, 1.0, 2)} /></Street></Stage> },
        { from: at("you") - 0.3, place: "いつもの商店街", view: (_, p) => <Stage {...cam([-3.0, 1.35, z - 28.6], [-2.6, 1.25, z - 28.9], [0, 0.95, z - 34], [0, 0.95, z - 34], p, 42)} exposure={E}><Street t={t} center={[0, 0, z - 34]}><Family t={t} z={z - 34} girl={walk(t)} papa={walk(t, 1.0, 2)} /></Street></Stage> },
        { from: at("thanks") - 0.15, place: null, view: (u, p) => <Stage {...cam([-1.5, 0.4, z - 30.9], [0.4, 2.6, z - 26.5], [-0.4, 0.4, z - 34], [0, 1.1, z - 34], smooth(p, 0.15, 1), 42)} exposure={E}><Street t={t} center={[0, 0, z - 34]}><Family t={t} z={z - 34} girl={walk(t)} papa={walk(t, 1.0, 2)} /></Street></Stage> },
      ],
    };
  },
};
const Paved: React.FC = () => <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow><circleGeometry args={[8.5, 60]} /><meshStandardMaterial color="#E4D3B2" roughness={1} /></mesh>{Array.from({ length: 13 }, (_, i) => [0, 1].map((k) => <mesh key={`${i}${k}`} rotation={[-Math.PI / 2, 0, k * Math.PI / 2]} position={k ? [0, 0.007, (i - 6) * 1.2] : [(i - 6) * 1.2, 0.007, 0]}><planeGeometry args={[0.035, 14]} /><meshStandardMaterial color="#CDB98F" roughness={1} /></mesh>))}</>;
/** 車のうしろに流れる線。 */
const Skid: React.FC<{ z: number; t: number }> = ({ z, t }) => <>{Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[0.7 + Math.sin(i * 7) * 1.1, 0.15 + ((i * 0.37) % 1) * 1.3, z - 2.6 - ((i * 0.9 + t * 9) % 4)]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.02, 1.5, 4, 6]} /><meshBasicMaterial color="#fff" transparent opacity={0.65} toneMapped={false} /></mesh>)}</>;

export const Friction3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
