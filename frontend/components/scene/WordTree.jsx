'use client';

import { useFrame } from '@react-three/fiber';
import { use, useMemo } from 'react';
import * as THREE from 'three';
import { layOutWords, wordGeometry } from '@/lib/layOutWords';
import { FLIGHT, GROW_SECONDS } from '@/lib/treeShape';
import { useUniforms } from '@/lib/useUniforms';
import { loadWordAtlas } from '@/lib/wordAtlas';

const vertexShader = `
  attribute vec4 aPlace; // angle, height, radius, kind
  attribute vec4 aSize;  // width, height, leave time, random
  attribute vec4 aBend;  // boughs, phase, droop, slope
  attribute vec4 aCell;
  attribute vec3 aColor;
  uniform float uSeconds;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vFacing;
  varying float vFresh;

  void main() {
    float kind = aPlace.w;
    float seed = aSize.w;
    float u = position.x;
    float v = position.y;

    // Each phrase lifts off the snow, circles the trunk and slots into place.
    float t = clamp((uSeconds - aSize.z) / ${FLIGHT.toFixed(2)}, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - t, 3.0);
    float away = 1.0 - e;
    float grow = step(0.0001, t) * mix(0.3, 1.0, e);
    float swirl = -away * (1.6 + seed * 1.6);
    float lift = mix(0.05 + seed * 0.3, aPlace.y, e);
    float wander = away * (0.7 + seed * 1.3);
    float breathe = sin(uTime * 0.9 + seed * 40.0) * 0.012;

    float w = u * aSize.x * grow;
    float h = v * aSize.y * grow;
    vec3 p;
    vec3 outward;

    if (kind < 0.5) {
      float angle = aPlace.x + swirl + w / aPlace.z;
      float bough = 0.5 + 0.5 * cos(aBend.x * angle + aBend.y);
      float r = aPlace.z - h * aBend.w * 0.8 + bough * 0.1 + wander + breathe;
      outward = vec3(sin(angle), 0.0, cos(angle));
      p = outward * r;
      p.y = lift + h - aBend.z * bough;
    } else if (kind < 1.5) {
      float angle = aPlace.x + swirl;
      outward = vec3(sin(angle), 0.0, cos(angle));
      vec3 toEye = normalize(cameraPosition - vec3(0.0, lift, 0.0));
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toEye));
      // Read left to right from either side of the trunk.
      float side = dot(outward, right) < 0.0 ? -1.0 : 1.0;
      float d = (aPlace.z + w * side) * mix(0.2, 1.0, e);
      vec3 along = normalize(outward * side - vec3(0.0, aBend.z * 0.6 * side, 0.0));
      vec3 up = normalize(cross(toEye, along));
      p = outward * d + up * h;
      p.y += lift - aBend.z * pow(max(d, 0.0) / (aPlace.z + aSize.x * 0.5), 1.6) ;
    } else {
      float y = lift + w;
      float r = aPlace.z + 0.3 * (exp(-max(y, 0.0) * 4.5) - exp(-(max(aPlace.y, 0.0)) * 4.5)) + wander;
      float angle = aPlace.x + swirl - h / max(r, 0.05);
      outward = vec3(sin(angle), 0.0, cos(angle));
      p = outward * r;
      p.y = y;
    }

    vec3 eye = normalize(vec3(cameraPosition.x, 0.0, cameraPosition.z));
    vFacing = kind > 0.5 && kind < 1.5 ? 0.1 + 0.3 * (1.0 - abs(dot(outward, eye))) : dot(outward, eye);
    vFresh = sin(3.14159 * t) * step(0.0001, t);
    vColor = aColor;
    // Once the branches close around the trunk, the bark inside them drops into shade.
    if (kind > 1.5) vColor *= mix(1.0, 0.3, smoothstep(0.95, 1.5, p.y) * smoothstep(0.6, 1.6, uSeconds - p.y * 0.48 - 0.85));
    // A slow shimmer climbs the tree.
    vColor *= 1.0 + 0.3 * pow(0.5 + 0.5 * sin(p.y * 1.3 - uTime * 0.8 + seed * 1.5), 10.0);
    vUv = aCell.xy + (position.xy + 0.5) * aCell.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D uWords;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vFacing;
  varying float vFresh;
  void main() {
    float ink = texture2D(uWords, vUv).a;
    // Keep letter edges crisp at any distance; multisampling smooths them.
    ink = clamp((ink - 0.42) / max(fwidth(ink), 0.02) + 0.5, 0.0, 1.0);
    if (ink < 0.08) discard;
    // The far side falls into shadow, which gives the tree its depth.
    float light = mix(0.16, 1.0, smoothstep(-0.25, 0.55, vFacing));
    vec3 color = mix(vColor * light, vec3(1.0, 0.86, 0.50), vFresh * 0.6);
    gl_FragColor = vec4(color, ink);
  }`;

/** The trunk, the branches and every needle are affirmations. There is nothing else to the tree. */
export default function WordTree({ growth }) {
  const { texture, phrases } = use(loadWordAtlas());
  const geometry = useMemo(() => wordGeometry(layOutWords(phrases), phrases), [phrases]);
  const [uniforms, args] = useUniforms(() => ({
    uSeconds: { value: 0 },
    uTime: { value: 0 },
    uWords: { value: texture },
  }));

  useFrame(({ clock }) => {
    uniforms.uSeconds.value = growth.current * GROW_SECONDS;
    uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh geometry={geometry} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        args={args}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.DoubleSide}
        alphaToCoverage
      />
    </mesh>
  );
}
