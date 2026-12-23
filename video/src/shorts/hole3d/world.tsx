import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Halo, Mat, Rod, Stars, stand, type Pose, type V3 } from "../../toy/kit";
import { Clouds, Daylight, Home, Lamp, RoundTree } from "../../toy/town";
import { rand } from "../util";

export type Rock = { c: string; rock: string; glow?: string; gi?: number };
export const SOIL: Rock = { c: "#B98A55", rock: "#8F6A42" }, CRUST: Rock = { c: "#A3805F", rock: "#7D6250" };
export const MANTLE: Rock = { c: "#A8432A", rock: "#7A2A1E", glow: "#FF4A14", gi: 0.28 }, DEEP: Rock = { c: "#C2502A", rock: "#8E3018", glow: "#FF5A18", gi: 0.5 };
export const OUTER: Rock = { c: "#FF9A34", rock: "#FFD070", glow: "#FF7A14", gi: 0.75 }, INNER: Rock = { c: "#FFE7A6", rock: "#FFF6D8", glow: "#FFC85A", gi: 0.6 };
export const HOLE = 1.2;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const RM = (r: Rock, side: THREE.Side = THREE.FrontSide) => <meshStandardMaterial color={r.c} emissive={r.glow ?? "#000"} emissiveIntensity={r.gi ?? 0} roughness={0.95} side={side} />;

