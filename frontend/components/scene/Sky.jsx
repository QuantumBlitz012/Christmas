'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { smooth } from '@/lib/treeShape';
import { useUniforms } from '@/lib/useUniforms';

/* Midnight indigo that warms into a New Year's Eve glow once the tree has grown. */
const domeShader = {
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    varying vec3 vDir;
    uniform float uParty;
    void main() {
      float h = vDir.y;
      vec3 zenith = vec3(0.020, 0.030, 0.110);
      vec3 middle = mix(vec3(0.055, 0.075, 0.250), vec3(0.110, 0.070, 0.270), uParty);
      vec3 horizon = mix(vec3(0.130, 0.180, 0.440), vec3(0.400, 0.190, 0.350), uParty);
      vec3 ember = vec3(0.950, 0.560, 0.250);
      vec3 c = mix(middle, zenith, smoothstep(0.10, 0.75, h));
      c = mix(horizon, c, smoothstep(-0.12, 0.30, h));
      c += ember * uParty * 0.26 * exp(-pow((h + 0.04) * 8.0, 2.0));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

function Dome({ party }) {
  const [uniforms, args] = useUniforms(() => ({ uParty: { value: 0 } }));
  useFrame(() => {
    uniforms.uParty.value = party.current;
  });
  return (
    <mesh scale={90} renderOrder={-10} raycast={() => null}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial args={args} {...domeShader} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

/* All point clouds share one shader body; only movement and look differ. */
function Motes({ count, build, vertexBody, fragmentBody, additive = true }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const height = useThree((s) => s.size.height);
  const [uniforms, args] = useUniforms(() => ({ uTime: { value: 0 }, uScale: { value: 1 } }));

  const [positions, seeds] = useMemo(() => {
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      p.set(build(i), i * 3);
      s.set([Math.random(), Math.random()], i * 2);
    }
    return [p, s];
  }, [count, build]);

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uScale.value = height * dpr;
  });

  return (
    <points frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-seed" args={[seeds, 2]} />
      </bufferGeometry>
      <shaderMaterial
        args={args}
        transparent
        depthWrite={false}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        vertexShader={`
          attribute vec2 seed;
          uniform float uTime;
          uniform float uScale;
          varying vec2 vSeed;
          varying float vAlpha;
          void main() {
            vSeed = seed;
            vAlpha = 1.0;
            vec3 p = position;
            float size = 0.05;
            ${vertexBody}
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = max(1.0, size * uScale / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`}
        fragmentShader={`
          uniform float uTime;
          varying vec2 vSeed;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            vec3 color = vec3(1.0);
            float alpha = 0.0;
            ${fragmentBody}
            gl_FragColor = vec4(color, alpha * vAlpha);
          }`}
      />
    </points>
  );
}

const rand = (a, b) => a + Math.random() * (b - a);

const starSpot = () => {
  const a = rand(0, Math.PI * 2);
  const y = rand(0.06, 1);
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80];
};
const flakeSpot = () => [rand(-13, 13), rand(0, 13), rand(-13, 13)];
const bokehSpot = () => {
  const a = rand(0, Math.PI * 2);
  const r = rand(13, 24);
  return [Math.cos(a) * r, rand(2, 9), Math.sin(a) * r];
};

/* Fireworks, low and distant, so they read as a city celebrating far away. */
const BURSTS = 3;
const SPARKS = 90;
const BURST_COLORS = ['#F5C542', '#FF8A6B', '#C9DEF5', '#7FE0B0'];

