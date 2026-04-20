import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vert = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Domain-warped FBM "Soup" shader — smooth/blurry version
const frag = /* glsl */`
precision highp float;
uniform float uTime;
uniform vec2  uResolution;
varying vec2  vUv;

// ── Gradient noise (Perlin-style) ─────────────────────────────────────────────
// Returns gradient directions, not scalar values → inherently much smoother
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}

float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  // Smootherstep — 6t⁵ − 15t⁴ + 10t³ — zero 1st AND 2nd derivative at 0 & 1
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(hash2(i),             f            ),
        dot(hash2(i + vec2(1,0)), f - vec2(1,0)), u.x),
    mix(dot(hash2(i + vec2(0,1)), f - vec2(0,1)),
        dot(hash2(i + vec2(1,1)), f - vec2(1,1)), u.x),
    u.y
  );
}

// Slightly squished rotation matrix — breaks grid alignment across octaves
const mat2 M = mat2(1.7, 1.1, -1.1, 1.7);

// 5 octaves — enough detail without harsh high-freq noise
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * gnoise(p);
    p  = M * p;
    a *= 0.52;   // gentle persistence keeps octaves soft
  }
  return v;
}

// ── Main ──────────────────────────────────────────────────────────────────────
void main() {
  // Aspect-correct so noise is isotropic (not squished by panel shape)
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vUv * vec2(aspect, 1.0) * 1.7;   // lower scale → larger, softer blobs
  float t = uTime * 0.045;                   // very slow drift

  // ── Domain warp layer 1 ──
  vec2 q = vec2(
    fbm(p + t * 0.35),
    fbm(p + vec2(4.7, 2.1))
  );

  // ── Domain warp layer 2 ──
  vec2 r = vec2(
    fbm(p + 2.3 * q + vec2(1.7, 9.2) + 0.11 * t),
    fbm(p + 2.3 * q + vec2(8.3, 2.8) + 0.088 * t)
  );

  float f  = fbm(p + 2.3 * r);

  // ── Normalise to [0, 1] for clean colour mixing ──
  float fn = clamp(f  * 0.5 + 0.5, 0.0, 1.0);
  float qm = clamp(length(q) * 0.75, 0.0, 1.0);
  float rr = clamp(dot(r, r) * 1.4, 0.0, 1.0);

  // ── Colour layers — wide smoothstep ranges = soft gradients ──

  // Base: dark forest green → mint / teal
  vec3 col = mix(
    vec3(0.04, 0.26, 0.13),
    vec3(0.26, 0.80, 0.60),
    smoothstep(0.18, 0.78, fn)
  );

  // Light aqua highlights at higher fn
  col = mix(col, vec3(0.58, 0.88, 0.80), smoothstep(0.55, 0.88, fn));

  // Black voids where first warp pulls hardest
  col = mix(col, vec3(0.008, 0.008, 0.008), smoothstep(0.22, 0.82, qm));

  // Cobalt blue pockets (soft, wide transition)
  col = mix(col, vec3(0.04, 0.13, 0.86), smoothstep(0.12, 0.62, r.x * r.x * 3.8));

  // Hot pink / deep red swirls
  col = mix(col, vec3(0.86, 0.05, 0.22), smoothstep(0.18, 0.72, rr));

  // Creamy white at the very top of the intensity curve
  col = mix(col, vec3(0.93, 0.90, 0.84), smoothstep(0.72, 0.96, fn));

  // Purple veins
  col = mix(col, vec3(0.44, 0.04, 0.58), smoothstep(0.28, 0.68, r.y * r.y * 3.0));

  // Soft global luminance lift
  col += 0.035 * vec3(fn * fn + 0.35 * fn);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// ── Inner mesh — resolves size from R3F context ────────────────────────────────
const SoupMesh: React.FC = () => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { size } = useThree();

  const uniforms = useMemo<Record<string, THREE.IUniform>>(() => ({
    uTime:       { value: 0.0 },
    uResolution: { value: new THREE.Vector2(size.width, size.height) },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock, size: s }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    // keep resolution in sync on resize
    matRef.current.uniforms.uResolution.value.set(s.width, s.height);
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
};

// ── Public component ───────────────────────────────────────────────────────────
export const SoupShader: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className,
  style,
}) => (
  <Canvas
    className={className}
    style={style}
    gl={{ antialias: false, powerPreference: 'high-performance' }}
    dpr={[1, 1.5]}
    camera={{ position: [0, 0, 1] }}
    frameloop="always"
  >
    <SoupMesh />
  </Canvas>
);
