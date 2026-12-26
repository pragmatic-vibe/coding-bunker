"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WeatherMode } from "@/core/types";
import { damp, seededRandom } from "@/lib/utils";
import { Cable, NeonStroke, Strut } from "./primitives";

type Vec3 = [number, number, number];

interface RooftopProps {
  neon: number;
  interior: number;
  weather: WeatherMode;
  overdrive: boolean;
}

const GLYPHS: Record<string, Array<[number, number, number, number]>> = {
  S: [[0.9, 1, 0.15, 1], [0.15, 1, 0, 0.82], [0, 0.82, 0.12, 0.56], [0.12, 0.56, 0.82, 0.48], [0.82, 0.48, 0.95, 0.25], [0.95, 0.25, 0.82, 0], [0.82, 0, 0.08, 0]],
  A: [[0, 0, 0.46, 1], [0.46, 1, 0.94, 0], [0.2, 0.42, 0.74, 0.42]],
  I: [[0.5, 1, 0.5, 0], [0.18, 1, 0.82, 1], [0.18, 0, 0.82, 0]],
  G: [[0.92, 0.84, 0.7, 1], [0.7, 1, 0.15, 0.94], [0.15, 0.94, 0, 0.65], [0, 0.65, 0, 0.2], [0, 0.2, 0.18, 0], [0.18, 0, 0.86, 0.08], [0.86, 0.08, 0.9, 0.46], [0.9, 0.46, 0.54, 0.46]],
  O: [[0.5, 1, 0.12, 0.86], [0.12, 0.86, 0, 0.52], [0, 0.52, 0.05, 0.15], [0.05, 0.15, 0.45, 0], [0.45, 0, 0.84, 0.12], [0.84, 0.12, 0.94, 0.5], [0.94, 0.5, 0.84, 0.87], [0.84, 0.87, 0.5, 1]],
  N: [[0, 0, 0, 1], [0, 1, 0.94, 0], [0.94, 0, 0.94, 1]],
};

function NeonSign({ neon, overdrive }: { neon: number; overdrive: boolean }) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const color = overdrive ? "#ff2b46" : "#ff3eb5";
  const alternate = overdrive ? "#ffb234" : "#4df7ff";
  const letters = ["S", "A", "I", "G", "O", "N"];

  useEffect(() => {
    group.current?.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (!material.isMeshStandardMaterial || !material.emissive) return;
      if (mesh.userData.alternate === undefined) {
        mesh.userData.alternate = material.emissive.getHex() === 0x4df7ff;
      }
      const isAlternate = Boolean(mesh.userData.alternate);
      const target = isAlternate ? alternate : color;
      material.color.set(target);
      material.emissive.set(target);
      material.emissiveIntensity = 0.08 + neon * 3.6;
    });
  }, [neon, color, alternate]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const phase = time % (overdrive ? 3.2 : 8.5);
    const blink = overdrive
      ? Math.sin(time * 13) > -0.72
      : !((phase > 6.82 && phase < 6.9) || (phase > 7.02 && phase < 7.08));
    if (group.current) group.current.visible = blink || neon < 0.2;
    if (light.current) light.current.intensity = neon * (blink ? 7.5 : 0.3);
  });

  return (
    <group position={[2.55, 3.52, -3.55]}>
      <mesh castShadow>
        <boxGeometry args={[4.55, 1.45, 0.14]} />
        <meshStandardMaterial color="#090c15" metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0, -0.085]}>
        <boxGeometry args={[4.72, 1.58, 0.05]} />
        <meshStandardMaterial color="#252b37" metalness={0.85} roughness={0.28} />
      </mesh>
      <group ref={group} position={[-1.87, -0.44, 0.105]}>
        {letters.map((letter, letterIndex) => {
          const baseX = letterIndex * 0.64 + (letterIndex > 2 ? 0.28 : 0);
          return (
            <group key={`${letter}-${letterIndex}`} position={[baseX, 0, 0]}>
              {GLYPHS[letter]?.map((stroke, index) => (
                <NeonStroke
                  key={index}
                  start={[stroke[0] * 0.52, stroke[1] * 0.82, 0]}
                  end={[stroke[2] * 0.52, stroke[3] * 0.82, 0]}
                  color={letterIndex % 3 === 1 ? alternate : color}
                  intensity={3.5}
                  radius={0.026}
                />
              ))}
              {(letterIndex === 1 || letterIndex === 4) && (
                <NeonStroke start={[0.37, 0.96, 0]} end={[0.2, 1.14, 0]} color={alternate} intensity={3.5} radius={0.025} />
              )}
            </group>
          );
        })}
        {/* Cybernetic frame */}
        <NeonStroke start={[-0.18, -0.18, -0.01]} end={[4.05, -0.18, -0.01]} color={alternate} intensity={2.5} radius={0.014} />
        <NeonStroke start={[-0.18, 1.25, -0.01]} end={[4.05, 1.25, -0.01]} color={alternate} intensity={2.5} radius={0.014} />
        <NeonStroke start={[-0.18, -0.18, -0.01]} end={[-0.18, 1.25, -0.01]} color={alternate} intensity={2.5} radius={0.014} />
        <NeonStroke start={[4.05, -0.18, -0.01]} end={[4.05, 1.25, -0.01]} color={alternate} intensity={2.5} radius={0.014} />
      </group>
      <pointLight ref={light} position={[0, 0, 1.1]} color={color} intensity={2} distance={6.5} decay={2} />
      <Strut start={[-1.8, -0.75, -0.1]} end={[-1.8, -3.45, -0.1]} radius={0.065} color="#242b35" />
      <Strut start={[1.8, -0.75, -0.1]} end={[1.8, -3.45, -0.1]} radius={0.065} color="#242b35" />
    </group>
  );
}

