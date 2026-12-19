'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { glowTexture } from '@/lib/glow';
import { useUniforms } from '@/lib/useUniforms';

const WAIT = 1.3; // lets the new trinket pop and the camera arrive first
const FALL = 5;
const REST = 0.8;
const TRAIL = 90;

function leafGeometry() {
  // A pointed leaf, folded along its midrib and curled towards the tip.
  const rows = 18;
  const positions = [];
  const colors = [];
  const index = [];
  const gold = new THREE.Color('#FFD75E');
  const emerald = new THREE.Color('#25A36F');
  const c = new THREE.Color();
  for (let r = 0; r <= rows; r += 1) {
    const v = r / rows;
    const half = Math.sin(Math.PI * v ** 0.8) * 0.2;
    for (const side of [-1, 0, 1]) {
      positions.push(side * half, (v - 0.5) * 0.85, Math.abs(side) * half * 0.45 + Math.sin(v * Math.PI) * 0.09);
      c.copy(side === 0 ? gold : emerald).lerp(gold, v * 0.3);
      colors.push(c.r, c.g, c.b);
    }
    if (r < rows) {
      const i = r * 3;
      index.push(i, i + 1, i + 3, i + 1, i + 4, i + 3, i + 1, i + 2, i + 4, i + 2, i + 5, i + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Detaches beside the new trinket and sways down to the snow in front of the tree. */
export default function FallingLeaf({ from, onSettled }) {
  const leaf = useRef();
  const halo = useRef();
  const start = useRef(null);
  const settled = useRef(false);
  const dpr = useThree((s) => s.viewport.dpr);
  const height = useThree((s) => s.size.height);

  const geometry = useMemo(leafGeometry, []);
  const path = useMemo(() => {
    const out = new THREE.Vector3(from.x, 0, from.z).normalize();
    return { out, side: new THREE.Vector3(out.z, 0, -out.x), radius: Math.hypot(from.x, from.z) };
  }, [from]);

  const [trailUniforms, trailArgs] = useUniforms(() => ({ uScale: { value: 1 } }));
  const trail = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    g.setAttribute('life', new THREE.BufferAttribute(new Float32Array(TRAIL), 1));
    return { geometry: g, next: 0, owed: 0 };
  }, []);

  useFrame(({ clock }, delta) => {
    const now = clock.elapsedTime;
    if (start.current === null) start.current = now;
    const age = now - start.current - WAIT;
    trailUniforms.uScale.value = height * dpr;
    if (age < 0) return;

    const p = Math.min(1, age / FALL);
    const l = leaf.current;
    const sway = Math.sin(p * Math.PI * 5);
    const loose = Math.sin(Math.PI * Math.min(1, p * 1.02)) ** 0.6; // no sway at either end
    const outward = THREE.MathUtils.lerp(path.radius + 0.25, 2.95, 1 - (1 - p) ** 2);
    // It sinks at the middle of each swing and almost hovers at the ends, as real leaves do.
    const drop = p + Math.sin(p * Math.PI * 10) * 0.022 * loose;

    l.position
      .copy(path.out)
      .multiplyScalar(outward)
      .addScaledVector(path.side, sway * 0.85 * loose);
    l.position.y = THREE.MathUtils.lerp(from.y, 0.16, drop);

    const facing = Math.atan2(path.out.x, path.out.z);
    l.rotation.set(
      THREE.MathUtils.lerp(0.2, -1.25, p ** 3) + Math.cos(p * Math.PI * 5) * 0.4 * loose,
      facing + sway * 0.7 * loose,
      -Math.cos(p * Math.PI * 5) * 0.9 * loose + 0.3,
      'YXZ'
    );
    l.visible = true;
    l.scale.setScalar(Math.min(1, age * 3));
    halo.current.material.opacity = 0.38 + Math.sin(now * 5) * 0.06;

    // Sparkles: drop new ones while falling, and let old ones drift and fade.
    const pos = trail.geometry.attributes.position;
    const life = trail.geometry.attributes.life;
    for (let i = 0; i < TRAIL; i += 1) {
      if (life.array[i] > 0) {
        life.array[i] = Math.max(0, life.array[i] - delta / 1.5);
        pos.array[i * 3 + 1] -= delta * 0.12;
      }
    }
    trail.owed = p < 1 ? Math.min(6, trail.owed + delta * 55) : 0;
    while (trail.owed >= 1) {
      const i = trail.next;
      const jitter = () => (Math.random() - 0.5) * 0.28;
      pos.setXYZ(i, l.position.x + jitter(), l.position.y + jitter(), l.position.z + jitter());
      life.array[i] = 1;
      trail.next = (i + 1) % TRAIL;
      trail.owed -= 1;
    }
    pos.needsUpdate = true;
    life.needsUpdate = true;

    if (!settled.current && age > FALL + REST) {
      settled.current = true;
      onSettled();
    }
  });

  return (
    <>
      <group ref={leaf} visible={false}>
        <mesh geometry={geometry} raycast={() => null}>
          <meshStandardMaterial
            vertexColors
            side={THREE.DoubleSide}
            emissive="#3F9A4A"
            emissiveIntensity={0.4}
            metalness={0.35}
            roughness={0.35}
          />
        </mesh>
        <sprite ref={halo} scale={2} raycast={() => null}>
          <spriteMaterial
            map={glowTexture()}
            color="#E9D25A"
            transparent
            depthTest={false}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
      <points geometry={trail.geometry} frustumCulled={false} raycast={() => null}>
        <shaderMaterial
          args={trailArgs}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`
            attribute float life;
            uniform float uScale;
            varying float vLife;
            void main() {
              vLife = life;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = (0.03 + 0.08 * life) * uScale / -mv.z;
              gl_Position = projectionMatrix * mv;
            }`}
          fragmentShader={`
            varying float vLife;
            void main() {
              float d = length(gl_PointCoord - 0.5) * 2.0;
              vec3 color = mix(vec3(0.35, 0.95, 0.60), vec3(1.0, 0.85, 0.40), vLife);
              gl_FragColor = vec4(color, vLife * smoothstep(1.0, 0.0, d));
            }`}
        />
      </points>
    </>
  );
}
