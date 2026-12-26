"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { TimeLighting } from "@/core/time-lighting";
import type { WeatherMode } from "@/core/types";
import { damp } from "@/lib/utils";

const vertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y * 0.5 + 0.5;
    float blend = smoothstep(0.12, 0.88, h);
    gl_FragColor = vec4(mix(bottomColor, topColor, blend), 1.0);
  }
`;

function SkyDome({ lighting }: { lighting: TimeLighting }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(lighting.skyTop) },
      bottomColor: { value: new THREE.Color(lighting.skyBottom) },
    }),
    // Uniform objects stay stable; useFrame performs the smooth interpolation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const topTarget = useMemo(() => new THREE.Color(), []);
  const bottomTarget = useMemo(() => new THREE.Color(), []);
  useFrame((_, delta) => {
    topTarget.set(lighting.skyTop);
    bottomTarget.set(lighting.skyBottom);
    uniforms.topColor.value.lerp(topTarget, 1 - Math.exp(-2.2 * delta));
    uniforms.bottomColor.value.lerp(bottomTarget, 1 - Math.exp(-2.2 * delta));
  });
  return (
    <mesh scale={70} frustumCulled={false}>
      <sphereGeometry args={[1, 24, 16]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

export function LightingRig({ lighting, weather }: { lighting: TimeLighting; weather: WeatherMode }) {
  const keyLight = useRef<THREE.DirectionalLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.Mesh>(null);
  const moon = useRef<THREE.Mesh>(null);
  const { scene } = useThree();
  const targetPosition = useMemo(() => new THREE.Vector3(), []);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const fogTarget = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    scene.fog = new THREE.FogExp2(lighting.fogColor, 0.022);
    return () => {
      scene.fog = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useFrame((_, delta) => {
    const stormDim = weather === "storm" ? 0.48 : weather === "fog" ? 0.82 : 1;
    const useSun = lighting.daylight > 0.24;
    targetPosition.fromArray(useSun ? lighting.sunPosition : lighting.moonPosition).multiplyScalar(1.35);
    if (keyLight.current) {
      keyLight.current.position.lerp(targetPosition, 1 - Math.exp(-2.5 * delta));
      targetColor.set(useSun ? lighting.sunColor : 0x91b6ff);
      keyLight.current.color.lerp(targetColor, 1 - Math.exp(-3 * delta));
      keyLight.current.intensity = damp(
        keyLight.current.intensity,
        (useSun ? lighting.sunIntensity : lighting.moonIntensity) * stormDim,
        3,
        delta,
      );
    }
    if (ambient.current) {
      ambient.current.intensity = damp(ambient.current.intensity, lighting.ambientIntensity * stormDim, 3, delta);
    }
    if (hemisphere.current) {
      hemisphere.current.intensity = damp(hemisphere.current.intensity, (0.38 + lighting.daylight * 0.52) * stormDim, 3, delta);
      targetColor.set(lighting.skyTop);
      hemisphere.current.color.lerp(targetColor, 1 - Math.exp(-2 * delta));
    }
    if (sun.current) {
      sun.current.position.fromArray(lighting.sunPosition).multiplyScalar(3.2);
      sun.current.visible = lighting.daylight > 0.06;
    }
    if (moon.current) {
      moon.current.position.fromArray(lighting.moonPosition).multiplyScalar(3.2);
      moon.current.visible = lighting.night > 0.3;
    }
    if (scene.fog instanceof THREE.FogExp2) {
      fogTarget.set(weather === "storm" ? 0x111525 : lighting.fogColor);
      scene.fog.color.lerp(fogTarget, 1 - Math.exp(-2 * delta));
      const density = weather === "fog"
        ? 0.024
        : weather === "storm"
          ? 0.028
          : 0.006 + lighting.night * 0.012 + (weather === "rain" ? 0.004 : 0);
      scene.fog.density = damp(scene.fog.density, density, 2, delta);
    }
  });

  return (
    <>
      <SkyDome lighting={lighting} />
      <ambientLight ref={ambient} color="#b9c7e8" intensity={0.45} />
      <hemisphereLight ref={hemisphere} args={[0x7899c8, 0x161320, 0.6]} />
      <directionalLight
        ref={keyLight}
        position={[7, 10, 5]}
        intensity={2}
        castShadow
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={0.5}
        shadow-camera-far={45}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
      />
      <mesh ref={sun} visible={false}>
        <sphereGeometry args={[0.65, 16, 12]} />
        <meshBasicMaterial color="#ffd29a" toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={moon} visible={false}>
        <sphereGeometry args={[0.48, 16, 12]} />
        <meshBasicMaterial color="#c6dcff" toneMapped={false} fog={false} />
      </mesh>
      {/* Broad, low-cost fill lights keep the cutaway readable at night. */}
      <pointLight position={[-1.4, 2.75, -1.25]} color="#ffc58c" intensity={lighting.interior * 7} distance={8.5} decay={1.65} />
      <pointLight position={[1.6, 4.2, 2.6]} color="#668cff" intensity={0.65 + lighting.night * 2.4} distance={15} decay={1.55} />
      {/* Soft cyber bounce from beneath the floating slab */}
      <pointLight position={[0, -1.25, 0]} color="#28cdea" intensity={3.2} distance={8} decay={1.7} />
      <pointLight position={[3.2, 1.1, -2.8]} color="#ff3eae" intensity={lighting.neon * 5.5} distance={8} decay={1.65} />
    </>
  );
}