function WaterTank() {
  return (
    <group position={[3.7, 0.05, -1.55]}>
      {[[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].map(([x, z]) => (
        <Strut key={`${x}-${z}`} start={[x, 0, z]} end={[x * 0.82, 1.12, z * 0.82]} radius={0.055} color="#343b43" />
      ))}
      <Strut start={[-0.52, 0.15, -0.52]} end={[0.46, 0.95, -0.46]} radius={0.025} color="#454c52" />
      <Strut start={[0.52, 0.15, -0.52]} end={[-0.46, 0.95, -0.46]} radius={0.025} color="#454c52" />
      <mesh position={[0, 1.13, 0]} castShadow>
        <boxGeometry args={[1.35, 0.09, 1.35]} />
        <meshStandardMaterial color="#343c43" metalness={0.72} roughness={0.44} />
      </mesh>
      <mesh position={[0, 1.94, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.64, 1.55, 32]} />
        <meshStandardMaterial color="#8d9ba4" metalness={0.9} roughness={0.3} />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => (
        <mesh key={index} position={[0, 1.23 + index * 0.108, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.644, 0.014, 5, 32]} />
          <meshStandardMaterial color={index % 3 === 0 ? "#6f7e88" : "#a2afb7"} metalness={0.92} roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[0, 2.8, 0]} castShadow>
        <coneGeometry args={[0.68, 0.28, 32]} />
        <meshStandardMaterial color="#7d8c96" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.96, 0]}>
        <cylinderGeometry args={[0.11, 0.13, 0.12, 16]} />
        <meshStandardMaterial color="#525f69" metalness={0.85} roughness={0.35} />
      </mesh>
      <Cable points={[[0.5, 1.35, 0.2], [0.77, 1.05, 0.25], [0.8, 0.55, 0.3], [0.95, 0.08, 0.5], [1.25, 0.04, 0.7]]} radius={0.04} color="#5e676c" />
      <mesh position={[-0.24, 2.05, 0.59]} rotation={[0, 0, 0.08]}>
        <boxGeometry args={[0.22, 0.36, 0.015]} />
        <meshStandardMaterial color="#47778a" roughness={0.76} />
      </mesh>
    </group>
  );
}

