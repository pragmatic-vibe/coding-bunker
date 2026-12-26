export type WeatherMode = "clear" | "rain" | "storm" | "fog";
export type CameraPreset = "overview" | "desk" | "server" | "rooftop";

export interface SceneState {
  timeOfDay: number;
  isLiveTime: boolean;
  weather: WeatherMode;
  overdrive: boolean;
  audioEnabled: boolean;
  cameraPreset: CameraPreset;
}

export interface CameraPose {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const CAMERA_POSES: Record<CameraPreset, CameraPose> = {
  overview: { position: [14.2, 11.2, 16.2], target: [0, 0.5, 0] },
  desk: { position: [3.6, 3.15, 3.7], target: [-1.25, 1.45, -2.05] },
  server: { position: [0.35, 2.75, 1.4], target: [-3.65, 1.35, -2.7] },
  rooftop: { position: [10.4, 5.5, 7.3], target: [2.8, 1.65, -1.3] },
};

export const WEATHER_LABELS: Record<WeatherMode, string> = {
  clear: "Nắng",
  rain: "Mưa",
  storm: "Bão",
  fog: "Sương",
};
