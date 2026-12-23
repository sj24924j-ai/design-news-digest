import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../shorts/kit";
import { Earth, useTextures } from "../shorts/moon/globe";
import { rand } from "../shorts/util";
import { Halo, Mat, Puff, SkyDome, Stars, type V3 } from "./kit";

const wing = (pts: [number, number][], depth: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 3 }); g.rotateX(Math.PI / 2); return g; };
/** 旅客機。機首が +z、全長約22。k: エンジンの勢い(0〜1)。 */
export const Jet: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const [body, main, tail, fin, cowl, visor] = useMemo(() => {
    const prof: [number, number][] = [[0, -11], [0.35, -10.6], [0.8, -9], [1.32, -6], [1.55, -3], [1.55, 7], [1.42, 8.6], [1.05, 10], [0.55, 10.8], [0, 11.05]];
    const b = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), 48); b.rotateX(Math.PI / 2);
    const f = new THREE.Shape(); f.moveTo(-10.3, 0.9); f.lineTo(-10.9, 5.1); f.lineTo(-9.3, 5.1); f.lineTo(-6.0, 1.2); f.lineTo(-10.3, 0.9);
    const fg = new THREE.ExtrudeGeometry(f, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }); fg.translate(0, 0, -0.11); fg.rotateY(-Math.PI / 2);
    const c = new THREE.LatheGeometry(new THREE.SplineCurve([[0.64, 1.6], [0.8, 1.45], [0.88, 0.8], [0.86, -0.3], [0.62, -1.5]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24), 48); c.rotateX(Math.PI / 2);
    const w = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(200).filter((q) => q.y > 9.55 && q.y < 10.25).map((q) => new THREE.Vector2(q.x + 0.012, q.y)), 24, Math.PI - 0.95, 1.9); w.rotateX(Math.PI / 2);
    return [b, wing([[0, 3.4], [11.4, -3.7], [11.4, -5.0], [4, -2.4], [0, -2.3]], 0.2), wing([[0, -7.3], [4.3, -9.9], [4.3, -10.8], [0, -10]], 0.12), fg, c, w];
  }, []);
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow><Mat c="#F3F5FA" rough={0.42} /></mesh>
      <mesh geometry={visor}><meshStandardMaterial color="#1B2438" roughness={0.2} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={fin} castShadow><Mat c="#EF6A3A" rough={0.5} /></mesh>
      {[1, -1].map((d) => <group key={d} scale={[d, 1, 1]}>
        <mesh geometry={main} position={[0.7, -0.62, 0]} rotation={[0, 0, 0.1]} castShadow receiveShadow><meshStandardMaterial color="#D5DBE6" roughness={0.45} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={tail} position={[0.3, 0.55, 0]} rotation={[0, 0, 0.1]} castShadow><meshStandardMaterial color="#D5DBE6" roughness={0.45} side={THREE.DoubleSide} /></mesh>
        <mesh position={[12.0, 0.95, -4.35]} rotation={[0.45, 0, -0.25]} castShadow><boxGeometry args={[0.12, 1.5, 0.9]} /><Mat c="#EF6A3A" /></mesh>
        <group position={[4.3, -1.35, 1.55]}>
          <mesh geometry={cowl} castShadow receiveShadow><meshStandardMaterial color="#EF6A3A" roughness={0.38} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0, 1.52]}><torusGeometry args={[0.7, 0.085, 14, 40]} /><Mat c="#E8ECF4" rough={0.25} metal={0.6} /></mesh>
          <mesh position={[0, 0, 0.9]}><circleGeometry args={[0.74, 32]} /><Mat c="#222A3A" /></mesh>
          <group position={[0, 0, 1.05]} rotation={[0, 0, t * (3 + 40 * k)]}>{Array.from({ length: 14 }, (_, i) => <mesh key={i} rotation={[0, 0, (i / 14) * 6.283]}><boxGeometry args={[0.075, 1.36, 0.04]} /><Mat c="#8C97AC" metal={0.5} rough={0.4} /></mesh>)}<mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.2, 0.36, 20]} /><Mat c="#F3F5FA" /></mesh></group>
          <mesh position={[0, 0, -1.75]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.3, 0.7, 24]} /><Mat c="#5A6478" metal={0.4} rough={0.5} /></mesh>
          <mesh position={[0, 0, -1.5]}><ringGeometry args={[0.2, 0.56, 32]} /><meshBasicMaterial color={new THREE.Color("#FF7A28").multiplyScalar(0.12 + 1.3 * k)} side={THREE.DoubleSide} toneMapped={false} /></mesh>
          <Halo p={[0, 0, -2.0]} s={3.4 + Math.sin(t * 40) * 0.2} c="#FF8A38" o={0.95 * k} /><Halo p={[0, 0, -3.4]} s={[2.2, 2.2, 1]} c="#FF6A28" o={0.5 * k} />
          <mesh position={[0, 0.85, -0.6]}><boxGeometry args={[0.16, 0.7, 2.4]} /><Mat c="#D5DBE6" /></mesh>
        </group>
        {Array.from({ length: 34 }, (_, i) => <mesh key={i} position={[1.525, 0.32, 7.6 - i * 0.36]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.17, 0.25]} /><meshBasicMaterial color="#FFE3A0" toneMapped={false} /></mesh>)}
        <Halo p={[12.1, 0.6, -3.7]} s={1.5} c={d > 0 ? "#50FF90" : "#FF5050"} o={0.9} />
      </group>)}
      <Halo p={[0, 1.7, 0]} s={3} c="#FF4040" o={(t * 1.1) % 1 < 0.14 ? 1 : 0} />
      {/* 飛行機雲 */}
      {k > 0.02 ? [1, -1].flatMap((d) => Array.from({ length: 26 }, (_, i) => { const q = (i / 26 + t * 0.6) % 1; return <Puff key={`${d}${i}`} p={[d * 4.3, -1.3 + Math.sin(i) * 0.12, -4 - q * 44]} s={1.5 + q * 3.2} c="#E8EEFF" o={0.3 * k * (1 - q) * clamp01(q * 6)} />; })) : null}
    </group>
  );
};
/** 雲の海。後ろ（-z）へ流れる。offset は、その場面の時刻に雲が真下へ来るように決める。 */
export const CloudSea: React.FC<{ t: number; speed?: number; offset?: number }> = ({ t, speed = 26, offset = 390 }) => {
  const m = useMemo(() => {
    const R = rand(14), inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshStandardMaterial({ color: "#EEF2FF", roughness: 1 }), 2700);
    const o = new THREE.Object3D();
    for (let i = 0; i < 2700; i++) { const c = Math.floor(i / 9), a = Math.sin(c * 12.9) * 43758.5, b = Math.sin(c * 78.2) * 12543.1; const cx = ((a - Math.floor(a)) - 0.5) * 300, cz = ((b - Math.floor(b)) - 0.5) * 560, s = 5 + R() * 8; o.position.set(cx + (R() - 0.5) * 26, -27 + (R() - 0.5) * 3 - s * 0.3, cz + (R() - 0.5) * 20); o.scale.set(s * 1.25, s * 0.62, s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
    inst.frustumCulled = false; inst.receiveShadow = true;
    return inst;
  }, []);
  return <><primitive object={m} position={[0, 0, offset - t * speed]} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -31, 0]}><planeGeometry args={[1400, 1400]} /><meshStandardMaterial color="#5F76B4" roughness={1} /></mesh></>;
};
export const NightFlight: React.FC<{ t: number; k: number; dive?: number }> = ({ t, k, dive = 0 }) => (
  <>
    <SkyDome top="#10163F" mid="#30488C" low="#A9B6DE" /><Stars o={1} n={1200} />
    <hemisphereLight args={["#B9C9F2", "#8A9ACB", 1.35]} />
    <directionalLight position={[14, 20, 16]} color="#E6EDFF" intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={80} shadow-bias={-0.001} shadow-normalBias={0.05} />
    <mesh position={[-70, 95, -300]}><sphereGeometry args={[13, 32, 32]} /><meshBasicMaterial color="#FFF6DC" toneMapped={false} fog={false} /></mesh><Halo p={[-70, 95, -298]} s={110} c="#C9D8FF" o={0.5} />
    <CloudSea t={t} />
    <group position={[0, Math.sin(t * 1.3) * 0.15, 0]} rotation={[dive, 0, Math.sin(t * 0.9) * 0.025]}><Jet t={t} k={k} /></group>
  </>
);

