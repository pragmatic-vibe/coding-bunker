"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { damp, seededRandom } from "@/lib/utils";
import { Cable, createCurvedPlane, Strut } from "./primitives";

type Vec3 = [number, number, number];

interface BunkerProps {
  neon: number;
  interior: number;
  overdrive: boolean;
  timeOfDay: number;
}

function drawScreen(
  canvas: HTMLCanvasElement,
  variant: "terminal" | "dashboard",
  tick: number,
  overdrive: boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  const accent = overdrive ? "#ff425d" : variant === "terminal" ? "#51f6c7" : "#5de8ff";
  context.fillStyle = overdrive ? "#12060b" : "#061019";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#0c1d29";
  context.fillRect(0, 0, width, 28);
  context.fillStyle = accent;
  context.font = "bold 11px monospace";
  context.fillText(
    overdrive ? "ROOT ACCESS // OVERDRIVE" : variant === "terminal" ? "sg-lab ~/deployment" : "INFRA // LIVE METRICS",
    15,
    18,
  );
  context.fillStyle = overdrive ? "#ffb342" : "#ff5dbb";
  context.fillRect(width - 62, 10, 44, 7);

  if (variant === "terminal") {
    const lines = [
      "$ pnpm ship --edge sg-01",
      "✓ compiling neon-runtime",
      "✓ optimizing 42 modules",
      "→ syncing rooftop.service",
      "const city = await saigon.wake()",
      "if (rain) bunker.cozy()",
      "✓ deployed in 1.28s",
      "$ git status --alive",
      "  on branch main // chill",
      "  everything up-to-date",
      "$ _",
    ];
    lines.forEach((line, index) => {
      const y = 49 + index * 18;
      context.fillStyle = index % 3 === 0 ? accent : index % 3 === 1 ? "#b7c9d9" : "#718da3";
      context.font = "12px monospace";
      context.fillText(line, 17, y);
      if ((tick + index) % 8 === 0) {
        context.fillStyle = accent;
        context.fillRect(13, y + 4, 165 + ((index * 37) % 130), 1);
      }
    });
  } else {
    const labels = ["CPU", "NET", "GPU", "MEM"];
    labels.forEach((label, index) => {
      const x = 18 + (index % 2) * 244;
      const y = 47 + Math.floor(index / 2) * 82;
      context.fillStyle = "#7592a8";
      context.font = "10px monospace";
      context.fillText(label, x, y);
      context.fillStyle = accent;
      context.font = "bold 22px monospace";
      context.fillText(`${42 + ((tick * (index + 2)) % 49)}%`, x, y + 25);
      for (let bar = 0; bar < 14; bar += 1) {
        const value = 8 + ((Math.sin(tick * 0.7 + bar * 0.8 + index) + 1) * 15);
        context.fillStyle = bar > 10 && overdrive ? "#ff425d" : bar % 3 === 0 ? accent : "#234556";
        context.fillRect(x + bar * 14, y + 55 - value, 10, value);
      }
    });
  }
  if (overdrive && tick % 5 === 0) {
    context.fillStyle = "rgba(255,40,80,.28)";
    context.fillRect(0, 60 + ((tick * 37) % 140), width, 7);
    context.fillRect(70, 30, 4, height - 30);
  }
  context.fillStyle = "rgba(255,255,255,.025)";
  for (let y = 0; y < height; y += 4) context.fillRect(0, y, width, 1);
}