function Fireworks({ party }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const bursts = useRef(Array.from({ length: BURSTS }, (_, i) => ({ start: -10, next: 2 + i * 1.7 })));

  const [uniforms, args] = useUniforms(() => ({
    uAge: { value: new Array(BURSTS).fill(9) },
    uCenter: { value: Array.from({ length: BURSTS }, () => new THREE.Vector3()) },
    uColor: { value: Array.from({ length: BURSTS }, () => new THREE.Color()) },
    uDpr: { value: 1 },
  }));

  const geometry = useMemo(() => {
    const total = BURSTS * SPARKS;
    const dir = new Float32Array(total * 3);
    const which = new Float32Array(total);
    for (let i = 0; i < total; i += 1) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(0.75, 1));
      dir.set([v.x, v.y, v.z], i * 3);
      which[i] = Math.floor(i / SPARKS);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('burst', new THREE.BufferAttribute(which, 1));
    return g;
  }, []);

  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime;
    uniforms.uDpr.value = dpr;
    bursts.current.forEach((b, i) => {
      if (party.current > 0.35 && now > b.next) {
        // Always behind the tree, whichever side the visitor is looking from.
        const behind = Math.atan2(camera.position.x, camera.position.z) + Math.PI + rand(-0.6, 0.6);
        uniforms.uCenter.value[i].set(Math.sin(behind) * 46, rand(9, 19), Math.cos(behind) * 46);
        uniforms.uColor.value[i].set(BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)]);
        b.start = now;
        b.next = now + rand(4, 9);
      }
      uniforms.uAge.value[i] = (now - b.start) / 2.4;
    });
  });

  return (
    <points geometry={geometry} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        args={args}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          attribute float burst;
          uniform float uAge[${BURSTS}];
          uniform vec3 uCenter[${BURSTS}];
          uniform vec3 uColor[${BURSTS}];
          uniform float uDpr;
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            int b = int(burst + 0.5);
            float age = uAge[b];
            float spread = 1.0 - pow(1.0 - clamp(age, 0.0, 1.0), 3.0);
            vec3 p = uCenter[b] + position * spread * 5.0;
            p.y -= age * age * 2.2;
            vColor = uColor[b];
            vAlpha = age < 1.0 ? pow(1.0 - age, 1.4) : 0.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (2.0 + 3.0 * vAlpha) * uDpr;
          }`}
        fragmentShader={`
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(vColor, vAlpha * smoothstep(1.0, 0.0, d));
          }`}
      />
    </points>
  );
}

export default function Sky({ growth, calm }) {
  const party = useRef(0);

  useFrame((_, delta) => {
    if (growth.current >= 1) party.current = Math.min(1, party.current + delta / 9);
    else party.current = smooth(growth.current) * 0.12;
  });

  return (
    <>
      <Dome party={party} />
      <Motes
        count={650}
        build={starSpot}
        vertexBody={`
          size = 0.16 + 0.34 * seed.x * seed.x;
          vAlpha = 0.45 + 0.55 * sin(uTime * (0.6 + seed.y * 1.8) + seed.x * 40.0);`}
        fragmentBody={`
          color = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.7), vSeed.y);
          alpha = smoothstep(1.0, 0.1, d);`}
      />
      <Motes
        count={46}
        build={bokehSpot}
        vertexBody={`
          p.y += sin(uTime * 0.25 + seed.x * 30.0) * 0.35;
          size = 0.5 + 1.0 * seed.x;
          vAlpha = 0.65 + 0.35 * sin(uTime * 0.5 + seed.y * 20.0);`}
        fragmentBody={`
          color = mix(vec3(1.0, 0.72, 0.28), vec3(1.0, 0.45, 0.30), step(0.8, vSeed.y));
          alpha = smoothstep(1.0, 0.9, d) * (0.12 + 0.10 * smoothstep(0.5, 0.95, d));`}
      />
      <Motes
        count={900}
        build={flakeSpot}
        additive={false}
        vertexBody={`
          float speed = ${calm ? '0.25' : '0.55'} + seed.x * 0.45;
          p.y = mod(position.y - uTime * speed, 13.0);
          p.x += sin(uTime * 0.5 + seed.y * 30.0) * 0.45;
          p.z += cos(uTime * 0.4 + seed.x * 30.0) * 0.45;
          size = 0.035 + 0.06 * seed.y;
          vAlpha = smoothstep(0.0, 0.8, p.y) * smoothstep(13.0, 11.0, p.y);`}
        fragmentBody={`
          alpha = smoothstep(1.0, 0.15, d) * 0.85;`}
      />
      {!calm && <Fireworks party={party} />}
    </>
  );
}