const SUN: V3 = [0.42, 0.72, 0.55];
/** 地球のふち。k: 残っているオゾン層(1→0)。uv: 地上に届いた紫外線(0→1)。 */
export const OzoneLimb: React.FC<{ t: number; k: number; uv: number }> = ({ t, k, uv }) => {
  const tex = useTextures(["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png"]);
  const [shell, dots, rays] = useMemo(() => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { k: { value: 1 } }, vertexShader: "varying vec3 n,e; void main(){ vec4 w=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-w.xyz); gl_Position=projectionMatrix*w; }", fragmentShader: "uniform float k; varying vec3 n,e; void main(){ float d=abs(dot(n,e)); float f=pow(1.-d,2.2)*smoothstep(0.,.3,d); gl_FragColor=vec4(vec3(.2,.8,1.),(.05+f*.95)*k); }" });
    const R = rand(5), n = 3600, f = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const y = R() * 2 - 1, h = R() * 6.283, q = Math.sqrt(1 - y * y); f.set([Math.cos(h) * q, y, Math.sin(h) * q], i * 3); }
    const S = new THREE.Vector3(...SUN).normalize(), a = new THREE.Vector3(0, 1, 0).cross(S).normalize(), b = S.clone().cross(a), rr: { x: number; y: number; hit: number; ph: number }[] = [];
    for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 3.4, y = (R() - 0.5) * 3.4, d = Math.hypot(x, y); if (d < 1.75) rr.push({ x, y, hit: Math.sqrt(4 - d * d), ph: R() }); }
    return [m, f, { S, a, b, rr }];
  }, []);
  shell.uniforms.k.value = k;
  if (!tex) return null;
  const at = (x: number, y: number, s: number) => rays.a.clone().multiplyScalar(x).addScaledVector(rays.b, y).addScaledVector(rays.S, s);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), rays.S), R3 = 2.16;
  return (
    <>
      <Stars n={1500} full o={0.9} size={4} />
      <Earth tex={tex} pos={[0, 0, 0]} r={2} spin={1.75 + t * 0.02} sun={SUN} bright={0.8} />
      <mesh material={shell} renderOrder={4}><sphereGeometry args={[R3, 96, 64]} /></mesh>
      {k > 0.01 ? <points scale={R3} rotation={[0, t * 0.03, 0]} renderOrder={5}><bufferGeometry><bufferAttribute attach="attributes-position" args={[dots, 3]} /></bufferGeometry><pointsMaterial size={5} sizeAttenuation={false} color="#A8F2FF" transparent opacity={0.85 * k} depthWrite={false} toneMapped={false} /></points> : null}
      {rays.rr.map(({ x, y, hit, ph }, i) => {
        const surf = hit, sh = Math.sqrt(Math.max(0, R3 * R3 - x * x - y * y)), end = sh + (surf - sh) * clamp01(uv * 1.6 - ph * 0.5), len = 5.5, p = at(x, y, end + len / 2);
        const pulse = 0.55 + 0.45 * Math.sin(t * 9 - i);
        return <group key={i}><mesh position={p} quaternion={q}><cylinderGeometry args={[0.014, 0.014, len, 8]} /><meshBasicMaterial color="#C07BFF" transparent opacity={0.3 + 0.35 * uv} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
          <Halo p={at(x, y, end + 0.02).toArray() as V3} s={(uv > 0.5 ? 0.3 : 0.2) * (0.8 + pulse * 0.4)} c={uv > 0.5 ? "#D79BFF" : "#9FF0FF"} o={0.8 * pulse} /></group>;
      })}
      <Halo p={new THREE.Vector3(...SUN).multiplyScalar(26).toArray() as V3} s={16} c="#FFE7B0" o={0.9} />
    </>
  );
};
