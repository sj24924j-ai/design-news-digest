import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import type { V3 } from "./kit";

const texture = () => {
  const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, im = g.createImageData(W, H), R = rand(9), C = new THREE.Color(), ph = Array.from({ length: 12 }, () => R() * 6.283);
  const bands: [number, string][] = [[0, "#8F7A66"], [0.1, "#B39A80"], [0.18, "#D9C3A4"], [0.26, "#C9A27C"], [0.31, "#EFE0C6"], [0.37, "#B4673F"], [0.43, "#C98456"], [0.46, "#F4E8D2"], [0.54, "#F7EEDC"], [0.575, "#C57A4C"], [0.63, "#A85A38"], [0.67, "#E8CFAC"], [0.75, "#D2AE88"], [0.82, "#BFA184"], [0.9, "#A08870"], [1, "#857262"]], cols = bands.map(([y, h]) => [y, new THREE.Color(h)] as [number, THREE.Color]);
  const at = (v: number) => { let i = 0; while (i < cols.length - 2 && cols[i + 1][0] < v) i++; const [a, A] = cols[i], [b, B] = cols[i + 1], k = Math.min(1, Math.max(0, (v - a) / (b - a))); return C.copy(A).lerp(B, k * k * (3 - 2 * k)); };
  const f = (x: number, y: number) => Math.sin(x * 5 + ph[0] + 2.2 * Math.sin(y * 40 + x * 2)) * 0.5 + Math.sin(x * 11 + y * 60 + ph[1] + 1.6 * Math.sin(x * 7 - y * 90)) * 0.32 + Math.sin(x * 26 - y * 130 + ph[2] + 1.4 * Math.sin(x * 13 + y * 170)) * 0.2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i / W) * Math.PI * 2, v = j / H, e = Math.sin(v * Math.PI), n = f(x, v), dx = (x - 3.5) / 0.3, dy = (v - 0.625) / 0.062, d = Math.hypot(dx, dy), pull = Math.max(0, 1 - Math.abs(d - 1.15) / 0.6) * 0.022 * Math.sign(dy);
    at(v + n * 0.0085 * e - pull); C.multiplyScalar(1 + 0.13 * f(x * 2 + 1, v * 2.3) + 0.05 * Math.sin(v * 420 + n * 3));
    if (d < 1.25) { const s = Math.min(1, (1.25 - d) * 4); C.lerp(new THREE.Color("#F3DFC4"), s * 0.75); if (d < 1) C.lerp(new THREE.Color(0.62 + 0.05 * Math.sin(d * 16 + Math.atan2(dy, dx)), 0.13, 0.045), Math.min(1, (1 - d) * 3.2) * 0.9); }
    C.convertLinearToSRGB(); const k = (j * W + i) * 4; im.data[k] = Math.min(255, C.r * 255); im.data[k + 1] = Math.min(255, C.g * 255); im.data[k + 2] = Math.min(255, C.b * 255); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
let cache: THREE.Texture | null = null;
/** 木星。sun: 光の来る向き。haze: 昼の空にとける度合い（空の色 sky）。 */
export const Jupiter: React.FC<{ p: V3; r: number; sun?: V3; spin?: number; tilt?: number; haze?: number; sky?: string; o?: number; bright?: number; rim?: number }> = ({ p, r, sun = [0.35, 0.3, 0.9], spin = 0, tilt = 0.12, haze = 0, sky = "#8FCBF5", o = 1, bright = 1.15, rim = 1 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, fog: false, uniforms: { map: { value: (cache ??= texture()) }, sun: { value: new THREE.Vector3() }, haze: { value: 0 }, sky: { value: new THREE.Color() }, o: { value: 1 }, b: { value: 1 }, rim: { value: 1 } }, vertexShader: "varying vec2 u; varying vec3 n, e; void main(){ u = uv; vec4 w = modelMatrix*vec4(position,1.); n = normalize(mat3(modelMatrix)*normal); e = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }", fragmentShader: "uniform sampler2D map; uniform vec3 sun, sky; uniform float haze, o, b, rim; varying vec2 u; varying vec3 n, e; void main(){ vec3 N = normalize(n); float l = smoothstep(-.12,.85,dot(N,normalize(sun))); float f = max(dot(N,e),0.); vec3 c = texture2D(map,u).rgb*(.02+b*l)*mix(1., smoothstep(-.1,.75,f), .55*rim); c = mix(c, sky + c*.55, haze); gl_FragColor = vec4(c, o*smoothstep(0.,.045,f)); \n#include <colorspace_fragment>\n }" }), []);
  const q = m.uniforms; q.sun.value.set(...sun); q.haze.value = haze; q.sky.value.set(sky); q.o.value = o; q.b.value = bright; q.rim.value = rim;
  return <mesh position={p} rotation={[0.05, spin - 0.35, tilt, "ZXY"]} scale={[r, r * 0.935, r]} material={m} renderOrder={-6}><sphereGeometry args={[1, 128, 80]} /></mesh>;
};
/** 見かけの大きさ（度）と向きから、空に置く位置と半径を出す。 */
export const inSky = (eye: V3, az: number, alt: number, deg: number, d = 380): { p: V3; r: number } => { const a = (az * Math.PI) / 180, h = (alt * Math.PI) / 180; return { p: [eye[0] + Math.sin(a) * Math.cos(h) * d, eye[1] + Math.sin(h) * d, eye[2] - Math.cos(a) * Math.cos(h) * d], r: d * Math.sin((deg * Math.PI) / 360) }; };
