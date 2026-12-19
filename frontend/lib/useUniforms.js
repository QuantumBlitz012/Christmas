import { useMemo } from 'react';

/**
 * Uniforms for a <shaderMaterial args={args}>. Passing them through args keeps the same objects,
 * so changes made each frame reach the shader. A plain `uniforms` prop would be copied once.
 */
export function useUniforms(create) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const uniforms = create();
    return [uniforms, [{ uniforms }]];
  }, []);
}
