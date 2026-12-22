"use client";

// Sage, the teacher: a sphere of chalk dust. Idle, it breathes. Speaking, waves run across it with
// each word. Drawing, its dust swirls in bands. A few grains always drift off and fall, like chalk.
// She shape-shifts: set `presence.shape` to a doodle and her dust flies into that drawing (a heart,
// a water drop, a pie chart), keeping her eyes; clear it and she pulls back into a ball.
// Everything is read from a shared `presence` object in the animation loop, so the lesson can drive
// it without re-rendering React.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Doodle } from "@/lesson/doodles";
import { shapePoints } from "@/lesson/shapes";

export type Presence = {
  mode: "idle" | "speaking" | "drawing" | "listening";
  speak: number; // 0..1, kicks up on each word and decays
  look: { x: number; y: number }; // -1..1, where the eyes look
  reach?: number; // 1 while her chalk is out on the board, so she leans toward it
  shape?: Doodle | null; // what she's turned into, or null for her own round self
};

export function createPresence(): Presence {
  return { mode: "idle", speak: 0, look: { x: 0, y: 0 } };
}

const vert = /* glsl */ `
attribute vec3 aDir;
attribute vec4 aSeed; // x depth, y size, z phase, w drifter
attribute float aInk;
attribute vec3 aFrom, aTo, aFromCol, aToCol;
uniform float uTime, uSpeak, uSwirl, uBreath, uPix, uSize, uExcite;
uniform float uT, uFromSphere, uToSphere;
varying vec3 vCol;
varying float vAlpha;

float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
}
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }

void main() {
  vec3 d = aDir;
  d = rotY(uSwirl * uTime * (0.4 + 1.6 * abs(d.y)) * sign(d.y + 0.001)) * d;
  float slow = n3(d * 2.1 + vec3(0.0, uTime * 0.25, uTime * 0.18));
  float wave = sin(acos(clamp(d.z, -1.0, 1.0)) * 7.0 - uTime * 11.0) * uSpeak;
  float wave2 = sin(d.y * 12.0 + uTime * 6.0 + aSeed.z * 6.0) * uSpeak * 0.5;
  float r = 1.0 - aSeed.x * 0.34 + (slow - 0.5) * (0.10 + uExcite * 0.08) + wave * 0.07 + wave2 * 0.03 + uBreath;

  // chalk dust: some grains drift off the surface and fall, then reform
  float life = fract(uTime / (3.5 + aSeed.z * 3.5) + aSeed.z * 7.0);
  float drift = smoothstep(0.92, 1.0, aSeed.w) * life;
  vec3 sp = d * (r + drift * 0.45) + vec3(0.0, -drift * drift * 0.9, 0.0);

  // shape-shifting: each grain leaves at its own moment and arcs through the air to its new place
  float tt = clamp((uT - aSeed.z * 0.4) / 0.6, 0.0, 1.0);
  tt = tt * tt * (3.0 - 2.0 * tt);
  vec3 fall = vec3(0.0, -drift * drift * 0.5, 0.0);
  vec3 wobF = (vec3(n3(aFrom * 3.0 + uTime * 0.5), n3(aFrom * 3.0 + 9.0 + uTime * 0.5), 0.5) - 0.5) * 0.06;
  vec3 wobT = (vec3(n3(aTo * 3.0 + uTime * 0.5), n3(aTo * 3.0 + 9.0 + uTime * 0.5), 0.5) - 0.5) * 0.06;
  float beat = 1.0 + uSpeak * 0.05;
  vec3 fromP = uFromSphere > 0.5 ? sp : aFrom * beat + wobF + fall;
  vec3 toP = uToSphere > 0.5 ? sp : aTo * beat + wobT + fall;
  vec3 p = mix(fromP, toP, tt);
  vec3 sideways = normalize(vec3(-p.y, p.x, 0.25) + 0.0001);
  p += sideways * sin(tt * 3.14159) * (0.25 + aSeed.y * 0.35);
  float shaped = mix(1.0 - uFromSphere, 1.0 - uToSphere, tt);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.45 + aSeed.y * 1.1) * uPix * (1.0 - drift * 0.5) * mix(1.0, 0.78, shaped) / -mv.z;

  vec3 white = vec3(0.93, 0.92, 0.88), yellow = vec3(0.96, 0.84, 0.42), pink = vec3(0.96, 0.64, 0.75), blue = vec3(0.58, 0.83, 0.95);
  vec3 inkCol = aInk < 0.5 ? white : aInk < 1.5 ? yellow : aInk < 2.5 ? pink : blue;
  vec3 fromC = uFromSphere > 0.5 ? inkCol : aFromCol;
  vec3 toC = uToSphere > 0.5 ? inkCol : aToCol;
  vCol = mix(fromC, toC, tt);
  float facing = clamp(normalize(-mv.xyz).z * 0.5 + 0.5, 0.0, 1.0);
  float front = smoothstep(-0.2, 0.6, (modelViewMatrix * vec4(d, 0.0)).z);
  float sphereA = (0.10 + 0.42 * front) * (0.6 + 0.4 * facing) * (0.65 + uSpeak * 0.8);
  float shapeA = 0.17 * (0.8 + uSpeak * 0.5);
  vAlpha = mix(sphereA, shapeA, shaped) * (1.0 - drift * 0.6);
}`;

