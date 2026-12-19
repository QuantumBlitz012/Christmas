'use client';

import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';


export default function CameraRig({ focus, still }) {
  const controls = useRef();
  const turning = useRef(null);
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const [touched, setTouched] = useState(false);

  // On tall screens, look lower so the tree rises above the text at the bottom.
  const targetY = aspect < 0.8 ? 2.6 : 3.5;

  // Stand far enough back for the whole tree to fit, on a phone or a wide screen.
  const distance = Math.min(
    20,
    Math.max(5.1, 2.95 / aspect) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  );

  useLayoutEffect(() => {
    const angle = Math.atan2(camera.position.x, camera.position.z);
    camera.position.set(Math.sin(angle) * distance, targetY + distance * 0.015, Math.cos(angle) * distance);
    controls.current?.update();
  }, [camera, distance, targetY]);

  useLayoutEffect(() => {
    if (focus) turning.current = Math.atan2(focus.x, focus.z);
  }, [focus]);

  // Walk around the tree to face the trinket that was just hung.
  useFrame((_, delta) => {
    if (turning.current === null) return;
    const { x, z } = camera.position;
    const now = Math.atan2(x, z);
    const gap = Math.atan2(Math.sin(turning.current - now), Math.cos(turning.current - now));
    if (Math.abs(gap) < 0.01) {
      turning.current = null;
      return;
    }
    const next = now + gap * (1 - Math.exp(-3.2 * delta));
    const r = Math.hypot(x, z);
    camera.position.x = Math.sin(next) * r;
    camera.position.z = Math.cos(next) * r;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, targetY, 0]}
      enableDamping
      dampingFactor={0.06}
      enablePan={false}
      minDistance={5}
      maxDistance={22}
      minPolarAngle={0.85}
      maxPolarAngle={1.6} // just above the snow, never under it
      autoRotate={!touched && !still}
      autoRotateSpeed={0.45}
      onStart={() => {
        turning.current = null;
        setTouched(true);
      }}
    />
  );
}
