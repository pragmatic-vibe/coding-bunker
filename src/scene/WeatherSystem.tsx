"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { WeatherMode } from "@/core/types";
import { ambientAudio } from "@/core/ambient-audio";
import { damp, seededRandom } from "@/lib/utils";

const RAIN_COUNT = 900;

function Rain({ weather }: { weather: WeatherMode }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(() => {
    const random = seededRandom(1224);
    return Array.from({ length: RAIN_COUNT }, (_, index) => {
      const front = index % 5 === 0;
      return {
        front,
        x: front ? -5 + random() * 10 : 0.82 + random() * 4.65,
        y: random() * 10,
        z: front ? 3.88 + random() * 1.7 : -4.2 + random() * 7.95,
        speed: 6 + random() * 5,
        length: 0.65 + random() * 0.85,
      };
    });
  }, []);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    const active = weather === "rain" || weather === "storm";
    mesh.current.visible = active;
    if (!active) return;
    const storm = weather === "storm";
    mesh.current.count = storm ? RAIN_COUNT : 360;
    const dt = Math.min(delta, 0.05);
    drops.forEach((drop, index) => {
      drop.y -= drop.speed * dt * (storm ? 1.55 : 1);
      drop.x -= dt * (storm ? 1.7 : 0.65);
      if (drop.y < -0.8) drop.y = 8 + (index % 17) * 0.15;
      // Keep rain on the balcony/outside the cutaway rather than inside the room.
      if (drop.front && drop.x < -5.5) drop.x = 5.5;
      if (!drop.front && drop.x < 0.82) drop.x = 5.5;
      dummy.position.set(drop.x, drop.y, drop.z);
      dummy.rotation.set(0, 0, storm ? -0.28 : -0.16);
      dummy.scale.set(1, drop.length * (storm ? 1.35 : 1), 1);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, RAIN_COUNT]} frustumCulled={false} visible={false}>
      <boxGeometry args={[0.012, 0.34, 0.012]} />
      <meshBasicMaterial color="#a8d8ff" transparent opacity={0.27} depthWrite={false} />
    </instancedMesh>
  );
}

function Mist({ weather }: { weather: WeatherMode }) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const count = 190;
  const particles = useMemo(() => {
    const random = seededRandom(444);
    return Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      radius: 2.8 + random() * 4.6,
      height: -1.6 + random() * 1.9,
      speed: 0.025 + random() * 0.055,
      drift: random() * Math.PI * 2,
    }));
  }, []);
  const positions = useMemo(() => new Float32Array(count * 3), []);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "rgba(220,235,255,.7)");
      gradient.addColorStop(0.35, "rgba(175,205,230,.28)");
      gradient.addColorStop(1, "rgba(120,160,190,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }, delta) => {
    if (!points.current) return;
    const foggy = weather === "fog";
    const activeCount = foggy ? count : 72;
    points.current.geometry.setDrawRange(0, activeCount);
    const attribute = points.current.geometry.attributes.position as THREE.BufferAttribute;
    particles.forEach((particle, index) => {
      const angle = particle.angle + clock.elapsedTime * particle.speed * (foggy ? 2.2 : 1);
      const radius = particle.radius + Math.sin(clock.elapsedTime * 0.18 + particle.drift) * 0.45;
      attribute.setXYZ(
        index,
        Math.cos(angle) * radius,
        particle.height + Math.sin(clock.elapsedTime * 0.35 + particle.drift) * 0.32 + (foggy ? 0.65 : 0),
        Math.sin(angle) * radius,
      );
    });
    attribute.needsUpdate = true;
    if (material.current) {
      material.current.opacity = damp(material.current.opacity, foggy ? 0.42 : weather === "storm" ? 0.18 : 0.13, 2, delta);
      material.current.size = damp(material.current.size, foggy ? 2.15 : 1.35, 2, delta);
    }
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={material}
        map={texture}
        color="#a9bfd2"
        size={1.4}
        transparent
        opacity={0.14}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function Lightning({ weather }: { weather: WeatherMode }) {
  const flash = useRef(0);
  const nextStrike = useRef(3.5);
  const light = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const bolt = useRef<THREE.LineSegments>(null);
  const boltMaterial = useRef<THREE.LineBasicMaterial>(null);
  const positions = useMemo(() => new Float32Array(14 * 3), []);

  useFrame(({ clock }, delta) => {
    const storm = weather === "storm";
    if (storm && clock.elapsedTime >= nextStrike.current) {
      flash.current = 1;
      nextStrike.current = clock.elapsedTime + 4 + Math.random() * 7;
      let x = -4 + Math.random() * 8;
      let z = -8 - Math.random() * 3;
      for (let index = 0; index < 14; index += 1) {
        const progress = index / 13;
        x += (Math.random() - 0.5) * 0.8;
        z += (Math.random() - 0.5) * 0.25;
        positions[index * 3] = x;
        positions[index * 3 + 1] = 15 - progress * 11;
        positions[index * 3 + 2] = z;
      }
      if (bolt.current) {
        const attribute = bolt.current.geometry.attributes.position as THREE.BufferAttribute;
        attribute.needsUpdate = true;
        bolt.current.geometry.computeBoundingSphere();
      }
      ambientAudio.triggerThunder();
    }
    flash.current = Math.max(0, flash.current - delta * 3.6);
    const flicker = flash.current > 0 ? Math.max(0, Math.sin(flash.current * 46)) * flash.current : 0;
    if (light.current) light.current.intensity = storm ? flicker * 8 : 0;
    if (fill.current) fill.current.intensity = storm ? flicker * 32 : 0;
    if (bolt.current) bolt.current.visible = storm && flicker > 0.12;
    if (boltMaterial.current) boltMaterial.current.opacity = flicker;
  });

  return (
    <>
      <directionalLight ref={light} position={[2, 12, 3]} intensity={0} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight ref={fill} position={[0, 7, 1]} color="#d6e5ff" intensity={0} distance={28} decay={2} />
      <lineSegments ref={bolt} visible={false} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial ref={boltMaterial} color="#e7f2ff" transparent opacity={0} toneMapped={false} />
      </lineSegments>
    </>
  );
}

export function WeatherSystem({ weather }: { weather: WeatherMode }) {
  return (
    <>
      <Rain weather={weather} />
      <Mist weather={weather} />
      <Lightning weather={weather} />
      <Sparkles
        count={weather === "clear" ? 65 : 18}
        scale={[12, 7, 10]}
        position={[0, 2, 0]}
        size={1.35}
        speed={0.16}
        opacity={weather === "clear" ? 0.35 : 0.1}
        color="#ffe0a6"
      />
    </>
  );
}
