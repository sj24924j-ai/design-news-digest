import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../shorts/kit";
import { rand } from "../shorts/util";
import { Box, Dog, Doll, Halo, Mat, Pines, Puff, Rod, SkyDome, Stars, type Look, type Pose, type V3 } from "./kit";

export const DAD: Look = { skin: "#F2C49B", hair: "#3A2A22", top: "#2F7F86", top2: "#F2C14E", pants: "#39435C", shoe: "#6B4630" };
export const KID: Look = { skin: "#F7D0AC", hair: "#5A3522", top: "#E8604A", top2: "#FBE3C0", pants: "#4A6FA8", shoe: "#F2EFE6", long: true, cap: "#3E63A8" };

/** 座って、棒の先のマシュマロを火にかざす。 */
export const roast = (t: number, k = 0): Pose => ({ hip: 0.4, lh: [0.16, 0.62 + Math.sin(t * 1.7 + k) * 0.015, 0.4], rh: [-0.2, 0.5, 0.26], lf: [0.17, 0.08, 0.5], rf: [-0.17, 0.08, 0.46], lean: 0.12, turn: Math.sin(t * 0.8 + k) * 0.25, nod: 0.05, tilt: Math.sin(t * 1.1 + k) * 0.05, mouth: "smile", eyes: 1 });
export const startle = (t: number): Pose => ({ hip: 0.4, lh: [0.42, 0.86 + Math.sin(t * 30) * 0.008, 0.3], rh: [-0.42, 0.84, 0.3], lf: [0.2, 0.08, 0.46], rf: [-0.2, 0.08, 0.5], lean: -0.12, turn: 0, nod: 0.12, mouth: "open", eyes: 1.45, brow: 1.6 });
export const ears = (t: number, k = 0): Pose => ({ hip: 0.4, lh: [0.33, 1.15 + Math.sin(t * 11 + k) * 0.008, 0.05], rh: [-0.33, 1.15 + Math.sin(t * 11 + k) * 0.008, 0.05], lf: [0.17, 0.08, 0.5], rf: [-0.17, 0.08, 0.46], lean: 0.1, turn: Math.sin(t * 2.2 + k) * 0.12, nod: 0.1, tilt: Math.sin(t * 5 + k) * 0.05, mouth: "flat", eyes: 0.4, brow: 1.5 });