function Monitor({
  position,
  rotation,
  variant,
  interior,
  overdrive,
}: {
  position: Vec3;
  rotation: Vec3;
  variant: "terminal" | "dashboard";
  interior: number;
  overdrive: boolean;
}) {
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const lastTick = useRef(-1);
  const geometry = useMemo(() => createCurvedPlane(1.82, 0.94, 0.12), []);
  const { canvas, texture } = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 512;
    element.height = 256;
    drawScreen(element, variant, 0, overdrive);
    const map = new THREE.CanvasTexture(element);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { canvas: element, texture: map };
    // The canvas texture is intentionally created once per monitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const tick = Math.floor(time * (overdrive ? 12 : 3));
    if (tick !== lastTick.current) {
      drawScreen(canvas, variant, tick, overdrive);
      texture.needsUpdate = true;
      lastTick.current = tick;
    }
    if (material.current) {
      const glitch = overdrive && Math.sin(time * 39) > 0.88 ? 1.8 : 0;
      material.current.emissiveIntensity = damp(
        material.current.emissiveIntensity,
        0.55 + interior * 0.9 + glitch,
        8,
        delta,
      );
    }
    if (group.current) {
      group.current.position.x = position[0] + (overdrive && tick % 17 === 0 ? Math.sin(time * 90) * 0.015 : 0);
    }
  });

  return (
    <group ref={group} position={position} rotation={rotation}>
      <mesh geometry={geometry} position={[0, 0, -0.045]} scale={[1.055, 1.09, 1]} castShadow>
        <meshStandardMaterial color="#080b11" metalness={0.8} roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          ref={material}
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={1.2}
          roughness={0.32}
          metalness={0.05}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -0.58, -0.05]} castShadow>
        <boxGeometry args={[0.1, 0.28, 0.1]} />
        <meshStandardMaterial color="#161b24" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.7, 0]} castShadow>
        <boxGeometry args={[0.7, 0.045, 0.42]} />
        <meshStandardMaterial color="#111720" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0.67, 0.37, 0.045]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshBasicMaterial color={overdrive ? "#ff334f" : "#54ffba"} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Keyboard() {
  const keys = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!keys.current) return;
    const dummy = new THREE.Object3D();
    const random = seededRandom(27);
    const color = new THREE.Color();
    let index = 0;
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 12; column += 1) {
        dummy.position.set((column - 5.5) * 0.105, 0, (row - 1.5) * 0.105);
        dummy.updateMatrix();
        keys.current.setMatrixAt(index, dummy.matrix);
        color.setHSL(0.48 + random() * 0.35, 0.85, 0.58);
        keys.current.setColorAt(index, color);
        index += 1;
      }
    }
    keys.current.instanceMatrix.needsUpdate = true;
    if (keys.current.instanceColor) keys.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group position={[-1.2, 1.34, -1.72]} rotation={[0, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.42, 0.055, 0.54]} />
        <meshStandardMaterial color="#10151e" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[0, -0.012, 0]}>
        <boxGeometry args={[1.32, 0.025, 0.46]} />
        <meshStandardMaterial color="#22b9cf" emissive="#22d9ff" emissiveIntensity={0.65} toneMapped={false} />
      </mesh>
      <instancedMesh ref={keys} args={[undefined, undefined, 48]} position={[0, 0.045, 0]}>
        <boxGeometry args={[0.086, 0.035, 0.082]} />
        <meshStandardMaterial roughness={0.38} metalness={0.25} />
      </instancedMesh>
    </group>
  );
}

