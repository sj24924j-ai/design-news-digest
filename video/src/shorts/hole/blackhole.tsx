import { ThreeCanvas } from "@remotion/three";
import { useMemo } from "react";
import * as THREE from "three";

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** 光の道すじを重力で曲げながら1画素ずつ追いかける。長さの単位はブラックホールの半径(rs=1)。 */
const FRAG = `
uniform vec3 cam, right, up, fwd; uniform vec2 shift; uniform float zoom, t, disk, band, gain;
varying vec2 vUv;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.5 + n3(p*2.1+5.)*.27 + n3(p*4.3+9.)*.15 + n3(p*8.7+2.)*.08; }
vec3 stars(vec3 d, float s, float dens){
  vec3 q = d*s, i = floor(q), f = fract(q) - .5;
  float r = h3(i);
  if (r > dens) return vec3(0.);
  vec3 o = (vec3(h3(i+7.), h3(i+13.), h3(i+29.)) - .5) * .5;
  float a = smoothstep(.12, .0, length(f - o)) * (.35 + 1.5*pow(h3(i+3.), 5.));
  return a * mix(vec3(1.,.82,.62), vec3(.72,.85,1.), h3(i+17.));
}
vec3 sky(vec3 d){
  vec3 c = stars(d, 17., .4) * 2.4 + stars(d, 31., .4) * 1.9 + stars(d, 58., .4) * 1.5;
  float b = dot(d, normalize(vec3(.35,.8,.45)));
  float m = exp(-b*b*9.);
  float g = fbm(d*3.2 + 4.), k = fbm(d*6.5 + 11.);
  c += band * m * (vec3(.62,.47,.42)*g*g*2.6 + vec3(.20,.24,.42)*k*.9) * smoothstep(.75,.3, k*exp(-b*b*70.));
  return c;
}
void main(){
  vec2 s = (vUv - .5) * vec2(1080., 1920.) / 960. - shift;
  vec3 v = normalize(fwd*zoom + right*s.x + up*s.y), p = cam;
  float r = length(p);
  float h2 = dot(cross(p,v), cross(p,v)), trans = 1.;
  vec3 col = vec3(0.);
  bool eaten = false;
  float far = max(r*1.2, 16.);
  for (int i = 0; i < 170; i++){
    float dt = clamp(r*.10, .035, 2.);
    if (r > 14.) dt = max(dt, (r-12.)*.55);
    v += -1.5*h2*p/(r*r*r*r*r)*dt;
    vec3 q = p + v*dt;
    if (disk > .001 && p.y*q.y < 0.){
      vec3 x = mix(p, q, p.y/(p.y-q.y));
      float a = length(x.xz);
      if (a > 2.7 && a < 9.5){
        float w = 2.6/pow(a,1.5), an = atan(x.z,x.x) + t*w;
        float f = fbm(vec3(a*3.4, cos(an)*2.6, sin(an)*2.6 + 9.));
        float e = smoothstep(2.7,3.3,a) * smoothstep(9.5,5.2,a);
        vec3 dir = normalize(vec3(-x.z, 0., x.x));
        float dop = 1. + .42*dot(dir, -normalize(v))*sqrt(3./a);
        float br = pow(dop, 3.) * pow(3.3/a, 1.35) * (.35 + 1.75*f*f*1.6);
        vec3 c = mix(vec3(1.,.30,.05), vec3(1.,.82,.52), clamp(br*.75,0.,1.));
        c = mix(c, vec3(1.,.97,.9), clamp(br-.95,0.,1.));
        float op = e * clamp(.35 + f*1.1, 0., 1.) * disk;
        col += trans * c * br * 1.55 * op;
        trans *= 1. - op*.86;
      }
    }
    p = q; r = length(p);
    if (r < 1.02){ eaten = true; break; }
    if (r > far && dot(p,v) > 0.) break;
    if (trans < .02) break;
  }
  if (!eaten) col += trans * sky(normalize(v));
  col *= gain;
  col = 1. - exp(-col*1.25);
  gl_FragColor = vec4(col, 1.);
}`;

export type HoleProps = {
  t: number;
  /** ブラックホールまでの距離（半径の何倍か）。1.6 以上 */
  dist: number;
  /** 円盤を見下ろす角度（度） */
  tilt?: number;
  /** まわりを回る角度（ラジアン） */
  orbit?: number;
  roll?: number;
  /** 画面のどこに中心を置くか（px） */
  x?: number;
  y?: number;
  zoom?: number;
  disk?: number;
  band?: number;
  gain?: number;
};
/** 描画は少し粗くして引き伸ばす（輪郭がぼやけた絵なので目立たない）。 */
const Q = 0.9;

export const BlackHole: React.FC<HoleProps> = ({ t, dist, tilt = 9, orbit = 0, roll = 0, x = 540, y = 800, zoom = 1.6, disk = 1, band = 1, gain = 1 }) => {
  const { u, mat } = useMemo(() => {
    const un = {
      cam: { value: new THREE.Vector3() }, right: { value: new THREE.Vector3() }, up: { value: new THREE.Vector3() }, fwd: { value: new THREE.Vector3() },
      shift: { value: new THREE.Vector2() }, zoom: { value: 1 }, t: { value: 0 }, disk: { value: 1 }, band: { value: 1 }, gain: { value: 1 },
    };
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    m.uniforms = un;
    return { u: un, mat: m };
  }, []);
  const e = (tilt * Math.PI) / 180;
  const cam = new THREE.Vector3(Math.cos(e) * Math.sin(orbit), Math.sin(e), Math.cos(e) * Math.cos(orbit)).multiplyScalar(dist);
  const fwd = cam.clone().multiplyScalar(-1).normalize();
  const r0 = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const u0 = new THREE.Vector3().crossVectors(r0, fwd);
  u.cam.value.copy(cam);
  u.fwd.value.copy(fwd);
  u.right.value.copy(r0).multiplyScalar(Math.cos(roll)).addScaledVector(u0, Math.sin(roll));
  u.up.value.copy(u0).multiplyScalar(Math.cos(roll)).addScaledVector(r0, -Math.sin(roll));
  u.shift.value.set((x - 540) / 960, (960 - y) / 960);
  u.zoom.value = zoom;
  u.t.value = t;
  u.disk.value = disk;
  u.band.value = band;
  u.gain.value = gain;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${1 / Q})`, transformOrigin: "0 0" }}>
      <ThreeCanvas width={1080 * Q} height={1920 * Q} flat linear gl={{ antialias: false }}>
        <mesh frustumCulled={false} material={mat}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      </ThreeCanvas>
    </div>
  );
};

/** 黒い影（光が出てこられない範囲）の見かけの半径(px)。 */
export const shadowPx = (dist: number, zoom = 1.6) => {
  const s = Math.min(0.999, (2.598 * Math.sqrt(1 - 1 / dist)) / dist);
  return Math.tan(Math.asin(s)) * zoom * 960;
};
