"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { SceneHUD } from "@/components/SceneHUD";
import { ambientAudio } from "@/core/ambient-audio";
import { dateToTimeOfDay, formatTimeOfDay } from "@/core/time-lighting";
import type { CameraPreset, SceneState, WeatherMode } from "@/core/types";

const SceneCanvas = dynamic(() => import("@/scene/SceneCanvas"), {
  ssr: false,
  loading: () => (
    <div className="scene-loader flex h-full w-full flex-col items-center justify-center">
      <div className="font-mono text-[9px] uppercase tracking-[0.32em] text-cyan-200/70">Initializing rooftop</div>
      <div className="mt-3 text-2xl font-medium tracking-[-0.04em] text-white/90">Saigon Coding Bunker</div>
      <div className="loader-line mt-5 h-px w-48 bg-white/10" />
      <div className="mt-3 font-mono text-[8px] uppercase tracking-[0.2em] text-slate-600">Procedural geometry · WebGL</div>
    </div>
  ),
});

const INITIAL_STATE: SceneState = {
  timeOfDay: 12,
  isLiveTime: true,
  weather: "rain",
  overdrive: false,
  audioEnabled: false,
  cameraPreset: "overview",
};

export default function HomePage() {
  const [state, setState] = useState<SceneState>(INITIAL_STATE);
  const [clockDate, setClockDate] = useState<Date | null>(null);
  const [timeZone, setTimeZone] = useState("LOCAL TIME");

  useEffect(() => {
    setClockDate(new Date());
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ").toUpperCase());
    const clock = window.setInterval(() => setClockDate(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    if (!state.isLiveTime) return;
    const sync = () => {
      const now = new Date();
      setState((previous) => ({ ...previous, timeOfDay: dateToTimeOfDay(now) }));
    };
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, [state.isLiveTime]);

  useEffect(() => {
    ambientAudio.updateWeather(state.weather);
  }, [state.weather]);

  useEffect(() => () => ambientAudio.dispose(), []);

  const setTime = useCallback((timeOfDay: number) => {
    setState((previous) => ({ ...previous, timeOfDay, isLiveTime: false }));
  }, []);

  const setLive = useCallback(() => {
    setState((previous) => ({ ...previous, timeOfDay: dateToTimeOfDay(new Date()), isLiveTime: true }));
  }, []);

  const setWeather = useCallback((weather: WeatherMode) => {
    setState((previous) => ({ ...previous, weather }));
  }, []);

  const setCamera = useCallback((cameraPreset: CameraPreset) => {
    setState((previous) => ({ ...previous, cameraPreset }));
  }, []);

  const setOverdrive = useCallback((overdrive: boolean) => {
    setState((previous) => ({ ...previous, overdrive }));
  }, []);

  const toggleAudio = useCallback(() => {
    setState((previous) => ({ ...previous, audioEnabled: !previous.audioEnabled }));
  }, []);
  const clockLabel = state.isLiveTime
    ? clockDate
      ? formatTimeOfDay(dateToTimeOfDay(clockDate))
      : "--:--:--"
    : formatTimeOfDay(state.timeOfDay);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#050711]">
      <div className="absolute inset-0">
        <SceneCanvas state={state} />
      </div>
      <SceneHUD
        state={state}
        clockLabel={clockLabel}
        timeZone={timeZone}
        onTimeChange={setTime}
        onLive={setLive}
        onWeather={setWeather}
        onCamera={setCamera}
        onOverdrive={setOverdrive}
        onAudio={toggleAudio}
      />
      <div className="pointer-events-none absolute inset-0 z-[5] opacity-[0.055] [background-image:repeating-linear-gradient(0deg,transparent,transparent_3px,rgba(255,255,255,.15)_4px)]" />
    </main>
  );
}
