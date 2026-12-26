"use client";

import { useMemo } from "react";
import * as THREE from "three";

type Vec3 = readonly [number, number, number];

export function Strut({
  start,
  end,
  radius = 0.035,
  color = "#242a35",
  emissive,
  emissiveIntensity = 0,
}: {
  start: Vec3;
  end: Vec3;
  radius?: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const { midpoint, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    return {
      midpoint: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.clone().normalize(),
      ),
      length: direction.length(),
    };
  }, [start, end]);

  return (
    <mesh position={midpoint} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissiveIntensity}
        roughness={0.62}
        metalness={0.42}
      />
    </mesh>
  );
}

export function Cable({
  points,
  radius = 0.025,
  color = "#151922",
}: {
  points: Vec3[];
  radius?: number;
  color?: string;
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return new THREE.TubeGeometry(curve, Math.max(16, points.length * 8), radius, 6, false);
  }, [points, radius]);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={0.86} />
    </mesh>
  );
}

export function createCurvedPlane(width: number, height: number, curve = 0.13) {
  const segments = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= 1; row += 1) {
    for (let column = 0; column <= segments; column += 1) {
      const u = column / segments;
      const x = (u - 0.5) * width;
      positions.push(x, (0.5 - row) * height, curve * Math.pow(x / (width / 2), 2));
      uvs.push(u, 1 - row);
    }
  }
  for (let column = 0; column < segments; column += 1) {
    const a = column;
    const b = column + 1;
    const c = segments + 1 + column;
    const d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function NeonStroke({
  start,
  end,
  color,
  intensity = 3,
  radius = 0.022,
}: {
  start: Vec3;
  end: Vec3;
  color: string;
  intensity?: number;
  radius?: number;
}) {
  return (
    <Strut
      start={start}
      end={end}
      radius={radius}
      color={color}
      emissive={color}
      emissiveIntensity={intensity}
    />
  );
}