/** 地面の断面と、まんなかの縦穴。bands: 上から順に [下端のy, 岩の種類]。scroll: 岩が上へ流れた量。 */
export const Cut: React.FC<{ top: number; bands: [number, Rock][]; scroll?: number; hole?: boolean; w?: number; n?: number }> = ({ top, bands, scroll = 0, hole = true, w = 9, n = 120 }) => {
  const list = useMemo(() => { const R = rand(41); return Array.from({ length: n }, (_, i) => ({ x: (HOLE + 0.25 + R() * 5.2) * (i % 2 ? 1 : -1), y: R(), a: 0.09 + R() ** 2 * 0.34, r: [R() * 3, R() * 3, R() * 3] as V3, wall: i % 3 === 0, th: Math.PI * (0.08 + 0.84 * R()) })); }, [n]);
  const bot = bands[bands.length - 1][0], H = top - bot;
  let y0 = top;
  return (
    <>
      {bands.map(([y1, r], i) => { const a = y0, h = a - y1, m = (a + y1) / 2; y0 = y1; if (h <= 0.001) return null; return (
        <group key={i}>
          {hole ? <mesh position={[0, m, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><cylinderGeometry args={[HOLE, HOLE, h, 48, 1, true, 0, Math.PI]} />{RM(r, THREE.DoubleSide)}</mesh> : null}
          {hole ? [-1, 1].map((d) => <mesh key={d} position={[d * (HOLE + w / 2), m, 0]} receiveShadow><planeGeometry args={[w, h]} />{RM(r)}</mesh>) : <mesh position={[0, m, 0]} receiveShadow><planeGeometry args={[2 * w, h]} />{RM(r)}</mesh>}
        </group>); })}
      {list.map((o, i) => {
        const y = bot + mod(o.y * H + scroll, H), r = bands.find(([b]) => y >= b)?.[1] ?? bands[bands.length - 1][1];
        if (o.wall && !hole) return null;
        const p: V3 = o.wall ? [Math.cos(o.th) * HOLE, y, -Math.sin(o.th) * HOLE] : [hole ? o.x : o.x - Math.sign(o.x) * HOLE, y, 0];
        return <mesh key={i} position={p} rotation={o.r} scale={[o.a, o.a * 0.8, o.wall ? 0.07 : o.a * 0.5]} castShadow><dodecahedronGeometry args={[1, 0]} /><Mat c={r.rock} glow={r.glow} gi={(r.gi ?? 0) * 0.8} flat /></mesh>;
      })}
    </>
  );
};
/** 落ちている3人。hang: ゆれの大きさ。 */
export const fallPose = (t: number, k = 0): Pose => ({ hip: 0.86, lh: [0.56 + 0.05 * Math.sin(t * 9 + k), 1.72 + 0.09 * Math.sin(t * 7 + k), 0.1], rh: [-0.56 - 0.05 * Math.sin(t * 8 + k), 1.72 - 0.09 * Math.sin(t * 7 + k), 0.1], lf: [0.24, 0.22 + 0.07 * Math.sin(t * 6 + k), 0.12], rf: [-0.24, 0.26 - 0.07 * Math.sin(t * 6 + k), -0.1], lean: 0.06 * Math.sin(t * 2 + k), turn: 0.25 * Math.sin(t * 1.6 + k), mouth: "open", eyes: 1.4, brow: 1.4 });
export const Fallers: React.FC<{ t: number; y?: number; calm?: boolean; grab?: number }> = ({ t, y = 0, calm, grab = 0 }) => {
  const po = (k: number): Pose => ({ ...fallPose(t, k), ...(calm ? { lh: [0.5, 1.3 + 0.05 * Math.sin(t * 2 + k), 0.2] as V3, rh: [-0.5, 1.3 - 0.05 * Math.sin(t * 2 + k), 0.2] as V3, mouth: "smile" as const, eyes: 1.2 } : {}), ...(grab ? { rh: [-0.5 - 0.35 * grab, 1.5, 0.25] as V3 } : {}) });
  return (
    <group position={[0, y, 0]}>
      <Doll p={[-0.5, 0.12 + 0.07 * Math.sin(t * 2.3), 0.05]} ry={0.25} s={0.78} look={GIRL} pose={po(0)} t={t} />
      <Doll p={[0.5, -0.08 + 0.07 * Math.sin(t * 2.0 + 2), -0.1]} ry={-0.25} s={0.92} look={PAPA} pose={po(2)} t={t + 1} />
      <group position={[-0.02, -0.72 + 0.06 * Math.sin(t * 2.6 + 1), 0.25]} rotation={[-0.2, 0.3 * Math.sin(t * 1.1), 0.22 * Math.sin(t * 1.7)]}><Dog p={[0, 0, 0]} s={0.85} t={t} alert={calm ? 0.3 : 1} /></group>
    </group>
  );
};
/** 縦穴を流れる風の線。v: 上向きの速さ。 */
export const Wind: React.FC<{ t: number; v: number; o?: number; c?: string; n?: number }> = ({ t, v, o = 0.6, c = "#fff", n = 26 }) => <>{Array.from({ length: n }, (_, i) => <mesh key={i} position={[(((i * 0.618) % 1) - 0.5) * 2.1, mod(i * 1.37 + t * v, 14) - 7, -0.85 + ((i * 0.37) % 1) * 1.2]}><capsuleGeometry args={[0.012, 0.5 + v * 0.06, 4, 6]} /><meshBasicMaterial color={c} transparent opacity={o * (0.4 + 0.6 * ((i * 0.77) % 1))} toneMapped={false} /></mesh>)}</>;
/** 穴の中の明かり。 */
export const ShaftLight: React.FC<{ warm: number }> = ({ warm }) => (
  <>
    <color attach="background" args={["#120A14"]} /><hemisphereLight args={[warm > 0.4 ? "#FFE3BE" : "#E6EEFF", warm > 0.4 ? "#FFB06A" : "#A58F78", 1.5]} />
    <directionalLight position={[2.5, 6, 9]} intensity={2.1} color="#FFF3DE" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0006} shadow-normalBias={0.03} />
    <pointLight position={[0, -4, 1.5]} intensity={20 * warm} color="#FF9A4A" />
  </>
);

/** 穴のふち。地面を手前で切った、模型のような町。 */
export const Rim: React.FC<{ t: number; hole?: boolean; bands: [number, Rock][]; children?: React.ReactNode; home?: boolean }> = ({ t, hole = true, bands, children, home = true }) => {
  const lawn = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-60, 0); if (hole) { s.lineTo(-HOLE, 0); s.absarc(0, 0, HOLE, Math.PI, 0, true); } s.lineTo(60, 0); s.lineTo(60, 120); s.lineTo(-60, 120); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 40 }); }, [hole]);
  const tuft = useMemo(() => { const R = rand(6); return Array.from({ length: 150 }, () => [(R() - 0.5) * 18, -0.4 - R() * 12, R()] as const).filter(([x, z]) => Math.hypot(x, z) > HOLE + 0.25); }, []);
  return (
    <>
      <Daylight area={10} at={[0, 0, -2]} /><Clouds t={t} seed={11} />
      <mesh geometry={lawn} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} castShadow receiveShadow><Mat c="#7CC25A" rough={1} /></mesh>
      <Cut top={-0.2} bands={bands} hole={hole} />
      {tuft.map(([x, z, r], i) => <mesh key={i} position={[x, 0.06, z]} rotation={[0, r * 6, 0.2 * r]}><coneGeometry args={[0.035, 0.16 + r * 0.1, 4]} /><Mat c={r > 0.5 ? "#69B14A" : "#93D46F"} rough={1} /></mesh>)}
      {home ? <><Home p={[-4.6, 0, -9]} s={0.9} /><Home p={[3.6, 0, -11]} s={0.9} wall="#DDEAF2" roof="#4E7FB0" /></> : null}
      <RoundTree p={[4.3, 0, -4.6]} h={3.6} sway={Math.sin(t) * 0.012} /><RoundTree p={[-3.9, 0, -4.2]} h={3.0} c="#73BE55" /><RoundTree p={[0.4, 0, -14]} h={4.4} /><Lamp p={[2.7, 0, -2.6]} h={3} />
      {hole ? Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * (i + 0.5)) / 13; return <Ball key={i} p={[Math.cos(a) * (HOLE + 0.13), 0.06, -Math.sin(a) * (HOLE + 0.13)]} s={[1, 0.7, 1]} a={0.17} c={i % 2 ? "#C9C2B6" : "#AFA89C"} rough={1} /> ; }) : null}
      {children}
    </>
  );
};
/** ふちに立つ3人。j: 飛びこんでからの秒（負なら立っている）。 */
export const Jumpers: React.FC<{ t: number; j: number }> = ({ t, j }) => {
  const s = Math.max(0, j), one = (x0: number, x1: number, z0: number, d: number): V3 => { const q = Math.max(0, s - d), k = Math.min(1, q / 0.45); return [x0 + (x1 - x0) * k, q > 0 ? 3.0 * q - 5.2 * q * q : 0, z0 + (-0.35 - z0) * k]; };
  const look: Pose = { ...stand(t), nod: 0.35, turn: 0 }, wave = (k: number, q: number) => (q > 0 ? fallPose(t, k) : { ...look, lh: [0.36, 0.95, 0.12] as V3 });
  return <><Doll p={one(-1.75, -0.45, -0.55, 0)} ry={s > 0 ? 0.4 : 1.25} s={0.78} look={GIRL} pose={wave(0, s)} t={t} /><Doll p={one(1.8, 0.5, -0.6, 0.12)} ry={s > 0.12 ? -0.4 : -1.25} s={0.95} look={PAPA} pose={wave(2, s - 0.12)} t={t + 1} /><Dog p={one(-1.05, 0, -1.65, 0.25)} ry={0.4} t={t} alert={s > 0 ? 1 : 0.2} /></>;
};