const FLAME = `
varying vec2 u; uniform float t,k,sd;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15; }
void main(){
  vec2 p=vec2(u.x*2.-1.,u.y/max(k,.02));
  float w=fb(vec2(p.x*1.8+sd,p.y*1.7-t*2.3));
  p.x+=(fb(vec2(p.x*1.3+sd*3.,p.y*1.3-t*1.5))-.5)*.95*p.y;
  float body=.72*pow(max(0.,1.-p.y),.62)*(.55+.45*smoothstep(-.05,.22,p.y));
  float d=(body-abs(p.x))*2.1+(w-.52)*1.25*smoothstep(.05,.7,p.y)-p.y*.12;
  float a=smoothstep(.0,.16,d);
  vec3 c=mix(vec3(1.,.2,.03),vec3(1.,.52,.08),smoothstep(.08,.42,d));
  c=mix(c,vec3(1.,.88,.42),smoothstep(.38,.85,d)); c=mix(c,vec3(1.,.98,.82),smoothstep(.85,1.3,d));
  gl_FragColor=vec4(c,a*step(.02,k)*smoothstep(1.,.86,p.y));
  #include <colorspace_fragment>
}`;
/** ゆらぐ炎。カメラの方を向く1枚の板に、毎フレーム形を計算して描く。 */
const Flames: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const cam = useThree((x) => x.camera);
  const m = useMemo(() => [0, 1, 2].map((i) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { t: { value: 0 }, k: { value: 1 }, sd: { value: i * 5.3 } }, vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: FLAME })), []);
  if (k <= 0.01) return null;
  const ry = Math.atan2(cam.position.x, cam.position.z);
  m.forEach((x, i) => { x.uniforms.t.value = t + i * 1.7; x.uniforms.k.value = k; });
  return <group rotation={[0, ry, 0]}>{[[0, -0.12, 1.15, 1.5], [-0.17, 0.02, 0.75, 0.95], [0.16, 0.1, 0.8, 1.05]].map(([x, z, w, h], i) => <mesh key={i} position={[x, 0.06 + h / 2, z]} material={m[i]} renderOrder={5 + i}><planeGeometry args={[w, h]} /></mesh>)}</group>;
};
/** 焚き火。q: 消えてからの秒（負なら燃えている）。 */
export const Fire: React.FC<{ t: number; q: number }> = ({ t, q }) => {
  const k = q < 0 ? 1 : clamp01(1 - q / 0.16), fl = 1 + 0.14 * Math.sin(t * 17) + 0.1 * Math.sin(t * 29), em = q < 0 ? 1 : 0.55 * Math.exp(-q * 0.5) + 0.12;
  return (
    <group>
      {Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; return <mesh key={i} position={[Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5]} rotation={[i, i * 2, 0]} scale={[1, 0.8, 1.1]} castShadow receiveShadow><dodecahedronGeometry args={[0.115 + (i % 3) * 0.012, 0]} /><Mat c={["#8A8F98", "#767B86", "#9BA0A8"][i % 3]} flat /></mesh>; })}
      {[0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566; return <Rod key={i} a={[Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34]} b={[-Math.cos(a) * 0.05, 0.3, -Math.sin(a) * 0.05]} r={0.05} c="#5C3A22" glow="#FF3A08" gi={0.12 * em} />; })}
      {Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.05, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i)]}><icosahedronGeometry args={[0.042, 0]} /><meshBasicMaterial color={new THREE.Color("#FF4A12").multiplyScalar(em * (0.6 + 0.4 * Math.sin(t * 4 + i * 2)))} toneMapped={false} /></mesh>)}
      <Flames t={t} k={k} />
      <pointLight position={[0, 0.72, 0]} color="#FF9A45" intensity={15 * k * fl} distance={14} decay={1.7} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.004} shadow-normalBias={0.03} shadow-radius={4} />
      <pointLight position={[0, 0.2, 0]} color="#FF4A18" intensity={0.5 * em * (1 - k)} distance={3} />
      <Halo p={[0, 0.5, 0]} s={3.4} c="#FF8A30" o={0.55 * k * fl} />
      {q < 0 ? Array.from({ length: 22 }, (_, i) => { const p = (i / 22 + t * (0.32 + (i % 5) * 0.05)) % 1; return <Halo key={i} p={[Math.sin(i * 7 + p * 5) * 0.28 * (0.4 + p), 0.4 + p * 2.6, Math.cos(i * 5 + p * 4) * 0.28 * (0.4 + p)]} s={0.055} c="#FFB050" o={1 - p} />; }) : null}
      {q > 0 ? Array.from({ length: 26 }, (_, i) => { const a = q - i * 0.09; if (a < 0) return null; const p = a / 3.2; return p > 1 ? null : <Puff key={i} p={[Math.sin(i * 1.9 + a * 1.4) * 0.13 * (0.5 + p * 2), 0.35 + a * 0.75, Math.cos(i * 2.7 + a) * 0.1]} s={0.28 + p * 0.95} c="#B9C4DA" o={0.34 * clamp01(a * 5) * (1 - p)} />; }) : null}
    </group>
  );
};
/** ガスランタン。 */
export const Lantern: React.FC<{ p: V3; k: number; s?: number }> = ({ p, k, s = 1 }) => (
  <group position={p} scale={s}><mesh position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.1, 0.12, 0.1, 20]} /><Mat c="#C8443A" rough={0.4} /></mesh><mesh position={[0, 0.21, 0]}><cylinderGeometry args={[0.08, 0.08, 0.2, 20]} /><meshStandardMaterial color="#FFF2D0" emissive="#FFC870" emissiveIntensity={1.8 * k} transparent opacity={0.5 + 0.4 * k} roughness={0.15} /></mesh><mesh position={[0, 0.35, 0]} castShadow><coneGeometry args={[0.115, 0.09, 20]} /><Mat c="#C8443A" rough={0.4} /></mesh><mesh position={[0, 0.36, 0]}><torusGeometry args={[0.11, 0.009, 8, 24, Math.PI]} /><Mat c="#9AA3B0" metal={0.6} /></mesh><pointLight position={[0, 0.25, 0]} color="#FFC070" intensity={2.6 * k} distance={6} decay={1.8} /><Halo p={[0, 0.22, 0]} s={1.3} c="#FFC070" o={0.5 * k} /></group>
);
const Tent: React.FC<{ p: V3; ry: number; k: number }> = ({ p, ry, k }) => {
  const [g, inner] = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-1.25, 0); s.quadraticCurveTo(-0.5, 0.75, 0, 1.55); s.quadraticCurveTo(0.5, 0.75, 1.25, 0); s.lineTo(-1.25, 0);
    const h = new THREE.Path(); h.moveTo(-0.5, 0.02); h.quadraticCurveTo(-0.22, 0.6, 0, 1.12); h.quadraticCurveTo(0.22, 0.6, 0.5, 0.02); h.lineTo(-0.5, 0.02); s.holes.push(h);
    const i = new THREE.Shape(); i.moveTo(-1.2, 0.01); i.quadraticCurveTo(-0.48, 0.72, 0, 1.5); i.quadraticCurveTo(0.48, 0.72, 1.2, 0.01);
    return [new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 14 }), new THREE.ShapeGeometry(i, 14)];
  }, []);
  return <group position={p} rotation={[0, ry, 0]}><mesh geometry={g} position={[0, 0, -2.1]} castShadow receiveShadow><meshStandardMaterial color="#F2A33C" roughness={0.85} emissive="#FF8A20" emissiveIntensity={0.22 * k} side={THREE.DoubleSide} /></mesh><mesh geometry={inner} position={[0, 0, -1.4]}><meshStandardMaterial color="#B8662A" emissive="#FFB050" emissiveIntensity={0.75 * k} roughness={1} /></mesh><Box p={[0, 0.06, -0.55]} a={[0.75, 0.13, 1.2]} k={0.06} c="#4C6FB0" /><Box p={[-0.03, 0.17, -0.95]} a={[0.42, 0.12, 0.26]} k={0.05} c="#F4EBDD" /><Rod a={[-1.3, 0, 0.05]} b={[-1.95, 0.02, 0.5]} r={0.012} c="#E8E0D0" /><Rod a={[1.3, 0, 0.05]} b={[1.95, 0.02, 0.5]} r={0.012} c="#E8E0D0" /></group>;
};
const ground = () => {
  const g = new THREE.PlaneGeometry(60, 60, 110, 110); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color("#4E7A48"), b = new THREE.Color("#6B8F4C"), dirt = new THREE.Color("#9A7B56"), k = new THREE.Color(), R = rand(3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), shore = clamp01((-z - 4.6 - Math.sin(x * 0.5) * 0.5) / 1.6);
    p.setY(i, clamp01((r - 2.5) / 4) * (Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.14 + 0.05) - shore * 0.9);
    k.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(z * 2))).lerp(dirt, Math.max(clamp01((2.1 - r) / 1.1) * 0.85, clamp01(shore * 4) * 0.8)).multiplyScalar(0.9 + R() * 0.2);
    c.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return g;
};
const grassMesh = () => {
  const R = rand(21), m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.2, 4), new THREE.MeshStandardMaterial({ roughness: 1 }), 2600), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 2600; i++) { const a = R() * 6.283, r = 1.9 + R() ** 0.7 * 9; const x = Math.cos(a) * r, z = Math.sin(a) * r; o.position.set(x, z < -4.4 ? -5 : 0.08, z); o.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); o.scale.setScalar(0.6 + R() * 0.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(["#5E9450", "#7DAA58", "#4A7F46"][i % 3])); }
  m.receiveShadow = true; m.frustumCulled = false;
  return m;
};
const forest = () => { const R = rand(12), out: V3[] = []; for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1; out.push([side * (4.3 + R() * 9), 3.5 - R() * 8.2, 3 + R() * 3.4]); } for (let i = 0; i < 90; i++) out.push([(R() - 0.5) * 90, -36 - R() * 10, 3.4 + R() * 3]); return out; };

