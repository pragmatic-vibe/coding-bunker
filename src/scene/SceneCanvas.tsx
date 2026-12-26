"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { CAMERA_POSES, type CameraPreset, type SceneState } from "@/core/types";
import { getTimeLighting } from "@/core/time-lighting";
import { damp, seededRandom } from "@/lib/utils";
import { CoderBunker } from "./CoderBunker";
import { LightingRig } from "./LightingRig";
import { SaigonRooftop } from "./SaigonRooftop";
import { WeatherSystem } from "./WeatherSystem";

function CameraRig({ preset }: { preset: CameraPreset }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const userOverride = useRef(false);
  const { camera, size } = useThree();
  const destination = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    userOverride.current = false;
  }, [preset]);

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.fov = size.width < 720 ? 50 : 38;
    camera.updateProjectionMatrix();
  }, [camera, size.width]);

  useFrame((_, delta) => {
    if (!controls.current || userOverride.current) return;
    const pose = CAMERA_POSES[preset];
    destination.fromArray(pose.position);
    target.fromArray(pose.target);
    if (size.width < 720) {
      // A narrow portrait viewport needs more distance to preserve the full cutaway.
      destination.sub(target).multiplyScalar(preset === "overview" ? 1.58 : 1.16).add(target);
    }
    camera.position.set(
      damp(camera.position.x, destination.x, 3.2, delta),
      damp(camera.position.y, destination.y, 3.2, delta),
      damp(camera.position.z, destination.z, 3.2, delta),
    );
    controls.current.target.set(
      damp(controls.current.target.x, target.x, 3.5, delta),
      damp(controls.current.target.y, target.y, 3.5, delta),
      damp(controls.current.target.z, target.z, 3.5, delta),
    );
    controls.current.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      minDistance={3.4}
      maxDistance={32}
      minPolarAngle={0.16}
      maxPolarAngle={Math.PI * 0.485}
      rotateSpeed={0.55}
      panSpeed={0.65}
      zoomSpeed={0.75}
      onStart={() => {
        userOverride.current = true;
      }}
    />
  );
}

function Foundation({ neon, overdrive }: { neon: number; overdrive: boolean }) {
  const trimColor = overdrive ? "#ff2b46" : "#27e6ff";
  return (
    <group>
      <mesh position={[0, -0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 0.88, 8]} />
        <meshStandardMaterial color="#171d25" roughness={0.88} metalness={0.16} />
      </mesh>
      <mesh position={[0, -0.89, 0]}>
        <boxGeometry args={[9.5, 0.12, 7.5]} />
        <meshStandardMaterial color="#0b1018" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[-2.12, 0.015, 0]} receiveShadow>
        <boxGeometry args={[5.7, 0.07, 7.72]} />
        <meshStandardMaterial color="#292f36" roughness={0.86} />
      </mesh>
      <mesh position={[2.88, -0.005, 0]} receiveShadow>
        <boxGeometry args={[4.18, 0.06, 7.72]} />
        <meshStandardMaterial color="#1e252d" roughness={0.72} metalness={0.18} />
      </mesh>
      {/* Cybernetic under-trim */}
      <mesh position={[0, -0.57, 4.015]}>
        <boxGeometry args={[9.72, 0.055, 0.035]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={1.1 + neon * 2.3} toneMapped={false} />
      </mesh>
      <mesh position={[5.015, -0.57, 0]}>
        <boxGeometry args={[0.035, 0.055, 7.72]} />
        <meshStandardMaterial color={overdrive ? "#ffad32" : "#ff3dae"} emissive={overdrive ? "#ffad32" : "#ff3dae"} emissiveIntensity={1 + neon * 2.2} toneMapped={false} />
      </mesh>
      <mesh position={[-5.015, -0.57, 0]}>
        <boxGeometry args={[0.035, 0.055, 7.72]} />
        <meshStandardMaterial color={trimColor} emissive={trimColor} emissiveIntensity={1 + neon * 2.1} toneMapped={false} />
      </mesh>
      {[-4.5, -3, -1.5, 0, 1.5, 3, 4.5].map((x, index) => (
        <mesh key={x} position={[x, -0.76, 4.02]}>
          <boxGeometry args={[0.5, 0.035, 0.025]} />
          <meshBasicMaterial color={index % 2 ? trimColor : overdrive ? "#ffad32" : "#ff3dae"} toneMapped={false} />
        </mesh>
      ))}
      {/* Expansion seams and bolts make the slab feel heavy */}
      {[-4.72, 4.72].map((x) =>
        [-3.72, 3.72].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.25, z]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 8]} />
            <meshStandardMaterial color="#535e6a" metalness={0.85} roughness={0.35} />
          </mesh>
        )),
      )}
    </group>
  );
}

