import { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../toy/kit";

/** 輪のこさと色（土星の輪を、星の半径 = 1 でそのまま縮めたもの）。 */
const RING = `
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float n1(float x){ float i=floor(x), f=fract(x); return mix(h1(i), h1(i+1.), f*f*(3.-2.*f)); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float a=h1(i.x+i.y*57.), b=h1(i.x+1.+i.y*57.), c=h1(i.x+(i.y+1.)*57.), d=h1(i.x+1.+(i.y+1.)*57.); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float prof(float r){
  float a = smoothstep(1.24,1.28,r)*(1.-smoothstep(1.51,1.54,r))*(.16+.22*n1(r*90.));
  a += smoothstep(1.52,1.56,r)*(1.-smoothstep(1.94,1.955,r))*(.74+.24*n1(r*70.));
  a += smoothstep(2.015,2.03,r)*(1.-smoothstep(2.25,2.27,r))*(.56+.18*n1(r*55.));
  a *= 1.-.8*smoothstep(.012,.004,abs(r-2.214));
  return clamp(a, 0., 1.);
}
vec3 tone(float r){ vec3 c = mix(vec3(.56,.50,.43), vec3(.97,.88,.70), smoothstep(1.45,1.62,r)); c = mix(c, vec3(.84,.79,.71), smoothstep(1.95,2.03,r)); return c*(.82+.3*n1(r*38.)); }
`;
const VS = "varying vec3 vP; varying vec2 vL; void main(){ vL = position.xy; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }";
const RING_FS = `
uniform vec3 c, sun; uniform float R, grow, op, bright, melt, rock, t; varying vec3 vP; varying vec2 vL; ${RING}
void main(){
  vec3 P = (vP-c)/R; float r = length(vL), a = atan(vL.y, vL.x), q = (a+3.14159265)/6.2831853;
  float k = prof(r), d = dot(P, sun), lit = d < 0. ? smoothstep(.985,1.02,length(P-sun*d)) : 1.;
  if (q > grow) discard;
  float edge = grow < 1. ? smoothstep(.1, 0., grow-q) : 0.;
  float g = n2(vec2(r*26., a*9.+t*.4))*.6 + n2(vec2(r*70., a*30.-t*.7))*.4;
  k *= 1.-smoothstep(g-.12, g+.12, melt*1.02-.13);
  vec3 col = tone(r); float s = n2(vec2(r*160., a*140.)); col = mix(col, vec3(.55,.42,.33)*(.8+.4*s), rock); k *= mix(1., .75+.3*s, rock);
  col *= (.07+1.0*lit)*bright; col += vec3(1.,.95,.8)*edge*1.4;
  gl_FragColor = vec4(col, clamp(k*op*(.35+.65*lit)+edge*k*.5, 0., 1.));
}`;
/** 輪。group の xy 平面にのる。c と R は星の中心と半径（ワールド座標）。 */
export const Ring: React.FC<{ c: V3; R: number; sun: V3; grow?: number; op?: number; bright?: number; melt?: number; rock?: number; t?: number }> = ({ c, R, sun, grow = 1, op = 1, bright = 1, melt = 0, rock = 0, t = 0 }) => {
  const g = useMemo(() => new THREE.RingGeometry(1.22, 2.29, 256, 4), []);
  const m = useMemo(() => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: RING_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3() }, R: { value: 1 }, grow: { value: 1 }, op: { value: 1 }, bright: { value: 1 }, melt: { value: 0 }, rock: { value: 0 }, t: { value: 0 } } }), []);
  const u = m.uniforms; u.c.value.set(...c); u.sun.value.set(...sun).normalize(); u.R.value = R; u.grow.value = grow; u.op.value = op; u.bright.value = bright; u.melt.value = melt; u.rock.value = rock; u.t.value = t;
  return <mesh geometry={g} material={m} scale={R} renderOrder={3} frustumCulled={false} />;
};
/** 星をまわる輪（赤道の面）。 */
export const RingAround: React.FC<Omit<React.ComponentProps<typeof Ring>, "c">> = (p) => <group rotation={[-Math.PI / 2, 0, 0]}><Ring c={[0, 0, 0]} {...p} /></group>;

const SHADE_FS = `
uniform vec3 sun; uniform float R, op; varying vec3 vP; ${RING}
void main(){ vec3 P = vP/R; float n = dot(normalize(P), sun), s = -P.y/sun.y; if (n < 0. || s < 0.) discard; vec3 Q = P + sun*s; gl_FragColor = vec4(.01,.02,.07, prof(length(Q.xz))*op*smoothstep(0.,.25,n)); }`;
/** 地球に落ちる輪の影。中心は原点。 */
export const RingShade: React.FC<{ R: number; sun: V3; op: number }> = ({ R, sun, op }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: SHADE_FS, transparent: true, depthWrite: false, uniforms: { sun: { value: new THREE.Vector3() }, R: { value: 1 }, op: { value: 1 } } }), []);
  m.uniforms.sun.value.set(...sun).normalize(); m.uniforms.R.value = R; m.uniforms.op.value = op;
  return <mesh material={m} scale={R * 1.012} renderOrder={4}><sphereGeometry args={[1, 96, 64]} /></mesh>;
};

/** 地上から見た空の座標。緯度 lat の人が原点に立ち、南（-z）を向く。 */
const basis = (lat: number) => { const f = (lat * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f); return new THREE.Matrix4().makeBasis(new THREE.Vector3(0, c, -s), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, s, c)); };
/** 太陽の方向。h: 南中からの時間（時）、dec: 太陽の赤緯（冬至は -23.4）。 */
export const sunFrom = (lat: number, h: number, dec = 0): V3 => { const a = (-h * Math.PI) / 12, d = (dec * Math.PI) / 180, q = new THREE.Vector3(Math.cos(a) * Math.cos(d), Math.sin(a) * Math.cos(d), Math.sin(d)).applyMatrix4(basis(lat)); return [q.x, q.y, q.z]; };
const SKY_R = 160;
/** 地上から見上げた輪。 */
export const SkyRing: React.FC<{ lat: number; sun: V3; op?: number; bright?: number }> = ({ lat, sun, op = 1, bright = 1 }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromRotationMatrix(basis(lat)), [lat]);
  return <group position={[0, -SKY_R, 0]} quaternion={q}><Ring c={[0, -SKY_R, 0]} R={SKY_R} sun={sun} op={op} bright={bright} /></group>;
};
/** 赤道から見た輪。真上を通る、細い光の線。 */
export const SkyLine: React.FC<{ glow: number }> = ({ glow }) => <group position={[0, -SKY_R, 0]} rotation={[0, Math.PI / 2, 0]}>{[[0.28, 1], [0.8, 0.35], [2.2, 0.12]].map(([a, o]) => <mesh key={a} renderOrder={3}><torusGeometry args={[SKY_R * 1.6, a, 8, 300]} /><meshBasicMaterial color={[1, 0.95, 0.8]} transparent opacity={o * glow} depthWrite={false} fog={false} blending={a > 0.3 ? THREE.AdditiveBlending : THREE.NormalBlending} /></mesh>)}</group>;
