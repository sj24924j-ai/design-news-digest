import { ThreeCanvas } from "@remotion/three";
import { useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { rand } from "../util";

const cache = new Map<string, Promise<THREE.Texture>>();
const load = (name: string) => {
  let p = cache.get(name);
  if (!p) {
    p = new THREE.TextureLoader().loadAsync(staticFile(`moon/${name}`)).then((tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      return tex;
    });
    cache.set(name, p);
  }
  return p;
};

/** 画像を全部読み終わるまで書き出しを待たせる。 */
export const useTextures = (names: string[]) => {
  const [handle] = useState(() => delayRender("テクスチャ読み込み", { timeoutInMilliseconds: 90000 }));
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  useEffect(() => {
    Promise.all(names.map(load)).then(setTex).catch(cancelRender);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (tex) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
  }, [tex, handle]);
  return tex;
};

const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vE; varying vec3 vT;
void main(){
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec3 e = cross(vec3(0.,1.,0.), normal);
  vE = normalize(mat3(modelMatrix) * (length(e) < 1e-4 ? vec3(1.,0.,0.) : e));
  vT = normalize(cross(vN, vE));
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const EARTH_FRAG = `
uniform sampler2D day, night, topo, water, cloud; uniform vec3 sun; uniform float drift, hot, cold, bright, split, seaMove, sunI, arid;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vE; varying vec3 vT;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(sun);
  float px = 1./2048.;
  float hx = texture2D(topo, vUv+vec2(px,0.)).r - texture2D(topo, vUv-vec2(px,0.)).r;
  float hy = texture2D(topo, vUv+vec2(0.,2.*px)).r - texture2D(topo, vUv-vec2(0.,2.*px)).r;
  vec3 Nb = normalize(N - (vE*hx + vT*hy) * 2.2);
  float ndl = dot(N, L);
  float H0 = hot * mix(1., smoothstep(-.02,.4,ndl), split), C0 = cold * mix(1., smoothstep(.1,-.2,ndl), split);
  float lit = smoothstep(-.12, .55, dot(Nb, L)*.7 + ndl*.3) * sunI;
  lit += split * C0 * .62 * (.6 + .4*dot(Nb, V));
  vec3 d = pow(texture2D(day, vUv).rgb, vec3(.86)) * 1.25;
  float wet = texture2D(water, vUv).r;
  float lat = abs(vUv.y - .5) * 2.;
  float grain = texture2D(topo, vUv*vec2(3.,2.)).r, grain0 = texture2D(topo, vUv).r;
  // 自転停止：水が極へ集まり、赤道の海底があらわれる（境目は雑音で崩す）
  float edge = (texture2D(cloud, vUv*vec2(2.,1.)).a - .4) * .16 + (texture2D(cloud, vUv*vec2(5.,3.)).a - .4) * .07;
  float bare = smoothstep(.03, -.03, lat + edge - seaMove*.44) * step(.001, seaMove) * wet;
  // 海が干上がる：浅い所から先に底が見える
  float deep = texture2D(cloud, vUv*vec2(3.,2.) + .21).a * .7 + texture2D(cloud, vUv*vec2(9.,6.) + .5).a * .3;
  bare = max(bare, smoothstep(deep - .08, deep + .02, arid*1.2 - .08) * step(.001, arid) * wet);
  float bed = texture2D(cloud, vUv*vec2(4.,3.) + .37).a * .6 + dot(d, vec3(.5));
  d = mix(d, mix(vec3(.34,.25,.17), vec3(.78,.64,.44), clamp(bed,0.,1.)), bare);
  float flood = smoothstep(-.03, .03, lat + edge - 1. + seaMove*.40) * step(.001, seaMove) * (1. - wet) * smoothstep(.42,.25,grain0);
  d = mix(d, vec3(.02,.09,.24), flood);
  wet = max(wet * (1. - bare), flood);
  // 灼熱：陸は砂の色、海は濁る ／ 極寒：氷が低緯度まで広がる
  vec3 dry = mix(vec3(.78,.42,.17), vec3(.95,.63,.30), dot(d, vec3(.45)));
  d = mix(d, mix(dry, vec3(.30,.16,.13), wet), H0*.86);
  float ice = smoothstep(1. - C0*1.02, 1.12 - C0*.95, lat + grain*.25);
  d = mix(d, vec3(.86,.93,1.) * (.82 + .3*grain), ice * step(.001, C0));
  float c = texture2D(cloud, vUv + vec2(drift, 0.)).a;
  float cs = texture2D(cloud, vUv + vec2(drift + .004, .003)).a;
  float cl = c * (1. - H0*.75) * (1. - arid*.92);
  vec3 col = d * (1. - .45*cs*(1.-H0)) * lit;
  vec3 H = normalize(L + V);
  col += vec3(1.,.93,.8) * pow(max(dot(N,H),0.), 60.) * wet * .55 * sunI * step(0., ndl) * (1.-cl) * (1.-C0*.8);
  col = mix(col, vec3(1.) * (smoothstep(-.15,.5,ndl)*sunI + split*C0*.55), cl*.88);
  vec3 n = texture2D(night, vUv).rgb; 
  col += n * n * vec3(2.2,1.6,.9) * max(smoothstep(.12,-.16, ndl), 1. - sunI) * (1.-cl*.7) * (1. - split);
  float rim = pow(1. - max(dot(N,V),0.), 2.6);
  vec3 air = mix(mix(vec3(.28,.58,1.), vec3(1.,.45,.16), H0), vec3(.72,.9,1.), C0*.6);
  col += air * rim * (smoothstep(-.35,.6,ndl)) * 1.05 * sunI;
  gl_FragColor = vec4(col * bright, 1.);
}`;

const AIR_FRAG = `
uniform vec3 sun; uniform float hot, cold, bright, split, sunI;
varying vec3 vN; varying vec3 vP;
void main(){
  vec3 V = normalize(cameraPosition - vP);
  float k = max(dot(-normalize(vN), V), 0.);
  float a = pow(smoothstep(0., .42, k), 2.4) * .95;
  float s = smoothstep(-.45,.6, dot(normalize(vN), normalize(sun)));
  vec3 air = mix(mix(vec3(.30,.60,1.), vec3(1.,.42,.12), hot), vec3(.75,.92,1.), cold*.6*(1.-split));
  vec3 g = air * a * s * bright * sunI;
  gl_FragColor = vec4(g, max(g.r, max(g.g, g.b)) * .6);
}`;

const MOON_FRAG = `
uniform sampler2D color, bump; uniform vec3 sun; uniform float glow, fade;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vE; varying vec3 vT;
void main(){
  vec3 N = normalize(vN), L = normalize(sun);
  float px = 1./2048.;
  float hx = texture2D(bump, vUv+vec2(px,0.)).r - texture2D(bump, vUv-vec2(px,0.)).r;
  float hy = texture2D(bump, vUv+vec2(0.,px)).r - texture2D(bump, vUv-vec2(0.,px)).r;
  vec3 Nb = normalize(N - (vE*hx + vT*hy) * 1.9);
  float l = smoothstep(-.04,.85, dot(Nb,L)) * smoothstep(-.1,.12,dot(N,L));
  vec3 c = texture2D(color, vUv).rgb;
  c = c*c*2.7;
  vec3 col = c * (l + .025) + glow * vec3(1.,.95,.82);
  gl_FragColor = vec4(col, fade);
}`;

/** <shaderMaterial uniforms={…}> は最初の値がコピーされ、後の更新が届かないので、マテリアルを直接作る。 */
const shader = (uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, opt: THREE.ShaderMaterialParameters = {}) => {
  const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, ...opt });
  m.uniforms = uniforms;
  return m;
};
const ADD: THREE.ShaderMaterialParameters = { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false };