/** 真下をのぞきこむ縦穴。 */
export const Down: React.FC<{ t: number; v: number; a: Rock; b: Rock; glow: string }> = ({ t, v, a, b, glow }) => {
  const list = useMemo(() => { const R = rand(77); return Array.from({ length: 150 }, () => ({ th: R() * 6.283, y: R() * 44, a: 0.1 + R() * 0.24, r: [R() * 3, R() * 3, R() * 3] as V3 })); }, []);
  return (
    <>
      <color attach="background" args={[glow]} /><fog attach="fog" args={[glow, 9, 40]} />
      <hemisphereLight args={["#FFF0DC", "#FFB06A", 1.7]} /><directionalLight position={[1.5, 9, 2]} intensity={1.8} color="#FFF3DE" />
      <mesh position={[0, -17, 0]}><cylinderGeometry args={[1.9, 1.9, 50, 48, 1, true]} /><meshStandardMaterial color={a.c} emissive={a.glow ?? "#000"} emissiveIntensity={(a.gi ?? 0) * 0.6} roughness={1} side={THREE.BackSide} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, 6 - 44 + mod(i * 4.9 + t * v, 44), 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.9, 0.09, 8, 48]} /><Mat c={b.c} glow={b.glow} gi={b.gi} rough={1} /></mesh>)}
      {list.map((o, i) => <mesh key={i} position={[Math.cos(o.th) * 1.88, 6 - 44 + mod(o.y + t * v, 44), Math.sin(o.th) * 1.88]} rotation={o.r} scale={o.a}><dodecahedronGeometry args={[1, 0]} /><Mat c={a.rock} glow={a.glow} gi={(a.gi ?? 0) * 0.6} flat /></mesh>)}
      <Halo p={[0, -30, 0]} s={16} c="#FFE0A0" o={0.9} />
      {Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * (0.7 + (i % 5) * 0.2), 5 - 20 + mod(i * 1.7 + t * v * 1.3, 20), Math.sin(i * 2.4) * (0.7 + (i % 5) * 0.2)]}><capsuleGeometry args={[0.013, 1.2, 4, 6]} /><meshBasicMaterial color="#fff" transparent opacity={0.5} toneMapped={false} fog={false} /></mesh>)}
    </>
  );
};

