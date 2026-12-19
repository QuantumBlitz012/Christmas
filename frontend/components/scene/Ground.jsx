'use client';

import { useMemo } from 'react';
import * as THREE from 'three';

const RADIUS = 34;

/* Snow that is lit near the tree and melts into the dark further out. */
export default function Ground() {
  const geometry = useMemo(() => {
    const rings = 48;
    const segments = 96;
    const positions = [];
    const colors = [];
    const index = [];
    const near = new THREE.Color('#c9d4ff');
    const far = new THREE.Color('#18205e');
    const c = new THREE.Color();

    for (let r = 0; r <= rings; r += 1) {
      const radius = RADIUS * (r / rings) ** 1.6;
      for (let s = 0; s <= segments; s += 1) {
        const a = (s / segments) * Math.PI * 2;
        const x = Math.sin(a) * radius;
        const z = Math.cos(a) * radius;
        const away = Math.min(1, Math.max(0, (radius - 2.5) / 6));
        const drift = (Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.48) + Math.sin(x * 0.21 - z * 0.3)) * 0.32;
        const mound = 0.22 * Math.exp(-(radius * radius) / 1.2);
        positions.push(x, drift * away + mound, z);
        c.copy(near).lerp(far, Math.min(1, radius / 11));
        const alpha = 1 - THREE.MathUtils.smoothstep(radius, 15, RADIUS - 1);
        colors.push(c.r, c.g, c.b, alpha);
        if (r < rings && s < segments) {
          const i = r * (segments + 1) + s;
          index.push(i, i + segments + 1, i + 1, i + 1, i + segments + 1, i + segments + 2);
        }
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    out.setIndex(index);
    out.computeVertexNormals();
    return out;
  }, []);

  return (
    <mesh geometry={geometry} raycast={() => null} renderOrder={-5}>
      <meshStandardMaterial vertexColors transparent roughness={0.95} envMapIntensity={0.3} />
    </mesh>
  );
}
