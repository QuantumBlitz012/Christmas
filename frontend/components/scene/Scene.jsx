'use client';

import { AdaptiveDpr, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useState } from 'react';
import { GROW_SECONDS } from '@/lib/treeShape';
import CameraRig from './CameraRig';
import FallingLeaf from './FallingLeaf';
import Ground from './Ground';
import Sky from './Sky';
import Tree from './Tree';
import Trinkets from './Trinkets';

/**
 * Drives growth from 0 to 1 in exactly five seconds of real time, however fast or slow
 * the device draws. The first few frames compile shaders, so the clock starts after them.
 */
function GrowthClock({ growth, onGrown }) {
  const frames = useRef(0);
  const start = useRef(0);

  useFrame(() => {
    if (growth.current >= 1) return;
    frames.current += 1;
    if (frames.current < 4) return;
    if (frames.current === 4) start.current = performance.now();
    growth.current = Math.min(1, (performance.now() - start.current) / (GROW_SECONDS * 1000));
    if (growth.current >= 1) onGrown();
  }, -1);

  return null;
}

/** Fails early and clearly, so SceneBoundary can show its fallback. */
function requireWebGL() {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL is not available');
}

export default function Scene({ trinkets, onSelect, focus, leaf, onLeafSettled, onGrown, still, calm }) {
  const growth = useRef(0);
  useState(requireWebGL);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 4.1, 11], fov: 42, near: 0.1, far: 200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-label="A Christmas tree made of kind words, hung with messages from friends"
      role="img"
    >
      <color attach="background" args={['#070b24']} />
      <hemisphereLight args={['#8fa4ff', '#3a2a50', 0.9]} />
      <directionalLight position={[6, 9, 7]} intensity={1.5} color="#cfdcff" />
      <directionalLight position={[-7, 4, -6]} intensity={0.9} color="#ffb37a" />
      <pointLight position={[0, 1, 4]} intensity={9} distance={9} color="#ffbf73" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={3} position={[0, 5, 4]} scale={[6, 2, 1]} color="#fff1d0" />
        <Lightformer intensity={2} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#9db8ff" />
        <Lightformer intensity={2} position={[5, 2, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#ffb070" />
      </Environment>

      <Sky growth={growth} calm={calm} />
      <Ground />
      <CameraRig focus={focus} still={still || calm} />

      {/* Growth starts only once the lettering has loaded, so no phrase is missed. */}
      <Suspense fallback={null}>
        <GrowthClock growth={growth} onGrown={onGrown} />
        <Tree growth={growth} />
        <Trinkets trinkets={trinkets} growth={growth} onSelect={onSelect} />
        {leaf && <FallingLeaf key={leaf._id} from={leaf.position} onSettled={onLeafSettled} />}
      </Suspense>
      <AdaptiveDpr />
    </Canvas>
  );
}
