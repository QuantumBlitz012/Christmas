'use client';

import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { glowTexture } from '@/lib/glow';
import { BOTTOM_RADIUS, BOTTOM_Y, STAR_Y, TOP_Y, smooth } from '@/lib/treeShape';
import { useUniforms } from '@/lib/useUniforms';
import WordTree from './WordTree';

const FONT = '/fonts/grandstander-800.woff';
const stopRay = (e) => e.stopPropagation();

/* Draws nothing. It stops clicks from reaching trinkets on the far side of the tree. */
function ClickShield() {
  const height = TOP_Y - BOTTOM_Y;
  return (
    <mesh position={[0, BOTTOM_Y + height / 2, 0]} onClick={stopRay} onPointerOver={stopRay} onPointerMove={stopRay}>
      <coneGeometry args={[BOTTOM_RADIUS - 0.2, height, 24]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  );
}

/* ---------- The 2027 star ---------- */

const BURST = 140;

function Star({ growth }) {
  const yaw = useRef();
  const pop = useRef();
  const halo = useRef();
  const light = useRef();
  const born = useRef(null);

  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 ? 0.4 : 0.8;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    g.center();
    return g;
  }, []);

  const [burstUniforms, burstArgs] = useUniforms(() => ({ uAge: { value: 9 } }));
  const burstGeometry = useMemo(() => {
    const dir = new Float32Array(BURST * 3);
    for (let i = 0; i < BURST; i += 1) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.5 + Math.random());
      dir.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(dir, 3));
    return g;
  }, []);

  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime;
    if (born.current === null) {
      if (growth.current < 1) return;
      born.current = now; // the five-second mark
    }
    const age = now - born.current;
    // A spring: overshoots, then settles at full size.
    const size = age > 3 ? 1 : 1 - Math.exp(-5.5 * age) * Math.cos(11 * age);
    pop.current.visible = true;
    pop.current.scale.setScalar(Math.max(0.001, size));
    pop.current.rotation.z = Math.sin(now * 0.7) * 0.05;

    // Keep the year facing whoever is looking.
    yaw.current.rotation.y = Math.atan2(camera.position.x, camera.position.z);

    const flash = Math.exp(-2.2 * age);
    const breathe = Math.sin(now * 1.6) * 0.06;
    halo.current.scale.setScalar((3.1 + breathe * 3 + flash * 6) * smooth(age * 6));
    halo.current.material.opacity = 0.5 + breathe + flash * 0.5;
    light.current.intensity = 16 + flash * 120;
    burstUniforms.uAge.value = age / 1.8;
  });

  return (
    <group position={[0, STAR_Y, 0]}>
      <pointLight ref={light} color="#FFCF6B" intensity={0} distance={14} decay={1.8} position={[0, 0.3, 0]} />
      <sprite ref={halo} scale={0.001} raycast={() => null}>
        <spriteMaterial
          map={glowTexture()}
          color="#FFC04D"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <group ref={yaw}>
        <group ref={pop} visible={false}>
          <mesh geometry={starGeometry} onClick={stopRay}>
            <meshStandardMaterial
              color="#F5C542"
              emissive="#E08A12"
              emissiveIntensity={0.85}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
          <Text
            font={FONT}
            fontSize={0.36}
            letterSpacing={-0.02}
            position={[0, -0.02, 0.15]}
            anchorX="center"
            anchorY="middle"
            color="#5A1010"
            material-toneMapped={false}
            raycast={() => null}
          >
            2027
          </Text>
        </group>
      </group>
      <points geometry={burstGeometry} frustumCulled={false} raycast={() => null}>
        <shaderMaterial
          args={burstArgs}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`
            uniform float uAge;
            varying float vAlpha;
            void main() {
              float a = clamp(uAge, 0.0, 1.0);
              vec3 p = position * (1.0 - pow(1.0 - a, 3.0)) * 2.6;
              p.y -= a * a * 1.1;
              vAlpha = uAge < 1.0 ? 1.0 - a : 0.0;
              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_PointSize = (30.0 + 70.0 * vAlpha) / -mv.z;
              gl_Position = projectionMatrix * mv;
            }`}
          fragmentShader={`
            varying float vAlpha;
            void main() {
              float d = length(gl_PointCoord - 0.5) * 2.0;
              gl_FragColor = vec4(1.0, 0.80, 0.35, vAlpha * smoothstep(1.0, 0.0, d));
            }`}
        />
      </points>
    </group>
  );
}

export default function Tree({ growth }) {
  return (
    <group>
      <ClickShield />
      <WordTree growth={growth} />
      <Star growth={growth} />
    </group>
  );
}