const frag = /* glsl */ `
varying vec3 vCol;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.05, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol * a, a);
}`;

export default function TeacherOrb({
  presence,
  className = "",
  eyes = true,
  density = 1,
}: {
  presence: Presence;
  className?: string;
  eyes?: boolean;
  density?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const eyeRef = useRef<HTMLDivElement>(null);
  const mouthRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = wrap.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    el.prepend(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.z = 4.4;

    const N = Math.round(9000 * density);
    const dir = new Float32Array(N * 3);
    const seed = new Float32Array(N * 4);
    const ink = new Float32Array(N);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const rr = Math.sqrt(1 - y * y);
      const th = golden * i;
      const v = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr)
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06))
        .normalize();
      dir.set([v.x, v.y, v.z], i * 3);
      seed.set([Math.pow(Math.random(), 1.6), Math.random(), Math.random(), Math.random()], i * 4);
      const r = Math.random();
      ink[i] = r < 0.72 ? 0 : r < 0.82 ? 1 : r < 0.91 ? 2 : 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    geo.setAttribute("aInk", new THREE.BufferAttribute(ink, 1));
    const aFrom = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    const aTo = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    const aFromCol = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    const aToCol = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    for (const a of [aFrom, aTo, aFromCol, aToCol]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aFrom", aFrom);
    geo.setAttribute("aTo", aTo);
    geo.setAttribute("aFromCol", aFromCol);
    geo.setAttribute("aToCol", aToCol);
    const uniforms = {
      uTime: { value: 0 },
      uSpeak: { value: 0 },
      uSwirl: { value: 0 },
      uBreath: { value: 0 },
      uExcite: { value: 0 },
      uPix: { value: renderer.getPixelRatio() },
      uSize: { value: 40 },
      uT: { value: 1 },
      uFromSphere: { value: 1 },
      uToSphere: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms,
      transparent: true,
      depthWrite: false,
      // pure light: add colour, never add alpha, so the dust glows over the board instead of darkening it
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    const group = new THREE.Group();
    group.add(points);
    scene.add(group);

    const resize = () => {
      const w = el.clientWidth, hgt = el.clientHeight;
      renderer.setSize(w, hgt, false);
      camera.aspect = w / Math.max(1, hgt);
      camera.updateProjectionMatrix();
      uniforms.uSize.value = Math.max(10, Math.min(34, w * 0.085));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // eyes: blink at random, follow presence.look
    let blinkAt = performance.now() + 1500;
    let blinkT = -1;

    const s = { speak: 0, swirl: 0, excite: 0, lookX: 0, lookY: 0, rotY: 0, reach: 0, tilt: 0, shaped: 0 };
    let current: Doodle | null = null;
    const morphTo = (next: Doodle | null) => {
      // start from wherever she was headed last
      if (current) {
        (aFrom.array as Float32Array).set(aTo.array as Float32Array);
        (aFromCol.array as Float32Array).set(aToCol.array as Float32Array);
        aFrom.needsUpdate = aFromCol.needsUpdate = true;
        uniforms.uFromSphere.value = 0;
      } else uniforms.uFromSphere.value = 1;
      if (next) {
        const pts = shapePoints(next, N);
        (aTo.array as Float32Array).set(pts.pos);
        (aToCol.array as Float32Array).set(pts.col);
        aTo.needsUpdate = aToCol.needsUpdate = true;
        uniforms.uToSphere.value = 0;
      } else uniforms.uToSphere.value = 1;
      uniforms.uT.value = reduced ? 1 : 0;
      current = next;
    };
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      presence.speak = Math.max(0, presence.speak - dt * 2.2);
      const k = Math.min(1, dt * 8);
      s.speak += (presence.speak - s.speak) * k;
      s.swirl += ((presence.mode === "drawing" ? 0.7 : 0) - s.swirl) * Math.min(1, dt * 2);
      s.excite += ((presence.mode === "idle" ? 0 : 1) - s.excite) * Math.min(1, dt * 2);
      s.lookX += (presence.look.x - s.lookX) * Math.min(1, dt * 5);
      s.lookY += (presence.look.y - s.lookY) * Math.min(1, dt * 5);
      s.reach += ((presence.reach ?? 0) - s.reach) * Math.min(1, dt * 3);
      s.tilt += ((presence.mode === "listening" ? 1 : 0) - s.tilt) * Math.min(1, dt * 3);

      uniforms.uTime.value = reduced ? t * 0.3 : t;
      uniforms.uSpeak.value = reduced ? s.speak * 0.3 : s.speak;
      uniforms.uSwirl.value = s.swirl;
      uniforms.uExcite.value = s.excite;
      uniforms.uBreath.value = Math.sin(t * 1.3) * 0.025;

      const want = presence.shape ?? null;
      if (want !== current) morphTo(want);
      uniforms.uT.value = Math.min(1, uniforms.uT.value + dt / 1.2);
      s.shaped += ((current ? 1 : 0) - s.shaped) * Math.min(1, dt * 3);

      // a drawing faces you; a ball turns
      s.rotY += dt * (0.12 + s.swirl * 0.2) * (1 - s.shaped);
      if (s.shaped > 0.01) {
        const face = Math.round(s.rotY / (Math.PI * 2)) * Math.PI * 2;
        s.rotY += (face - s.rotY) * Math.min(1, dt * 4) * s.shaped;
      }
      group.rotation.y = s.rotY;
      // squash and stretch with the voice, and a little pop when a shape lands
      const pop = current && !reduced ? Math.sin(Math.min(1, uniforms.uT.value) * Math.PI) * 0.07 : 0;
      group.scale.set(1 - s.speak * 0.03 + pop, 1 + s.speak * 0.05 + pop, 1);
      group.rotation.x = -s.lookY * 0.25;
      group.position.x = s.lookX * 0.06;

      // body language: lean toward the chalk while it draws, tilt the head while waiting for an answer
      if (wrap.current && !reduced) {
        const lean = s.reach;
        const bob = Math.sin(t * 9) * s.speak * 1.2;
        // as a drawing she grows and steps out a little, so you can see what she's become
        const tx = s.lookX * 9 * lean - s.shaped * 10;
        const ty = s.lookY * 5 * lean - bob - s.shaped * 10;
        const rot = (s.lookX * 7 * lean - s.tilt * 9) * (1 - s.shaped);
        const sc = 1 + lean * 0.07 + s.speak * 0.025 + s.shaped * 0.22;
        wrap.current.style.transform = `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      }

      if (eyeRef.current) {
        if (now > blinkAt && blinkT < 0) blinkT = 0;
        let sy = 1;
        if (blinkT >= 0) {
          blinkT += dt;
          sy = Math.abs(Math.cos(Math.min(1, blinkT / 0.16) * Math.PI));
          if (blinkT > 0.16) { blinkT = -1; blinkAt = now + 2200 + Math.random() * 3800; sy = 1; }
        }
        const squint = 1 - s.speak * 0.18;
        const follow = 1 - s.shaped * 0.75; // as a drawing, her eyes stay on the drawing
        eyeRef.current.style.transform = `translate(${(s.lookX * 16 * follow).toFixed(2)}%, ${(s.lookY * 14 * follow).toFixed(2)}%) scale(${(1 - s.shaped * 0.18).toFixed(3)})`;
        eyeRef.current.style.setProperty("--sy", String(Math.max(0.08, sy * squint)));
      }
      if (mouthRef.current) {
        // a small chalk smile that opens with the voice, with a little flutter so it reads as talking
        const open = reduced ? 0 : Math.min(1, s.speak * 1.5) * (0.75 + 0.25 * Math.sin(t * 23));
        const smile = 7 - s.excite * 1.5;
        mouthRef.current.setAttribute("d", `M 8 12 Q 50 ${(12 + smile - open * 4).toFixed(1)} 92 12 Q 50 ${(12 + smile + open * 30).toFixed(1)} 8 12 Z`);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [presence, density]);

  return (
    <div ref={wrap} className={`relative ${className}`} aria-hidden="true">
      <div
        className="pointer-events-none absolute inset-[-18%] rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(238,235,225,.13), rgba(148,211,242,.05) 55%, transparent)" }}
      />
      {eyes && (
        <div ref={eyeRef} className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ transition: "none" }}>
          <div className="absolute left-1/2 top-1/2 h-[44%] w-[56%] -translate-x-1/2 -translate-y-[58%] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(14,24,21,.62), rgba(14,24,21,0))" }} />
          <div className="flex w-full justify-center gap-[11%]" style={{ marginTop: "-6%" }}>
            {[0, 1].map((i) => (
              <span
                key={i}
                className="block rounded-full"
                style={{
                  width: "8.5%",
                  minWidth: 6,
                  aspectRatio: "1 / 1.9",
                  background: "#f6f3ea",
                  boxShadow: "0 0 12px rgba(255,255,240,.85), 0 0 28px rgba(148,211,242,.4)",
                  transform: "scaleY(var(--sy, 1))",
                }}
              />
            ))}
          </div>
          <svg viewBox="0 0 100 50" className="absolute left-1/2 top-[57%] w-[17%] -translate-x-1/2 overflow-visible" style={{ filter: "drop-shadow(0 0 4px rgba(255,255,240,.8)) drop-shadow(0 0 10px rgba(148,211,242,.35))" }}>
            <path ref={mouthRef} d="M 8 12 Q 50 19 92 12 Q 50 19 8 12 Z" fill="#f6f3ea" stroke="#f6f3ea" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );
}
