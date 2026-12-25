import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../shorts/kit";
import { lerp, rand } from "../shorts/util";
import { Ball, Box, type V3 } from "./kit";

const noise = (x: number, y: number, z: number) => (Math.sin(x * 4.1 + 1.3) * Math.sin(y * 4.7 + 0.4) + Math.sin(y * 3.9 + 2) * Math.sin(z * 4.5 + 1.1) + Math.sin(z * 4.3) * Math.sin(x * 4.9 + 2.2)) * 0.3 + (Math.sin(x * 11.3 + 3 * Math.sin(y * 3)) * Math.sin(y * 12.1 + 1) + Math.sin(z * 11.7 + 3 * Math.sin(x * 3)) * Math.sin(x * 10.3) + Math.sin(y * 11.1 + 2) * Math.sin(z * 12.7 + 3 * Math.sin(y * 3))) * 0.16;
/** 6つの面の向き。それぞれ +z を面の外側に向ける回転。 */
export const FACES: V3[] = [[0, 0, 0], [0, Math.PI / 2, 0], [0, Math.PI, 0], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]];
const SEA = 0.31, LAND = 0.42;
/** 四角い地球。k=0 で立方体、k=1 で丸い地球（半径は同じ体積の球）。day: 地球の写真。 */
export const CubeEarth: React.FC<{ t: number; k?: number; r?: V3; s?: number; p?: V3; sun: V3; day: THREE.Texture; air?: number; wet?: number; crumb?: number; children?: React.ReactNode }> = ({ t, k = 0, r = [0, 0, 0], s = 1, p, sun, day, air = 1, wet = 1, crumb = 0, children }) => {
  const g = useMemo(() => {
    const geo = new THREE.BoxGeometry(2, 2, 2, 56, 56, 56), P = geo.attributes.position, n = P.count, cube = new Float32Array(n * 3), ball = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color(), R = Math.cbrt(6 / Math.PI);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i); const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)].sort((x, y) => x - y), d = Math.hypot(a[0], a[1]), e = noise(v.x, v.y, v.z), rough = 0.03 * clamp01((d - 0.5) * 3), far = clamp01((d - 0.45) / 0.8);
      const w = v.clone().multiplyScalar(1 + e * rough); w.toArray(cube, i * 3); v.clone().normalize().multiplyScalar(R).toArray(ball, i * 3);
      if (d < SEA) c.set("#E9D9A0"); else if (d < LAND + e * 0.03) c.set("#6DBB4F").lerp(new THREE.Color("#3F8F45"), clamp01(0.5 + e)); else c.set("#E3B483").lerp(new THREE.Color("#B98055"), clamp01(0.5 + e * 1.1)).lerp(new THREE.Color("#CDBBA8"), far * 0.75);
      c.convertSRGBToLinear(); c.toArray(col, i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setAttribute("dir", new THREE.BufferAttribute(ball.slice(), 3));
    return { geo, cube, ball };
  }, []);
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { day: { value: null }, sun: { value: new THREE.Vector3() }, k: { value: 0 } }, vertexShader: "attribute vec3 color, dir; varying vec3 c, n, d; void main(){ c = color; d = dir; n = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform sampler2D day; uniform vec3 sun; uniform float k; varying vec3 c, n, d; void main(){ vec3 q = normalize(d); vec2 uv = vec2(atan(q.z,-q.x)/6.28318530718, asin(clamp(q.y,-1.,1.))/3.14159265+.5); uv.x = fract(uv.x+1.); vec3 e = texture2DLodEXT(day, uv, 0.).rgb*1.25+vec3(.0,.01,.03); vec3 a = mix(c, e, smoothstep(.12,.5,k)); float l = dot(normalize(n), normalize(sun)); gl_FragColor = vec4(a*(.1+1.3*smoothstep(-.05,.75,l)), 1.); \n#include <colorspace_fragment>\n }".replace("texture2DLodEXT(day, uv, 0.)", "textureLod(day, uv, 0.)"), glslVersion: THREE.GLSL1 }), []);
  m.uniforms.day.value = day; m.uniforms.sun.value.set(...sun); m.uniforms.k.value = k;
  const P = g.geo.attributes.position as THREE.BufferAttribute, N = P.count;
  if (g.geo.userData.k !== k) {
    for (let i = 0; i < N * 3; i++) (P.array as Float32Array)[i] = lerp(g.cube[i], g.ball[i], k);
    g.geo.computeVertexNormals(); const Q = g.geo.attributes.normal as THREE.BufferAttribute;
    if (k > 0) for (let i = 0; i < N; i++) { const j = i * 3, l = Math.hypot(g.ball[j], g.ball[j + 1], g.ball[j + 2]); const x = lerp(Q.getX(i), g.ball[j] / l, k), y = lerp(Q.getY(i), g.ball[j + 1] / l, k), z = lerp(Q.getZ(i), g.ball[j + 2] / l, k), h = Math.hypot(x, y, z) || 1; Q.setXYZ(i, x / h, y / h, z / h); }
    P.needsUpdate = true; Q.needsUpdate = true; g.geo.userData.k = k;
  }
  const am = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: { value: new THREE.Vector3() }, o: { value: 1 } }, vertexShader: "varying vec3 n, w, e; void main(){ vec4 q = modelMatrix*vec4(position,1.); n = normalize(mat3(modelMatrix)*(normal)); e = normalize(cameraPosition-q.xyz); gl_Position = projectionMatrix*viewMatrix*q; }", fragmentShader: "uniform vec3 sun; uniform float o; varying vec3 n, e; void main(){ float f = pow(1.-abs(dot(normalize(n),e)), 1.6); float l = .12+.95*smoothstep(-.3,.6,dot(normalize(n),normalize(sun))); gl_FragColor = vec4(vec3(.32,.66,1.)*(.13+f*.62)*l*o, 1.); }" }), []);
  am.uniforms.sun.value.set(...sun); am.uniforms.o.value = air * (1 - clamp01(k * 2.5));
  const w = wet * (1 - clamp01((k - 0.12) * 4)), sm = useMemo(() => new THREE.ShaderMaterial({ uniforms: { sun: { value: new THREE.Vector3() } }, vertexShader: "varying vec3 n, e; varying vec3 q; void main(){ q = position; vec4 a = modelMatrix*vec4(position,1.); n = normalize(mat3(modelMatrix)*normal); e = normalize(cameraPosition-a.xyz); gl_Position = projectionMatrix*viewMatrix*a; }", fragmentShader: "uniform vec3 sun; varying vec3 n, e, q; void main(){ vec3 N = normalize(n), L = normalize(sun); float l = .1+1.1*smoothstep(-.05,.7,dot(N,L)); float r = length(q.xy); vec3 c = mix(vec3(.015,.11,.42), vec3(.06,.52,.75), smoothstep(.55,1.,r)); float s = pow(max(dot(N,normalize(L+e)),0.),50.); gl_FragColor = vec4(c*l+s*.5, 1.); \n#include <colorspace_fragment>\n }" }), []);
  sm.uniforms.sun.value.set(...sun);
  return <group position={p} rotation={r} scale={s}><mesh geometry={g.geo} material={m} />
    {FACES.map((f, i) => <group key={i} rotation={f}><group position={[0, 0, lerp(1, 1.22, k)]}>
      {w > 0.01 ? <mesh material={sm} scale={[SEA * w, SEA * w, 0.055 * w]}><sphereGeometry args={[1, 56, 28]} /></mesh> : null}
      {air > 0.01 && k < 0.4 ? <mesh material={am} scale={[0.52, 0.52, 0.2]} renderOrder={3}><sphereGeometry args={[1, 48, 32]} /></mesh> : null}
      {k < 0.4 && wet > 0.5 ? Array.from({ length: 5 }, (_, j) => { const a = j * 1.9 + i + t * 0.12, q = 0.1 + (j % 3) * 0.11; return <Ball key={j} p={[Math.cos(a) * q, Math.sin(a) * q, 0.09]} s={[1.7, 0.8, 0.3]} r={[0, 0, a]} a={0.05} c="#fff" glow="#fff" gi={0.12} seg={12} />; }) : null}
    </group></group>)}
    {crumb > 0 ? <Crumbs t={t} k={crumb} /> : null}{children}</group>;
};
/** 角とふちから、くずれ落ちる岩。 */
const Crumbs: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const q = useMemo(() => { const R = rand(12); return Array.from({ length: 150 }, () => { const s = () => (R() > 0.5 ? 1 : -1), ax = Math.floor(R() * 3), v = [s(), s(), s()]; v[ax] *= 0.55 + R() * 0.45; return { v, f: R(), z: 0.018 + R() * 0.045, to: Math.floor(R() * 3), v2: R() * 6 }; }); }, []);
  return <>{q.map((e, i) => { const u = (t * 0.32 + e.f) % 1, d = u * u, n = Math.max(...e.v.map(Math.abs)); const p = e.v.map((x, j) => { const out = j === e.to; return out ? (x / n) * lerp(1.03, 1.06, Math.sin(u * 3.14)) : x * (1 - d * 0.75) * 1.02; }) as V3; return <Box key={i} p={p} r={[t * 2 + i, i, t + i]} a={[e.z * k, e.z * 0.8 * k, e.z * 0.9 * k]} k={0.004} c={i % 3 ? "#B08A6C" : "#8E6B55"} />; })}</>;
};