function AirConditioner({ overdrive }: { overdrive: boolean }) {
  const fan = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (fan.current) fan.current.rotation.z -= delta * (overdrive ? 13 : 4.5);
  });
  return (
    <group position={[0.92, 1.58, -3.48]}>
      <mesh castShadow>
        <boxGeometry args={[1.32, 0.88, 0.56]} />
        <meshStandardMaterial color="#737b7b" metalness={0.58} roughness={0.68} />
      </mesh>
      <mesh position={[0.28, 0, 0.295]}>
        <circleGeometry args={[0.34, 32]} />
        <meshStandardMaterial color="#252c2e" metalness={0.55} roughness={0.55} />
      </mesh>
      {[0.14, 0.23, 0.33].map((radius) => (
        <mesh key={radius} position={[0.28, 0, 0.325]}>
          <torusGeometry args={[radius, 0.012, 6, 32]} />
          <meshStandardMaterial color="#9ba19b" metalness={0.72} roughness={0.5} />
        </mesh>
      ))}
      <group ref={fan} position={[0.28, 0, 0.315]}>
        {[0, 1, 2, 3, 4].map((index) => (
          <group key={index} rotation={[0, 0, (index / 5) * Math.PI * 2]}>
            <mesh position={[0.06, 0.14, 0]} rotation={[0, 0, -0.35]}>
              <boxGeometry args={[0.1, 0.27, 0.025]} />
              <meshStandardMaterial color="#596468" metalness={0.7} roughness={0.38} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0, 0.025]}>
          <sphereGeometry args={[0.065, 12, 8]} />
          <meshStandardMaterial color="#a0a7a4" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
      {[-0.48, -0.38, -0.28, -0.18, -0.08].map((x) => (
        <mesh key={x} position={[x, 0, 0.295]}>
          <boxGeometry args={[0.035, 0.62, 0.025]} />
          <meshStandardMaterial color="#454e50" metalness={0.62} roughness={0.55} />
        </mesh>
      ))}
      {/* Rust streaks */}
      {[[-0.54, 0.26, 0.13], [-0.2, -0.32, 0.18], [0.54, 0.23, 0.11]].map(([x, y, h], index) => (
        <mesh key={index} position={[x, y, 0.286]}>
          <boxGeometry args={[0.045, h, 0.012]} />
          <meshStandardMaterial color="#82462f" roughness={1} />
        </mesh>
      ))}
      <Strut start={[-0.45, -0.44, 0]} end={[-0.45, -0.72, -0.15]} radius={0.04} color="#343b40" />
      <Strut start={[0.45, -0.44, 0]} end={[0.45, -0.72, -0.15]} radius={0.04} color="#343b40" />
    </group>
  );
}

