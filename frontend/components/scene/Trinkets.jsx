'use client';

import { useCursor } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { glowTexture } from '@/lib/glow';
import { FLIGHT, GROW_SECONDS, leaveAt } from '@/lib/treeShape';

/* Shapes are shared, so a tree full of messages stays light on phones. */
const shapes = {
  ball: new THREE.SphereGeometry(0.15, 24, 18),
  cap: new THREE.CylinderGeometry(0.04, 0.048, 0.05, 12),
  crystal: new THREE.CylinderGeometry(0.095, 0.075, 0.24, 6),
  point: new THREE.ConeGeometry(0.075, 0.1, 6),
  roof: new THREE.ConeGeometry(0.125, 0.1, 6),
  core: new THREE.SphereGeometry(0.048, 10, 10),
  touch: new THREE.SphereGeometry(0.24, 8, 8),
};

const brass = new THREE.MeshStandardMaterial({ color: '#E9C15A', metalness: 0.9, roughness: 0.3 });
const silver = new THREE.MeshStandardMaterial({ color: '#EAF2FC', metalness: 0.85, roughness: 0.25 });
const flame = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false });
const untouched = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

const byColor = new Map();
function materialFor(type, color) {
  const key = type + color;
  if (!byColor.has(key)) {
    byColor.set(
      key,
      type === 'wish'
        ? new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.22,
            metalness: 0.45,
            roughness: 0.16,
            envMapIntensity: 1.4,
          })
        : new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.5,
            metalness: 0.1,
            roughness: 0.08,
            transparent: true,
            opacity: 0.66,
            flatShading: true,
            envMapIntensity: 1.6,
          })
    );
  }
  return byColor.get(key);
}

function Bauble({ color }) {
  return (
    <>
      <mesh geometry={shapes.ball} material={materialFor('wish', color)} raycast={() => null} />
      <mesh geometry={shapes.cap} material={brass} position={[0, 0.165, 0]} raycast={() => null} />
    </>
  );
}

function Lantern({ color }) {
  return (
    <>
      <mesh geometry={shapes.core} material={flame} raycast={() => null} />
      <mesh geometry={shapes.crystal} material={materialFor('anonymous', color)} raycast={() => null} />
      <mesh
        geometry={shapes.point}
        material={materialFor('anonymous', color)}
        position={[0, -0.17, 0]}
        rotation={[Math.PI, 0, 0]}
        raycast={() => null}
      />
      <mesh geometry={shapes.roof} material={silver} position={[0, 0.165, 0]} raycast={() => null} />
    </>
  );
}

function Trinket({ trinket, growth, onSelect }) {
  const group = useRef();
  const halo = useRef();
  const born = useRef(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const { x, y, z } = trinket.position;
  const secret = trinket.type === 'anonymous';
  const phase = useMemo(() => Math.random() * 10, []);

  useFrame(({ clock }, delta) => {
    const now = clock.elapsedTime;
    const g = group.current;
    // Wait for the words at this height to settle, then pop in with a spring.
    if (born.current === null) {
      if (growth.current * GROW_SECONDS < Math.min(GROW_SECONDS, leaveAt(y) + FLIGHT)) return;
      born.current = now;
    }
    const age = now - born.current;
    const pop = age > 2.5 ? 1 : 1 - Math.exp(-5 * age) * Math.cos(9 * age);
    const target = pop * (hovered ? 1.28 : 1);
    const size = age > 2.5 ? THREE.MathUtils.damp(g.scale.x, target, 12, delta) : target;
    g.visible = true;
    g.scale.setScalar(Math.max(0.001, size));
    g.rotation.z = Math.sin(now * 1.1 + phase) * 0.07;
    halo.current.material.opacity = (secret ? 0.5 : 0.2) + Math.sin(now * 1.7 + phase) * 0.08 + (hovered ? 0.3 : 0);
  });

  return (
    <group ref={group} position={[x, y, z]} rotation={[0, Math.atan2(x, z), 0]} visible={false}>
      {secret ? <Lantern color={trinket.color} /> : <Bauble color={trinket.color} />}
      <sprite ref={halo} scale={secret ? 0.85 : 0.65} raycast={() => null}>
        <spriteMaterial
          map={glowTexture()}
          color={trinket.color}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <mesh
        geometry={shapes.touch}
        material={untouched}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          // Ignore the end of a drag, which is someone turning the tree.
          if (e.delta < 8) onSelect(trinket._id);
        }}
      />
    </group>
  );
}

export default function Trinkets({ trinkets, growth, onSelect }) {
  return trinkets.map((trinket) => (
    <Trinket key={trinket._id} trinket={trinket} growth={growth} onSelect={onSelect} />
  ));
}