type V3 = [number, number, number];

export type EarthProps = { pos: V3; r: number; spin: number; tilt?: number; sun: V3; hot?: number; cold?: number; bright?: number; axis?: number; drift?: number; split?: number; sea?: number; sunI?: number; dry?: number };
export type MoonProps = { pos: V3; r: number; spin?: number; sun: V3; glow?: number; fade?: number };

export const Earth: React.FC<EarthProps & { tex: THREE.Texture[] }> = ({ tex, pos, r, spin, tilt = 23.4, sun, hot = 0, cold = 0, bright = 1, axis = 0, drift, split = 0, sea = 0, sunI = 1, dry = 0 }) => {
  const u = useMemo(
    () => ({
      day: { value: tex[0] }, night: { value: tex[1] }, topo: { value: tex[2] }, water: { value: tex[3] }, cloud: { value: tex[4] },
      sun: { value: new THREE.Vector3() }, drift: { value: 0 }, hot: { value: 0 }, cold: { value: 0 }, bright: { value: 1 }, split: { value: 0 }, seaMove: { value: 0 }, sunI: { value: 1 }, arid: { value: 0 },
    }),
    [tex],
  );
  const { ground, air } = useMemo(() => ({ ground: shader(u, VERT, EARTH_FRAG), air: shader(u, VERT, AIR_FRAG, { ...ADD, side: THREE.BackSide }) }), [u]);
  u.sun.value.set(...sun);
  u.drift.value = drift ?? spin * 0.02;
  u.split.value = split;
  u.seaMove.value = sea;
  u.sunI.value = sunI;
  u.arid.value = dry;
  u.hot.value = hot;
  u.cold.value = cold;
  u.bright.value = bright;
  return (
    <group position={pos} rotation={[0, 0, (-tilt * Math.PI) / 180]}>
      <mesh rotation={[0, spin, 0]} scale={r} material={ground}>
        <sphereGeometry args={[1, 128, 96]} />
      </mesh>
      <mesh scale={r * 1.13} material={air}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
      {axis > 0 ? (
        <mesh>
          <cylinderGeometry args={[r * 0.011, r * 0.011, r * 2.4 * axis, 16]} />
          <meshBasicMaterial color="#FFC24A" toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};

export const Moon: React.FC<MoonProps & { tex: THREE.Texture[] }> = ({ tex, pos, r, spin = 0, sun, glow = 0, fade = 1 }) => {
  const u = useMemo(() => ({ color: { value: tex[5] }, bump: { value: tex[6] }, sun: { value: new THREE.Vector3() }, glow: { value: 0 }, fade: { value: 1 } }), [tex]);
  const mat = useMemo(() => shader(u, VERT, MOON_FRAG, { transparent: true }), [u]);
  u.sun.value.set(...sun);
  u.glow.value = glow;
  u.fade.value = fade;
  return (
    // three の球は u=0.5 が +X を向くので、手前(+Z)へ回す
    <mesh position={pos} rotation={[0, -Math.PI / 2 + spin, 0]} scale={Math.max(r, 0.0001)} material={mat}>
      <sphereGeometry args={[1, 128, 96]} />
    </mesh>
  );
};

const DUST_VERT = `
attribute vec3 vel; attribute float size; uniform float p; varying float vA; varying float vS;
void main(){
  float e = 1. - pow(1. - clamp(p,0.,1.), 3.);
  vec3 q = position + vel * e;
  vA = pow(1. - clamp(p,0.,1.), 1.6); vS = size;
  vec4 mv = modelViewMatrix * vec4(q, 1.);
  gl_PointSize = size * 46. / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const DUST_FRAG = `
varying float vA; varying float vS;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .05, d) * vA;
  gl_FragColor = vec4(mix(vec3(1.,.9,.72), vec3(.8,.88,1.), fract(vS*7.)) * a, a * .6);
}`;

/** 月が砕けて散る塵。p は 0→1。 */
const Dust: React.FC<{ pos: V3; r: number; p: number }> = ({ pos, r, p }) => {
  const { geo, u, mat } = useMemo(() => {
    const R = rand(11);
    const n = 5200;
    const a = new Float32Array(n * 3), v = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const z = R() * 2 - 1, th = R() * Math.PI * 2, q = Math.sqrt(1 - z * z), rr = Math.cbrt(R());
      const d = [q * Math.cos(th), z, q * Math.sin(th)];
      const sp = 0.25 + Math.pow(R(), 3) * 3.4;
      for (let k = 0; k < 3; k++) {
        a[i * 3 + k] = d[k] * rr * 0.9;
        v[i * 3 + k] = d[k] * sp + (R() - 0.5) * 0.35;
      }
      s[i] = 0.35 + Math.pow(R(), 4) * 2.4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    g.setAttribute("vel", new THREE.BufferAttribute(v, 3));
    g.setAttribute("size", new THREE.BufferAttribute(s, 1));
    const un = { p: { value: 0 } };
    return { geo: g, u: un, mat: shader(un, DUST_VERT, DUST_FRAG, ADD) };
  }, []);
  u.p.value = p;
  return (
    <points geometry={geo} position={pos} scale={r} frustumCulled={false} material={mat}>
    </points>
  );
};

const SUN_FRAG = `
uniform float t, bright; varying vec3 vN; varying vec3 vP; varying vec2 vUv;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.1+3.7; a*=.5; } return s; }
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  float k = max(dot(N,V),0.);
  vec3 q = N*3.2 + vec3(0., t*.08, 0.);
  float f = fbm(q + fbm(q*1.7 + t*.12)*1.6);
  float g = fbm(N*11. + t*.2);
  vec3 c = mix(vec3(.95,.25,.02), vec3(1.,.72,.18), smoothstep(.25,.6,f));
  c = mix(c, vec3(1.,.97,.75), smoothstep(.5,.85,f*.7+g*.4));
  c *= .72 + .55*pow(k,.6);
  c += vec3(1.,.45,.08) * pow(1.-k, 2.5) * .9;
  gl_FragColor = vec4(c * bright, 1.);
}`;
export type SunProps = { pos: V3; r: number; t: number; bright?: number };
const Sun: React.FC<SunProps> = ({ pos, r, t, bright = 1 }) => {
  const { u, mat } = useMemo(() => {
    const un = { t: { value: 0 }, bright: { value: 1 } };
    return { u: un, mat: shader(un, VERT, SUN_FRAG) };
  }, []);
  u.t.value = t;
  u.bright.value = bright;
  return (
    <mesh position={pos} scale={r} material={mat}>
      <sphereGeometry args={[1, 96, 64]} />
    </mesh>
  );
};

/** 3Dの地球と月。カメラは原点の手前 z=10 から見る（画面の縦が約10単位）。 */
export const Space: React.FC<{ earth?: EarthProps; moon?: MoonProps; dust?: { pos: V3; r: number; p: number }; star?: SunProps }> = ({ earth, moon, dust, star }) => {
  const tex = useTextures(["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png", "moon_color.jpg", "moon_bump.jpg"]);
  return (
    <ThreeCanvas width={1080} height={1920} flat linear camera={{ fov: 53.13, position: [0, 0, 10], near: 0.1, far: 100 }} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
      {tex && earth ? <Earth tex={tex} {...earth} /> : null}
      {tex && moon && moon.r > 0.001 ? <Moon tex={tex} {...moon} /> : null}
      {star && star.r > 0.001 ? <Sun {...star} /> : null}
      {dust && dust.p > 0 && dust.p < 1 ? <Dust {...dust} /> : null}
    </ThreeCanvas>
  );
};

/** 3D座標(z=0付近)を画面のpxに直す。文字や線を3Dに重ねるために使う。 */
export const toPx = (x: number, y: number): [number, number] => [540 + x * 192, 960 - y * 192];