function Coffee() {
  const points = useRef<THREE.Points>(null);
  const count = 22;
  const seeds = useMemo(() => {
    const random = seededRandom(61);
    return Array.from({ length: count }, () => [random(), random(), random()] as const);
  }, []);
  const positions = useMemo(() => new Float32Array(count * 3), []);
  useFrame(({ clock }) => {
    if (!points.current) return;
    const attribute = points.current.geometry.attributes.position as THREE.BufferAttribute;
    seeds.forEach(([a, b, c], index) => {
      const life = (clock.elapsedTime * (0.12 + b * 0.07) + a) % 1;
      attribute.setXYZ(index, Math.sin(life * 8 + c * 5) * 0.045, life * 0.65, Math.cos(life * 6 + a * 4) * 0.04);
    });
    attribute.needsUpdate = true;
  });
  return (
    <group position={[-2.25, 1.42, -1.75]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.12, 0.1, 0.25, 16]} />
        <meshStandardMaterial color="#d6d1c6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.102, 0.102, 0.01, 16]} />
        <meshStandardMaterial color="#24120b" roughness={0.25} />
      </mesh>
      <mesh position={[0.13, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.075, 0.025, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#d6d1c6" />
      </mesh>
      <points ref={points} position={[0, 0.16, 0]} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#d9f4ff" size={0.045} transparent opacity={0.32} depthWrite={false} sizeAttenuation />
      </points>
    </group>
  );
}

function Coder() {
  const body = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.007;
  });
  return (
    <group position={[-1.15, 0, -0.93]}>
      {/* Ergonomic chair */}
      <mesh position={[0, 0.7, 0.17]} castShadow>
        <boxGeometry args={[0.7, 0.14, 0.66]} />
        <meshStandardMaterial color="#141923" roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.15, 0.43]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.67, 0.85, 0.12]} />
        <meshStandardMaterial color="#111722" roughness={0.76} />
      </mesh>
      <mesh position={[0, 1.19, 0.355]}>
        <boxGeometry args={[0.4, 0.42, 0.035]} />
        <meshStandardMaterial color="#263345" roughness={0.95} />
      </mesh>
      <Strut start={[0, 0.12, 0.17]} end={[0, 0.68, 0.17]} radius={0.055} color="#69717e" />
      {[0, 1, 2, 3, 4].map((index) => {
        const angle = (index / 5) * Math.PI * 2;
        return (
          <group key={index}>
            <Strut start={[0, 0.15, 0.17]} end={[Math.sin(angle) * 0.45, 0.09, 0.17 + Math.cos(angle) * 0.45]} radius={0.025} />
            <mesh position={[Math.sin(angle) * 0.45, 0.065, 0.17 + Math.cos(angle) * 0.45]} castShadow>
              <sphereGeometry args={[0.055, 8, 6]} />
              <meshStandardMaterial color="#0a0d12" />
            </mesh>
          </group>
        );
      })}
      <group ref={body}>
        {/* Hoodie torso and relaxed hood */}
        <mesh position={[0, 1.12, 0.02]} scale={[0.38, 0.47, 0.28]} castShadow>
          <sphereGeometry args={[1, 12, 9]} />
          <meshStandardMaterial color="#202a3a" roughness={0.98} flatShading />
        </mesh>
        <mesh position={[0, 1.66, -0.02]} scale={[0.29, 0.31, 0.28]} castShadow>
          <sphereGeometry args={[1, 12, 9]} />
          <meshStandardMaterial color="#182233" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 1.62, -0.19]} scale={[0.2, 0.22, 0.16]} castShadow>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#b9785e" roughness={0.88} flatShading />
        </mesh>
        {/* Headphones */}
        <mesh position={[0, 1.73, -0.015]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.265, 0.035, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#090d14" metalness={0.55} roughness={0.38} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.275, 1.64, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.105, 0.105, 0.075, 12]} />
            <meshStandardMaterial color="#0b111b" metalness={0.6} roughness={0.32} />
          </mesh>
        ))}
        {/* Arms resting on the mechanical keyboard */}
        <Strut start={[-0.27, 1.32, -0.04]} end={[-0.34, 1.08, -0.42]} radius={0.105} color="#202a3a" />
        <Strut start={[-0.34, 1.08, -0.42]} end={[-0.3, 1.31, -0.75]} radius={0.085} color="#202a3a" />
        <Strut start={[0.27, 1.32, -0.04]} end={[0.34, 1.08, -0.42]} radius={0.105} color="#202a3a" />
        <Strut start={[0.34, 1.08, -0.42]} end={[0.3, 1.31, -0.75]} radius={0.085} color="#202a3a" />
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.3, 1.32, -0.75]} scale={[0.11, 0.055, 0.15]} castShadow>
            <sphereGeometry args={[1, 10, 7]} />
            <meshStandardMaterial color="#b9785e" roughness={0.9} />
          </mesh>
        ))}
        {/* Seated legs */}
        <Strut start={[-0.18, 0.78, -0.05]} end={[-0.19, 0.48, -0.45]} radius={0.13} color="#141c2b" />
        <Strut start={[0.18, 0.78, -0.05]} end={[0.19, 0.48, -0.45]} radius={0.13} color="#141c2b" />
        <Strut start={[-0.19, 0.48, -0.45]} end={[-0.2, 0.12, -0.48]} radius={0.105} color="#141c2b" />
        <Strut start={[0.19, 0.48, -0.45]} end={[0.2, 0.12, -0.48]} radius={0.105} color="#141c2b" />
      </group>
    </group>
  );
}