/** 湖のキャンプ場。q: 酸素が消えてからの秒。 */
export const Camp: React.FC<{ t: number; q: number; dad: Pose; kid: Pose; sticks?: boolean }> = ({ t, q, dad, kid, sticks = true }) => {
  const [gr, grass, trees] = useMemo(() => [ground(), grassMesh(), forest()], []);
  const k = q < 0 ? 1 : clamp01(1 - q / 0.2), alert = q < 0 ? 0 : clamp01(q / 0.35);
  const stick = (c: string) => <><Rod a={[0.15, 0.18, 0.3]} b={[0.05, 0.12, 1.12]} r={0.014} c="#8A5E38" /><Box p={[0.045, 0.118, 1.18]} a={[0.1, 0.1, 0.12]} k={0.035} c={c} /></>;
  return (
    <>
      <SkyDome top="#141C4E" mid="#34508F" low="#93A3CF" /><Stars o={0.75 + 0.25 * (1 - k)} />
      <hemisphereLight args={["#B9C9F2", "#5A6474", 1.25]} />
      <directionalLight position={[7, 11, -9]} color="#D6E2FF" intensity={2.1} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0008} shadow-normalBias={0.03} />
      <directionalLight position={[-3, 5, 9]} color="#C9D4F2" intensity={0.95} />
      <mesh position={[34, 82, -240]}><sphereGeometry args={[8, 32, 32]} /><meshBasicMaterial color="#FFF6DC" toneMapped={false} fog={false} /></mesh><Halo p={[34, 82, -238]} s={70} c="#C9D8FF" o={0.55} />
      {/* 山と湖 */}
      {[[-52, 27, "#6478AC"], [-14, 34, "#5A6EA4"], [14, 22, "#7084B6"], [46, 33, "#5F74A9"], [84, 27, "#6478AC"], [-92, 33, "#5A6EA4"]].map(([x, h, c], i) => <group key={i} position={[x as number, -3, -130 - (i % 3) * 14]}><mesh position={[0, (h as number) / 2, 0]} rotation={[0, i, 0]}><coneGeometry args={[(h as number) * 0.95, h as number, 7]} /><meshStandardMaterial color={c as string} roughness={1} flatShading /></mesh><mesh position={[0, (h as number) * 0.86, 0]} rotation={[0, i, 0]}><coneGeometry args={[(h as number) * 0.27, (h as number) * 0.285, 7]} /><meshStandardMaterial color="#DCE6FA" roughness={0.9} flatShading /></mesh></group>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, -30]} receiveShadow><planeGeometry args={[220, 56]} /><meshStandardMaterial color="#4C72B4" roughness={0.3} metalness={0.15} /></mesh>
      {Array.from({ length: 46 }, (_, i) => { const z = -7 - (i / 46) ** 1.6 * 28, w = 0.6 + ((i * 37) % 10) / 6; return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[3.4 * (-z / 25) + Math.sin(i * 5.1 + t * 0.9) * 0.9, -0.3, z]}><planeGeometry args={[w * (0.6 + 0.4 * Math.sin(t * 2 + i)), 0.045 + i * 0.002]} /><meshBasicMaterial color="#DCE8FF" transparent opacity={0.5} toneMapped={false} /></mesh>; })}
      <mesh geometry={gr} receiveShadow><meshStandardMaterial vertexColors roughness={1} /></mesh><primitive object={grass} /><Pines at={trees} />
      <Tent p={[-1.75, 0, -2.7]} ry={0.62} k={k} />
      {/* 丸太のいす・荷物 */}
      <Rod a={[-1.72, 0.17, -0.1]} b={[-0.72, 0.17, -1.2]} r={0.17} c="#7A5236" /><Rod a={[0.72, 0.16, -1.12]} b={[1.7, 0.16, -0.1]} r={0.16} c="#7A5236" />
      <Rod a={[1.5, 0, -1.6]} b={[1.5, 0.42, -1.6]} r={0.24} r2={0.22} c="#8A5E3C" /><Lantern p={[1.5, 0.42, -1.6]} k={k} s={1.15} />
      <Box p={[2.3, 0.27, -1.0]} r={[0, -0.5, 0]} a={[0.72, 0.5, 0.45]} k={0.07} c="#3E7FB8" /><Box p={[2.3, 0.55, -1.0]} r={[0, -0.5, 0]} a={[0.76, 0.1, 0.49]} k={0.04} c="#F4F1E8" />
      <group position={[-0.85, 0, 0.95]}><mesh position={[0, 0.09, 0]} castShadow><cylinderGeometry args={[0.075, 0.065, 0.16, 20]} /><Mat c="#E8E2D2" rough={0.4} /></mesh><mesh position={[0.09, 0.09, 0]} castShadow><torusGeometry args={[0.045, 0.013, 8, 18]} /><Mat c="#E8E2D2" rough={0.4} /></mesh></group>
      <Doll p={[-1.12, 0, -0.62]} ry={0.92} look={DAD} pose={dad} t={t} hold={sticks ? stick("#FFF6E8") : null} />
      <Doll p={[1.08, 0, -0.58]} ry={-0.92} s={0.8} look={KID} pose={kid} t={t + 1.7} hold={sticks ? stick("#F8DDB0") : null} />
      <Dog p={[0.1, 0, -1.7]} ry={-0.12} s={1} t={t} alert={alert} />
      <Fire t={t} q={q} />
    </>
  );
};
export const FIRE_LOOK: V3 = [0, 0.7, -0.3];