function DistantCity({ neon }: { neon: number }) {
  const buildings = useRef<THREE.InstancedMesh>(null);
  const windowMaterial = useRef<THREE.PointsMaterial>(null);
  const count = 34;
  const { matrices, windowPositions, windowColors } = useMemo(() => {
    const random = seededRandom(701);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const positions: number[] = [];
    const colors: number[] = [];
    const matrices: THREE.Matrix4[] = [];
    for (let index = 0; index < count; index += 1) {
      const width = 0.8 + random() * 1.6;
      const depth = 0.8 + random() * 1.5;
      const height = 1.8 + random() * 5.5;
      const x = -24 + index * 1.45 + random() * 0.5;
      const z = -28 - random() * 16;
      dummy.position.set(x, height / 2 - 3.2, z);
      dummy.scale.set(width, height, depth);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      for (let floor = 0; floor < Math.floor(height / 0.55); floor += 1) {
        for (let column = 0; column < Math.floor(width / 0.34); column += 1) {
          if (random() > 0.38) continue;
          positions.push(x - width * 0.34 + column * 0.33, -3 + floor * 0.54, z + depth / 2 + 0.015);
          color.set(random() > 0.82 ? 0xff6cc7 : random() > 0.45 ? 0x71dfff : 0xffd28a);
          colors.push(color.r, color.g, color.b);
        }
      }
    }
    return { matrices, windowPositions: new Float32Array(positions), windowColors: new Float32Array(colors) };
  }, []);

  useLayoutEffect(() => {
    if (!buildings.current) return;
    matrices.forEach((matrix, index) => buildings.current?.setMatrixAt(index, matrix));
    buildings.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  useFrame((_, delta) => {
    if (windowMaterial.current) windowMaterial.current.opacity = damp(windowMaterial.current.opacity, 0.08 + neon * 0.75, 3, delta);
  });

  return (
    <group>
      <instancedMesh ref={buildings} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#101728" roughness={0.96} metalness={0.08} />
      </instancedMesh>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[windowPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[windowColors, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={windowMaterial} size={0.09} vertexColors transparent opacity={0.6} depthWrite={false} sizeAttenuation />
      </points>
    </group>
  );
}

function Scene({ state }: { state: SceneState }) {
  const lighting = useMemo(() => getTimeLighting(state.timeOfDay), [state.timeOfDay]);
  return (
    <>
      <LightingRig lighting={lighting} weather={state.weather} />
      {lighting.night > 0.45 && (
        <Stars radius={75} depth={28} count={1100} factor={2.2} saturation={0.15} fade speed={0.25} />
      )}
      <DistantCity neon={lighting.neon} />
      <Foundation neon={lighting.neon} overdrive={state.overdrive} />
      <CoderBunker neon={lighting.neon} interior={lighting.interior} overdrive={state.overdrive} timeOfDay={state.timeOfDay} />
      <SaigonRooftop neon={lighting.neon} interior={lighting.interior} weather={state.weather} overdrive={state.overdrive} />
      <WeatherSystem weather={state.weather} />
      <CameraRig preset={state.cameraPreset} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.72} luminanceThreshold={1.05} luminanceSmoothing={0.28} mipmapBlur />
        <Vignette eskil={false} offset={0.18} darkness={0.68} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

export default function SceneCanvas({ state }: { state: SceneState }) {
  return (
    <Canvas
      className="touch-none"
      dpr={[1, 1.5]}
      shadows
      camera={{ position: [...CAMERA_POSES.overview.position], fov: 38, near: 0.1, far: 180 }}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        // Tone mapping is applied once by the post-processing pass.
        gl.toneMapping = THREE.NoToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
    >
      <Suspense fallback={null}>
        <Scene state={state} />
      </Suspense>
    </Canvas>
  );
}