function ServerRack({ overdrive, neon }: { overdrive: boolean; neon: number }) {
  const leds = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const count = 24;
  useLayoutEffect(() => {
    if (!leds.current) return;
    const dummy = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const unit = Math.floor(index / 4);
      dummy.position.set(0.34 + (index % 4) * 0.075, 0.3 + unit * 0.31, 0.405);
      dummy.updateMatrix();
      leds.current.setMatrixAt(index, dummy.matrix);
    }
    leds.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }, delta) => {
    if (!leds.current) return;
    const time = clock.elapsedTime * (overdrive ? 8 : 2.2);
    const color = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      const active = Math.sin(time + index * 2.17) > (overdrive ? -0.45 : 0.05);
      const hue = overdrive ? (index % 3 === 0 ? 0.1 : 0.985) : index % 3 === 0 ? 0.1 : index % 2 ? 0.48 : 0.37;
      color.setHSL(hue, 1, active ? 0.58 : 0.045);
      if (active) color.multiplyScalar(2.2);
      leds.current.setColorAt(index, color);
    }
    if (leds.current.instanceColor) leds.current.instanceColor.needsUpdate = true;
    if (glow.current) glow.current.intensity = damp(glow.current.intensity, neon * (overdrive ? 4.2 : 2.1), 5, delta);
  });
  return (
    <group position={[-3.7, 0.03, -2.95]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[1.15, 2.2, 0.85]} />
        <meshStandardMaterial color="#0c1119" metalness={0.82} roughness={0.35} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((unit) => (
        <group key={unit} position={[0, 0.3 + unit * 0.31, 0.435]}>
          <mesh castShadow>
            <boxGeometry args={[0.98, 0.25, 0.035]} />
            <meshStandardMaterial color={unit % 2 ? "#182231" : "#131c29"} metalness={0.72} roughness={0.42} />
          </mesh>
          {[-0.25, -0.17, -0.09].map((x) => (
            <mesh key={x} position={[x, 0, 0.025]}>
              <boxGeometry args={[0.045, 0.11, 0.012]} />
              <meshStandardMaterial color="#34465c" />
            </mesh>
          ))}
          <mesh position={[-0.36, 0, 0.025]}>
            <boxGeometry args={[0.13, 0.035, 0.012]} />
            <meshBasicMaterial color={overdrive ? "#ff3b52" : "#2ee7ff"} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={leds} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.035, 0.035, 0.025]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <pointLight ref={glow} position={[0, 1.1, 0.9]} color={overdrive ? "#ff284b" : "#26dfff"} intensity={0.5} distance={3.2} />
      <Cable points={[[-0.4, 0.2, -0.2], [-0.6, 0.08, 0.1], [-0.55, 0.04, 0.7], [0.15, 0.035, 1.15], [0.65, 0.04, 1.05]]} radius={0.035} />
      <Cable points={[[0.3, 2.1, -0.3], [0.55, 2.35, -0.5], [0.5, 2.6, -0.65], [0.7, 2.8, -0.8]]} radius={0.027} />
    </group>
  );
}

function EdisonBulb({ position, interior }: { position: Vec3; interior: number }) {
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (material.current) material.current.emissiveIntensity = damp(material.current.emissiveIntensity, 0.15 + interior * 3.4, 4, delta);
    if (light.current) light.current.intensity = damp(light.current.intensity, interior * 5.2, 4, delta);
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
        <meshStandardMaterial color="#12151a" />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.065, 0.08, 0.14, 10]} />
        <meshStandardMaterial color="#493b2a" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.19, 0]} scale={[0.85, 1.2, 0.85]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial ref={material} color="#ffb75d" emissive="#ff9e42" emissiveIntensity={2} transparent opacity={0.88} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, -0.23, 0]} color="#ffad62" intensity={1} distance={4.6} decay={2} />
    </group>
  );
}

