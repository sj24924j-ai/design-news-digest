import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import { Ball, Box, Mat, Rod, type Look, type V3 } from "./kit";

/** 透明な体。中の人形の材質を、ふちだけ光るガラスに置きかえる。keep: 服は残す。 */
export const Ghosted: React.FC<{ o?: number; c?: string; keep?: Look; t?: number; children: React.ReactNode }> = ({ o = 1, c = "#CFF3FF", keep, t = 0, children }) => {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { c: { value: new THREE.Color() }, o: { value: 1 }, t: { value: 0 } }, vertexShader: "varying vec3 n, e; varying float y; void main(){ vec4 w = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); e = normalize(-w.xyz); y = (modelMatrix*vec4(position,1.)).y; gl_Position = projectionMatrix*w; }", fragmentShader: "uniform vec3 c; uniform float o, t; varying vec3 n, e; varying float y; void main(){ float f = pow(1.-abs(dot(normalize(n),normalize(e))), 2.2); float s = .85+.15*sin(y*16.-t*4.); gl_FragColor = vec4(c, clamp((.05+f*.95)*s*o, 0., 1.)); }" }), []);
  m.uniforms.c.value.set(c); m.uniforms.o.value = o; m.uniforms.t.value = t;
  useLayoutEffect(() => {
    const ok = keep ? [keep.top, keep.top2, keep.pants, keep.shoe].map((x) => new THREE.Color(x).getHex()) : [];
    g.current?.traverse((x) => { const q = x as THREE.Mesh; if (!q.isMesh || q.material === m) return; const k = (q.material as THREE.MeshStandardMaterial).color; if (keep && k && ok.includes(k.getHex())) return; q.material = m; q.castShadow = false; q.renderOrder = 5; });
  });
  return <group ref={g}>{children}</group>;
};
/** おにぎり。 */
export const Onigiri: React.FC<{ p?: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => <group position={p} rotation={r} scale={s}><mesh castShadow rotation={[Math.PI / 2, Math.PI / 6 * 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.09, 3]} /><Mat c="#FFFFFF" rough={1} /></mesh><Ball a={0.1} s={[1.1, 1.1, 0.62]} p={[0, 0, 0]} c="#fff" /><Box p={[0, -0.045, 0]} a={[0.1, 0.09, 0.115]} k={0.01} c="#1F2A24" /></group>;
/** かさ。持ち手の下が原点。 */
export const Umbrella: React.FC<{ p?: V3; r?: V3; c?: string; c2?: string; s?: number }> = ({ p, r, c = "#EF5B4C", c2 = "#FFFDF7", s = 1 }) => <group position={p} rotation={r} scale={s}><Rod a={[0, 0, 0]} b={[0, 1.0, 0]} r={0.018} c="#6B4630" />{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 0.52, 0]} castShadow><sphereGeometry args={[0.68, 8, 14, i * 0.7854, 0.7854, 0, 1.05]} /><meshStandardMaterial color={i % 2 ? c : c2} side={THREE.DoubleSide} roughness={0.7} /></mesh>)}<Ball p={[0, 1.21, 0]} a={0.03} c={c} /></group>;
/** 降るもの（雨・灰）。len: 筋の長さ。 */
export const Falling: React.FC<{ t: number; n?: number; v?: number; c?: string; o?: number; len?: number; r?: number; box?: V3; at?: V3; slant?: number; seed?: number }> = ({ t, n = 260, v = 9, c = "#D8ECFF", o = 0.6, len = 0.34, r = 0.008, box = [12, 8, 12], at = [0, 0, 0], slant = 0, seed = 5 }) => {
  const q = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, () => [R(), R(), R(), 0.75 + R() * 0.5]); }, [n, seed]);
  const m = useMemo(() => { const x = new THREE.InstancedMesh(len > 0.12 ? new THREE.CylinderGeometry(r, r, len, 5) : new THREE.IcosahedronGeometry(r, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), n); x.frustumCulled = false; x.renderOrder = 6; return x; }, [n, len, r]);
  (m.material as THREE.MeshBasicMaterial).color.set(c); (m.material as THREE.MeshBasicMaterial).opacity = o;
  const d = new THREE.Object3D();
  q.forEach(([a, b, e, k], i) => { const y = box[1] * (1 - ((b + (t * v * k) / box[1]) % 1)); d.position.set(at[0] + (a - 0.5) * box[0] + slant * y, at[1] + y, at[2] + (e - 0.5) * box[2]); d.rotation.set(0, 0, -Math.atan(slant)); d.scale.setScalar(len > 0.12 ? 1 : 0.6 + k * (i % 4) * 0.3); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};
/** 部屋。奥の壁が z=-2、床が y=0。 */
export const Room: React.FC<{ wall?: string; floor?: string; view?: React.ReactNode; k?: number }> = ({ wall = "#F6E8CF", floor = "#C79A62", view, k = 1 }) => (
  <><color attach="background" args={["#8FC3E6"]} /><hemisphereLight args={["#FFF8EA", "#C9A67A", 1.6 * k]} /><directionalLight position={[-4, 8, 7]} intensity={2.2 * k} color="#FFF0D0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-4} shadow-bias={-0.0006} shadow-normalBias={0.03} />
    <Box p={[0, -0.1, 2]} a={[14, 0.2, 9]} k={0.02} c={floor} />{Array.from({ length: 12 }, (_, i) => <Box key={i} p={[0, 0.003, -1.8 + i * 0.7]} a={[14, 0.01, 0.025]} k={0.002} c="#A67C48" />)}
    <Box p={[-3.9, 2.5, -2]} a={[5.4, 6, 0.2]} k={0.02} c={wall} /><Box p={[3.9, 2.5, -2]} a={[5.4, 6, 0.2]} k={0.02} c={wall} /><Box p={[0, 0.5, -2]} a={[2.6, 2, 0.2]} k={0.02} c={wall} /><Box p={[0, 4.6, -2]} a={[2.6, 2.2, 0.2]} k={0.02} c={wall} />
    {[-1.22, 0, 1.22].map((x) => <Box key={x} p={[x, 2.5, -1.92]} a={[0.09, 2.1, 0.12]} k={0.02} c="#FFFDF7" />)}{[1.48, 3.5].map((y) => <Box key={y} p={[0, y, -1.92]} a={[2.6, 0.1, 0.16]} k={0.02} c="#FFFDF7" />)}{[-1, 1].map((d) => <Box key={d} p={[d * 1.62, 2.4, -1.82]} a={[0.55, 2.7, 0.12]} k={0.05} c="#8FC7B8" />)}{view}</>
);
/** 食卓。 */
export const Table: React.FC<{ p?: V3; w?: number }> = ({ p, w = 2.2 }) => <group position={p}><Box p={[0, 0.74, 0]} a={[w, 0.09, 0.95]} k={0.04} c="#B9783F" />{[-1, 1].map((d) => <Box key={d} p={[d * (w / 2 - 0.14), 0.36, 0]} a={[0.1, 0.72, 0.75]} k={0.03} c="#8A5432" />)}</group>;