const VS = "varying vec3 q; varying vec3 n; varying vec3 w; void main(){ q = normalize(position); n = normalize(mat3(modelMatrix)*normal); vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }";
const FS = `uniform sampler2D day, cloud, water; uniform mat3 geo; uniform vec3 sun; varying vec3 q; varying vec3 n; varying vec3 w;
void main(){ vec3 g = normalize(geo*normalize(q)); vec2 uv = vec2(atan(g.z,g.x)/6.2831853+.5, asin(clamp(g.y,-1.,1.))/3.1415927+.5);
 vec3 N = normalize(n), V = normalize(cameraPosition-w); vec3 d = pow(textureLod(day,uv,1.).rgb, vec3(1.35))*1.5; float c = textureLod(cloud,uv,1.).a;
 float l = .55 + .6*max(dot(N,normalize(sun)),0.); vec3 k = mix(d, vec3(1.), c*.7)*l;
 k += vec3(.3,.6,1.)*pow(1.-max(dot(N,V),0.),2.6)*.8; gl_FragColor = vec4(k,1.);
#include <colorspace_fragment>
}`;
const ll = (lat: number, lon: number) => { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)); };
/** 東京を真上に置いて、手前を4分の1ほど切りぬいた地球。pos: 穴の中の位置(+1が東京、-1が裏側)。 */
export const CutGlobe: React.FC<{ tex: THREE.Texture[]; t: number; pos: number | null; r?: number; hole?: boolean; trail?: boolean; children?: React.ReactNode }> = ({ tex, t, pos, r = 2, hole = true, trail = true, children }) => {
  const mat = useMemo(() => {
    const y = ll(35.7, 139.7), x = ll(0, 49.7).negate(), z = new THREE.Vector3().crossVectors(x, y).normalize();
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
    m.uniforms = { day: { value: tex[0] }, cloud: { value: tex[4] }, water: { value: tex[3] }, geo: { value: new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z) }, sun: { value: new THREE.Vector3(0.5, 0.7, 0.8) } };
    return m;
  }, [tex]);
  const rings: [number, number, string, number][] = [[0, 0.192, "#FFF0BE", 0.75], [0.192, 0.546, "#FFA63C", 0.6], [0.546, 0.895, "#D2552C", 0.4], [0.895, 0.975, "#A8432A", 0.35], [0.975, 1, "#8A6A48", 0.3]];
  return (
    <>
      <Stars n={1500} full size={4} /><ambientLight intensity={1.1} /><directionalLight position={[4, 6, 9]} intensity={2.0} />
      <group scale={r}>
        <mesh material={mat}><sphereGeometry args={[1, 128, 96, Math.PI * 0.76, Math.PI * 1.48]} /></mesh>
        {[-1, 1].map((d) => <group key={d} rotation={[0, d > 0 ? -Math.PI / 2 + Math.PI * 0.26 : -Math.PI / 2 - Math.PI * 0.26, 0]}>{rings.map(([a, b, c, g], i) => <mesh key={i}><ringGeometry args={[a, b, 96, 1, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={g * 0.6} roughness={1} side={THREE.DoubleSide} /></mesh>)}</group>)}
        {hole ? <mesh position={[0, 0, 0.012]}><cylinderGeometry args={[0.028, 0.028, 2.01, 20]} /><meshBasicMaterial color="#1A1020" toneMapped={false} /></mesh> : null}
        {pos !== null && trail ? <mesh position={[0, (1 + pos) / 2, 0.03]}><cylinderGeometry args={[0.022, 0.022, Math.max(0.001, 1 - pos), 16]} /><meshBasicMaterial color="#7FE9FF" toneMapped={false} /></mesh> : null}
      </group>
      <Halo p={[0, 0, 0.35]} s={2.2} c="#FFC870" o={0.35 + 0.05 * Math.sin(t * 3)} />
      {pos !== null ? <group position={[0, pos * r, 0.35]}><Halo p={[0, 0, -0.1]} s={1.3} c="#9FEFFF" o={0.75} /><Doll p={[-0.17, -0.3, 0.05]} s={0.32} look={GIRL} pose={fallPose(t)} t={t} /><Doll p={[0.17, -0.34, 0]} s={0.37} look={PAPA} pose={fallPose(t, 2)} t={t} /></group> : null}
      {children}
    </>
  );
};

/** 地球の裏側の海と、穴の出口のうき輪。y: 飛び出した3人の高さ。逆さまに出てくる。 */
export const FarSea: React.FC<{ t: number; y: number; grab: number }> = ({ t, y, grab }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(90, 90, 120, 120).rotateX(-Math.PI / 2), []);
  const sea = useMemo(() => { const k = g.clone(), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.min(1, Math.max(0, (Math.hypot(x, z) - 2) / 3)); p.setY(i, d * (0.14 * Math.sin(x * 0.9 + t * 1.5) + 0.12 * Math.sin(z * 0.7 - t * 1.2 + x * 0.3)) - 0.1); } k.computeVertexNormals(); return k; }, [g, t]);
  return (
    <>
      <Daylight area={8} /><Clouds t={t} seed={15} y={40} />
      <mesh geometry={sea} receiveShadow><Mat c="#2F9FE0" rough={0.35} flat /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}><planeGeometry args={[900, 900]} /><Mat c="#2B8FD0" rough={0.5} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}><circleGeometry args={[1.35, 48]} /><meshBasicMaterial color="#1A1020" toneMapped={false} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} rotation={[Math.PI / 2, 0, (i * Math.PI) / 6]} position={[0, 0.12, 0]} castShadow receiveShadow><torusGeometry args={[1.55, 0.27, 16, 12, Math.PI / 6]} /><Mat c={i % 2 ? "#fff" : "#F2583E"} rough={0.5} /></mesh>)}
      <group position={[-7.5, -0.3 + 0.15 * Math.sin(t * 1.2), -13]} rotation={[0, 0.5, 0.06 * Math.sin(t)]}><Ball p={[0, 0, 0]} s={[1.9, 0.9, 1]} a={1.6} c="#3E5F8A" /><Ball p={[0.5, -0.45, 0.25]} s={[1.6, 0.7, 0.9]} a={1.5} c="#E6EEF6" /><Ball p={[2.0, 0.25, 1.25]} a={0.12} c="#14141C" /><Rod a={[-2.6, 0.3, 0]} b={[-3.7, 1.5, 0]} r={0.28} c="#3E5F8A" /><Ball p={[-3.9, 1.7, 0.5]} r={[0.6, 0, 0]} s={[0.7, 0.3, 1.3]} a={0.6} c="#3E5F8A" /><Ball p={[-3.9, 1.7, -0.5]} r={[-0.6, 0, 0]} s={[0.7, 0.3, 1.3]} a={0.6} c="#3E5F8A" />{Array.from({ length: 14 }, (_, i) => { const q = (i / 14 + t * 0.7) % 1; return <Ball key={i} p={[0.7 + Math.sin(i * 2.4) * q * 0.9, 1.3 + 4 * q - 3.4 * q * q, Math.cos(i * 2.4) * q * 0.7]} a={0.13} c="#E8F7FF" />; })}</group>
      <group position={[0, y, 0]} rotation={[0, 0, Math.PI]}><group position={[0, -0.85, 0]}><Fallers t={t} grab={grab} /></group></group>
      {y > 0.2 ? Array.from({ length: 18 }, (_, i) => { const a = i * 2.4, q = (i * 0.31 + t * 0.9) % 1; return <Ball key={i} p={[Math.cos(a) * (0.9 + q * 0.9), 0.3 + 2.6 * q - 2.6 * q * q, Math.sin(a) * (0.9 + q * 0.9)]} a={0.05} seg={8} c="#D8F2FF" />; }) : null}
    </>
  );
};
/** 細い穴を掘るやぐら。 */
export const Drill: React.FC<{ t: number; deep: number }> = ({ t, deep }) => (
  <group position={[0, 0, 0]}>
    {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.85, 0, -0.9]} b={[d * 0.16, 3.7, -0.35]} r={0.055} c="#E8604A" /><Rod a={[d * 0.85, 0, 0.0]} b={[d * 0.16, 3.7, -0.25]} r={0.055} c="#E8604A" />{[0.8, 1.6, 2.4, 3.1].map((y, i) => { const x = 0.85 - (y / 3.7) * 0.69, x2 = 0.85 - ((y + 0.6) / 3.7) * 0.69; return <group key={i}><Rod a={[-x, y, -0.1]} b={[x, y, -0.1]} r={0.035} c="#F3F0EA" /><Rod a={[-d * x, y, -0.1]} b={[d * x2, y + 0.6, -0.15]} r={0.03} c="#F3F0EA" /></group>; })}</group>)}
    <Box p={[0, 3.78, -0.28]} a={[0.55, 0.22, 0.4]} k={0.04} c="#F2C23E" /><Rod a={[0, 3.7, 0.08]} b={[0, -deep, 0.08]} r={0.045} c="#DDE3EC" />
    <group position={[0, -deep, 0.08]} rotation={[0, t * 9, 0]}><mesh position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.13, 0.3, 6]} /><Mat c="#9AA4B5" metal={0.4} rough={0.4} flat /></mesh></group>
    <Box p={[1.7, 0.45, -1.0]} a={[1.1, 0.9, 0.9]} k={0.05} c="#3E7FB8" />
  </group>
);