function RetroClock({ timeOfDay }: { timeOfDay: number }) {
  const hour = -((timeOfDay % 12) / 12) * Math.PI * 2;
  const minute = -((timeOfDay % 1) * Math.PI * 2);
  return (
    <group position={[-2.4, 2.85, -3.7]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.075, 32]} />
        <meshStandardMaterial color="#151a22" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <circleGeometry args={[0.275, 32]} />
        <meshStandardMaterial color="#d5d1bd" roughness={0.7} />
      </mesh>
      {Array.from({ length: 12 }, (_, index) => (
        <mesh key={index} position={[Math.sin((index / 12) * Math.PI * 2) * 0.235, Math.cos((index / 12) * Math.PI * 2) * 0.235, 0.052]} rotation={[0, 0, -(index / 12) * Math.PI * 2]}>
          <boxGeometry args={[0.014, 0.045, 0.008]} />
          <meshBasicMaterial color="#2b3035" />
        </mesh>
      ))}
      <group rotation={[0, 0, hour]} position={[0, 0, 0.06]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.025, 0.18, 0.012]} />
          <meshBasicMaterial color="#182028" />
        </mesh>
      </group>
      <group rotation={[0, 0, minute]} position={[0, 0, 0.065]}>
        <mesh position={[0, 0.105, 0]}>
          <boxGeometry args={[0.017, 0.23, 0.01]} />
          <meshBasicMaterial color="#d34e65" />
        </mesh>
      </group>
    </group>
  );
}

