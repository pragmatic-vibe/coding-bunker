export type RGB = readonly [number, number, number];

export interface TimeLighting {
  daylight: number;
  night: number;
  neon: number;
  interior: number;
  sunIntensity: number;
  moonIntensity: number;
  ambientIntensity: number;
  sunPosition: RGB;
  moonPosition: RGB;
  sunColor: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: number): RGB {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

export function mixColor(a: number, b: number, t: number): number {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const channel = (index: 0 | 1 | 2) => Math.round(lerp(ca[index], cb[index], clamp01(t)));
  return (channel(0) << 16) | (channel(1) << 8) | channel(2);
}

function keyedColor(time: number, keys: Array<[number, number]>): number {
  const wrapped = ((time % 24) + 24) % 24;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const current = keys[index];
    const next = keys[index + 1];
    if (current && next && wrapped >= current[0] && wrapped <= next[0]) {
      return mixColor(current[1], next[1], (wrapped - current[0]) / (next[0] - current[0]));
    }
  }
  return keys[keys.length - 1]?.[1] ?? 0x000000;
}

const SKY_TOP: Array<[number, number]> = [
  [0, 0x030510], [4.8, 0x070a1b], [5.8, 0x342447], [7, 0x5684ad],
  [10, 0x4c91c4], [14, 0x4389bd], [17.2, 0x536480], [18.2, 0x5c2d52],
  [19.3, 0x121128], [24, 0x030510],
];
const SKY_BOTTOM: Array<[number, number]> = [
  [0, 0x11132a], [4.8, 0x26203d], [5.8, 0xcf715f], [7, 0xf2bd8b],
  [10, 0xc2e0e8], [14, 0xb6d9e7], [17.2, 0xe5a078], [18.2, 0xd75c78],
  [19.3, 0x27203f], [24, 0x11132a],
];
const SUN_COLOR: Array<[number, number]> = [
  [0, 0x8fa9ff], [5.3, 0xff9a65], [6.4, 0xffcf8b], [9, 0xfff2d2],
  [14, 0xfff4df], [17, 0xffb066], [18.2, 0xff654f], [19, 0x7c83d8], [24, 0x8fa9ff],
];

export function getTimeLighting(input: number): TimeLighting {
  const time = ((input % 24) + 24) % 24;
  const daylight = smoothstep(5.25, 7.25, time) * (1 - smoothstep(17.35, 19.1, time));
  const night = 1 - daylight;
  const eveningNeon = smoothstep(17.3, 18.8, time);
  const dawnDim = 1 - smoothstep(5.5, 7, time);
  const neon = clamp01(Math.max(eveningNeon, dawnDim) * (0.72 + night * 0.28));
  const interior = clamp01(Math.max(smoothstep(17.1, 18.5, time), 1 - smoothstep(5.7, 7.1, time)));

  const solarProgress = clamp01((time - 5.5) / 12.5);
  const solarAngle = solarProgress * Math.PI;
  const sunPosition: RGB = [
    Math.cos(solarAngle) * 10,
    Math.max(-3, Math.sin(solarAngle) * 11),
    4 + Math.sin(solarAngle * 0.75) * 4,
  ];
  const lunarProgress = time >= 18 ? (time - 18) / 12 : (time + 6) / 12;
  const lunarAngle = lunarProgress * Math.PI;
  const moonPosition: RGB = [
    Math.cos(lunarAngle) * -9,
    Math.max(2, Math.sin(lunarAngle) * 10),
    -5 + Math.sin(lunarAngle) * 3,
  ];

  return {
    daylight,
    night,
    neon,
    interior,
    sunIntensity: daylight * 2.6,
    moonIntensity: night * 0.72,
    ambientIntensity: 0.34 + daylight * 0.46,
    sunPosition,
    moonPosition,
    sunColor: keyedColor(time, SUN_COLOR),
    skyTop: keyedColor(time, SKY_TOP),
    skyBottom: keyedColor(time, SKY_BOTTOM),
    fogColor: mixColor(keyedColor(time, SKY_BOTTOM), 0x121529, night * 0.55),
  };
}

export function formatTimeOfDay(time: number, withSeconds = true): string {
  const totalSeconds = Math.floor((((time % 24) + 24) % 24) * 3600);
  const hours = Math.floor(totalSeconds / 3600) % 24;
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const base = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  return withSeconds ? `${base}:${String(seconds).padStart(2, "0")}` : base;
}

export function dateToTimeOfDay(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}