function Awning({ weather }: { weather: WeatherMode }) {
  const drips = useRef<THREE.InstancedMesh>(null);
  const raining = weather === "rain" || weather === "storm";
  const drops = useMemo(() => {
    const random = seededRandom(82);
    return Array.from({ length: 28 }, (_, index) => ({
      x: -1.45 + (index / 27) * 2.9,
      phase: random(),
      speed: 0.65 + random() * 0.5,
    }));
  }, []);
  useFrame(({ clock }) => {
    if (!drips.current) return;
    drips.current.visible = raining;
    if (!raining) return;
    const dummy = new THREE.Object3D();
    drops.forEach((drop, index) => {
      const progress = (clock.elapsedTime * drop.speed + drop.phase) % 1;
      dummy.position.set(drop.x, -progress * 1.25, 0.72);
      dummy.scale.set(1, 0.5 + progress, 1);
      dummy.updateMatrix();
      drips.current?.setMatrixAt(index, dummy.matrix);
    });
    drips.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[2.35, 2.43, -3.05]} rotation={[-0.14, 0, 0]}>
      {Array.from({ length: 13 }, (_, index) => (
        <mesh key={index} position={[-1.56 + index * 0.26, index % 2 ? 0.025 : 0, 0]} castShadow>
          <boxGeometry args={[0.255, 0.055, 1.42]} />
          <meshStandardMaterial color={index % 4 === 0 ? "#70452f" : index % 2 ? "#596065" : "#687075"} metalness={0.72} roughness={0.62} />
        </mesh>
      ))}
      <Strut start={[-1.5, -0.1, -0.55]} end={[-1.5, -0.62, 0.58]} radius={0.035} color="#3c4247" />
      <Strut start={[1.5, -0.1, -0.55]} end={[1.5, -0.62, 0.58]} radius={0.035} color="#3c4247" />
      <instancedMesh ref={drips} args={[undefined, undefined, drops.length]} frustumCulled={false}>
        <boxGeometry args={[0.009, 0.13, 0.009]} />
        <meshBasicMaterial color="#9fdcff" transparent opacity={0.5} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

function TropicalPlant({ position, banana = false }: { position: Vec3; banana?: boolean }) {
  const leaves = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (leaves.current) leaves.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + position[0]) * 0.018;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.26, 0.54, 12]} />
        <meshStandardMaterial color="#626664" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.285, 0.285, 0.035, 12]} />
        <meshStandardMaterial color="#211c16" roughness={1} />
      </mesh>
      <group ref={leaves} position={[0, 0.53, 0]}>
        {Array.from({ length: banana ? 7 : 9 }, (_, index) => {
          const angle = (index / (banana ? 7 : 9)) * Math.PI * 2;
          const height = banana ? 0.75 + (index % 3) * 0.16 : 0.4 + (index % 3) * 0.09;
          const length = banana ? 0.72 : 0.43;
          return (
            <group key={index} rotation={[0, angle, 0]}>
              <Strut start={[0, 0, 0]} end={[0.12, height, 0.08]} radius={0.018} color="#315b3c" />
              <mesh
                position={[0.16, height, 0.1]}
                rotation={[banana ? -0.45 : -0.2, 0, -0.5 + (index % 2) * 0.3]}
                scale={banana ? [0.18, length, 0.035] : [0.26, length, 0.055]}
                castShadow
              >
                <sphereGeometry args={[1, 9, 7]} />
                <meshStandardMaterial color={index % 3 === 0 ? "#3d8a57" : index % 2 ? "#276b45" : "#4a9b5d"} roughness={0.82} flatShading side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function WetTiles({ weather }: { weather: WeatherMode }) {
  const tiles = useRef<THREE.InstancedMesh>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  const columns = 6;
  const rows = 11;
  const count = columns * rows;
  useLayoutEffect(() => {
    if (!tiles.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const random = seededRandom(92);
    let index = 0;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        dummy.position.set(1.14 + column * 0.62, 0.045, -3.25 + row * 0.62);
        dummy.updateMatrix();
        tiles.current.setMatrixAt(index, dummy.matrix);
        const lightness = 0.19 + random() * 0.045;
        color.setHSL(0.56, 0.12, lightness);
        tiles.current.setColorAt(index, color);
        index += 1;
      }
    }
    tiles.current.instanceMatrix.needsUpdate = true;
    if (tiles.current.instanceColor) tiles.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame((_, delta) => {
    if (!material.current) return;
    const wet = weather === "rain" || weather === "storm";
    material.current.roughness = damp(material.current.roughness, wet ? 0.1 : weather === "fog" ? 0.3 : 0.64, 2.5, delta);
    material.current.clearcoat = damp(material.current.clearcoat, wet ? 0.92 : 0.08, 2.5, delta);
  });
  return (
    <instancedMesh ref={tiles} args={[undefined, undefined, count]} receiveShadow>
      <boxGeometry args={[0.595, 0.075, 0.595]} />
      <meshPhysicalMaterial ref={material} roughness={0.6} metalness={0.38} clearcoat={0.1} clearcoatRoughness={0.08} />
    </instancedMesh>
  );
}

function Railings() {
  return (
    <group>
      {[-3.4, -2.15, -0.9, 0.35, 1.6, 2.85, 3.65].map((z) => (
        <Strut key={z} start={[4.78, 0.05, z]} end={[4.78, 0.85, z]} radius={0.028} color="#333d49" />
      ))}
      <Strut start={[4.78, 0.85, -3.5]} end={[4.78, 0.85, 3.7]} radius={0.035} color="#465463" />
      <Strut start={[4.78, 0.43, -3.5]} end={[4.78, 0.43, 3.7]} radius={0.018} color="#303b47" />
      {[1.05, 2.3, 3.55, 4.75].map((x) => (
        <Strut key={x} start={[x, 0.05, 3.72]} end={[x, 0.85, 3.72]} radius={0.028} color="#333d49" />
      ))}
      <Strut start={[0.95, 0.85, 3.72]} end={[4.78, 0.85, 3.72]} radius={0.035} color="#465463" />
      <Strut start={[0.95, 0.43, 3.72]} end={[4.78, 0.43, 3.72]} radius={0.018} color="#303b47" />
    </group>
  );
}

const UTILITY_CABLES: Vec3[][] = [
  [[-4.5, 3.3, -3.6], [-2.2, 3.05, -3.5], [0.2, 3.18, -3.45], [2.4, 3.02, -3.4], [4.75, 3.28, -3.35]],
  [[-4.45, 3.42, -3.5], [-2.1, 3.17, -3.42], [0.25, 3.3, -3.35], [2.5, 3.14, -3.3], [4.72, 3.4, -3.24]],
  [[-4.4, 3.53, -3.4], [-2.05, 3.27, -3.34], [0.35, 3.39, -3.26], [2.6, 3.25, -3.2], [4.68, 3.51, -3.12]],
  [[4.62, 3.5, -3.4], [4.55, 3.16, -1.7], [4.62, 3.24, 0.1], [4.55, 3.02, 1.9], [4.7, 3.2, 3.55]],
  [[4.5, 3.62, -3.35], [4.43, 3.28, -1.65], [4.5, 3.36, 0.15], [4.44, 3.14, 1.95], [4.58, 3.32, 3.5]],
  [[0.8, 0.12, -3.4], [1.15, 0.32, -3.28], [1.7, 0.18, -3.22], [2.2, 0.28, -3.15], [2.7, 0.14, -3.05]],
];

export function SaigonRooftop({ neon, weather, overdrive }: RooftopProps) {
  return (
    <group>
      <WetTiles weather={weather} />
      <Railings />
      <WaterTank />
      <AirConditioner overdrive={overdrive} />
      <Awning weather={weather} />
      <NeonSign neon={neon} overdrive={overdrive} />
      <TropicalPlant position={[4.05, 0.08, 2.7]} />
      <TropicalPlant position={[1.28, 0.08, 2.72]} banana />
      <TropicalPlant position={[4.12, 0.08, 0.82]} />
      {UTILITY_CABLES.map((points, index) => (
        <Cable key={index} points={points} radius={index < 3 ? 0.023 : 0.019} color={index % 2 ? "#11151d" : "#242933"} />
      ))}
      {/* Rooftop door frame and threshold */}
      <mesh position={[0.66, 1.15, -3.61]} castShadow>
        <boxGeometry args={[0.12, 2.3, 0.16]} />
        <meshStandardMaterial color="#313944" metalness={0.6} roughness={0.52} />
      </mesh>
      <mesh position={[0.7, 0.075, -3.1]}>
        <boxGeometry args={[0.38, 0.11, 1.15]} />
        <meshStandardMaterial color="#444d56" roughness={0.75} />
      </mesh>
      {/* Small amber utility light */}
      <mesh position={[4.62, 1.65, 2.95]}>
        <boxGeometry args={[0.12, 0.28, 0.16]} />
        <meshStandardMaterial color="#ffb34f" emissive={overdrive ? "#ff3147" : "#ff9e3d"} emissiveIntensity={0.2 + neon * 2.2} toneMapped={false} />
      </mesh>
      <pointLight position={[4.35, 1.55, 2.85]} color={overdrive ? "#ff3147" : "#ff9e3d"} intensity={neon * 2.4} distance={4.2} decay={1.7} />
    </group>
  );
}