export function CoderBunker({ neon, interior, overdrive, timeOfDay }: BunkerProps) {
  const books = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!books.current) return;
    const dummy = new THREE.Object3D();
    const random = seededRandom(17);
    const color = new THREE.Color();
    for (let index = 0; index < 15; index += 1) {
      const height = 0.24 + random() * 0.16;
      dummy.position.set(-3.1 + index * 0.105, 2.03 + height / 2, -3.48);
      dummy.scale.set(0.8 + random() * 0.35, height / 0.32, 1);
      dummy.rotation.z = index === 13 ? -0.22 : 0;
      dummy.updateMatrix();
      books.current.setMatrixAt(index, dummy.matrix);
      color.setHSL(random(), 0.28 + random() * 0.25, 0.22 + random() * 0.24);
      books.current.setColorAt(index, color);
    }
    books.current.instanceMatrix.needsUpdate = true;
    if (books.current.instanceColor) books.current.instanceColor.needsUpdate = true;
  }, []);

  return (
    <group>
      {/* Cutaway concrete shell */}
      <mesh position={[-2.15, 1.65, -3.85]} castShadow receiveShadow>
        <boxGeometry args={[5.7, 3.3, 0.24]} />
        <meshStandardMaterial color="#242a31" roughness={0.93} />
      </mesh>
      <mesh position={[-4.85, 1.65, -0.9]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 3.3, 6.1]} />
        <meshStandardMaterial color="#20262e" roughness={0.94} />
      </mesh>
      <mesh position={[-2.1, 0.13, -3.69]}>
        <boxGeometry args={[5.55, 0.16, 0.06]} />
        <meshStandardMaterial color="#10151d" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[-4.69, 0.13, -0.8]}>
        <boxGeometry args={[0.06, 0.16, 5.9]} />
        <meshStandardMaterial color="#10151d" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* Acoustic foam panels */}
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3].map((column) => (
          <mesh key={`${row}-${column}`} position={[-4.7, 1.65 + row * 0.39, -2.65 + column * 0.48]} rotation={[0, Math.PI / 2, Math.PI / 4]} castShadow>
            <boxGeometry args={[0.34, 0.34, 0.07]} />
            <meshStandardMaterial color={(row + column) % 2 ? "#151c26" : "#1a2330"} roughness={1} />
          </mesh>
        )),
      )}
      {/* Shelves and books */}
      <mesh position={[-2.4, 1.98, -3.5]} castShadow>
        <boxGeometry args={[1.9, 0.1, 0.55]} />
        <meshStandardMaterial color="#59422e" roughness={0.75} />
      </mesh>
      <instancedMesh ref={books} args={[undefined, undefined, 15]} castShadow>
        <boxGeometry args={[0.09, 0.32, 0.32]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <mesh position={[-1.68, 2.16, -3.48]} rotation={[0, 0.2, 0]}>
        <boxGeometry args={[0.24, 0.28, 0.24]} />
        <meshStandardMaterial color="#69727d" metalness={0.7} roughness={0.4} />
      </mesh>
      <RetroClock timeOfDay={timeOfDay} />
      {/* Desk: timber slab and dark steel legs */}
      <mesh position={[-1.45, 1.24, -2.15]} castShadow receiveShadow>
        <boxGeometry args={[3.55, 0.13, 1.32]} />
        <meshStandardMaterial color="#765238" roughness={0.58} metalness={0.05} />
      </mesh>
      {[-2.95, 0.05].map((x) => (
        <group key={x}>
          <Strut start={[x, 0.04, -2.65]} end={[x, 1.18, -2.65]} radius={0.055} color="#161c25" />
          <Strut start={[x, 0.04, -1.65]} end={[x, 1.18, -1.65]} radius={0.055} color="#161c25" />
          <Strut start={[x, 0.28, -2.65]} end={[x, 0.28, -1.65]} radius={0.035} color="#161c25" />
        </group>
      ))}
      <Monitor position={[-2.2, 2.02, -2.64]} rotation={[0, 0.17, 0]} variant="dashboard" interior={interior} overdrive={overdrive} />
      <Monitor position={[-0.45, 2.02, -2.64]} rotation={[0, -0.17, 0]} variant="terminal" interior={interior} overdrive={overdrive} />
      <Keyboard />
      <Coffee />
      <Coder />
      {/* Mouse and desk mat */}
      <mesh position={[-0.18, 1.315, -1.73]} scale={[0.09, 0.045, 0.14]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#151b26" roughness={0.38} />
      </mesh>
      <mesh position={[-1.25, 1.308, -1.76]}>
        <boxGeometry args={[2.05, 0.012, 0.65]} />
        <meshStandardMaterial color="#18212c" roughness={0.98} />
      </mesh>
      {/* Articulated desk lamp */}
      <group position={[0.05, 1.33, -2.48]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.2, 0.05, 16]} />
          <meshStandardMaterial color="#161b22" metalness={0.75} roughness={0.35} />
        </mesh>
        <Strut start={[0, 0, 0]} end={[0, 0.62, 0]} radius={0.025} />
        <Strut start={[0, 0.62, 0]} end={[-0.27, 0.94, 0.16]} radius={0.025} />
        <mesh position={[-0.29, 0.94, 0.18]} rotation={[0.5, 0, -0.4]}>
          <coneGeometry args={[0.17, 0.28, 16, 1, true]} />
          <meshStandardMaterial color="#202731" metalness={0.65} roughness={0.34} side={THREE.DoubleSide} />
        </mesh>
        <pointLight position={[-0.3, 0.8, 0.25]} color="#ffd19a" intensity={interior * 4.2} distance={4.2} decay={1.6} />
      </group>
      <ServerRack overdrive={overdrive} neon={neon} />
      <EdisonBulb position={[-3.4, 2.55, -0.7]} interior={interior} />
      <EdisonBulb position={[-0.2, 2.65, -1.1]} interior={interior} />
      {/* Wall conduit and tangled leads */}
      <Cable points={[[-4.65, 0.5, -3.3], [-4.64, 1.2, -3.3], [-4.63, 1.55, -3.1], [-4.62, 2.2, -3.05], [-4.61, 3.1, -2.8]]} radius={0.045} color="#343b45" />
      <Cable points={[[-4.58, 3.05, -3.4], [-3.4, 3.12, -3.55], [-2.4, 3.04, -3.58], [-1.1, 3.11, -3.55], [0.35, 3.02, -3.5]]} radius={0.032} color="#11151b" />
      <Cable points={[[-3.1, 0.06, -1.2], [-2.3, 0.04, -1.4], [-1.3, 0.035, -1.05], [-0.4, 0.04, -1.3], [0.4, 0.04, -0.95]]} radius={0.022} />
      {/* Rug grounds the work zone */}
      <mesh position={[-1.3, 0.025, -0.65]} receiveShadow>
        <boxGeometry args={[2.5, 0.025, 2.25]} />
        <meshStandardMaterial color="#182332" roughness={1} />
      </mesh>
      <Sparkles count={20} scale={[3.7, 2.4, 3]} position={[-1.5, 1.5, -1.7]} size={1.2} speed={0.12} opacity={0.22} color="#8edfff" />
    </group>
  );
}
