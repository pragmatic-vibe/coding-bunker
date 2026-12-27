"use client";

import {
  Camera,
  CloudFog,
  CloudLightning,
  CloudRain,
  Code2,
  ExternalLink,
  Radio,
  Server,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ambientAudio } from "@/core/ambient-audio";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatTimeOfDay } from "@/core/time-lighting";
import { WEATHER_LABELS, type CameraPreset, type SceneState, type WeatherMode } from "@/core/types";
import { cn } from "@/lib/utils";

const WEATHER_ICONS = { clear: Sun, rain: CloudRain, storm: CloudLightning, fog: CloudFog } as const;
const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string; icon: typeof Camera }> = [
  { id: "overview", label: "Toàn cảnh", icon: Camera },
  { id: "desk", label: "Bàn setup", icon: Code2 },
  { id: "server", label: "Server", icon: Server },
  { id: "rooftop", label: "Sân thượng", icon: Radio },
];

function timePhase(time: number) {
  if (time < 5.5) return "Đêm khuya";
  if (time < 7.5) return "Bình minh";
  if (time < 16.5) return "Ban ngày";
  if (time < 19) return "Hoàng hôn";
  return "Night shift";
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 font-mono text-[8px] uppercase tracking-[0.2em] text-slate-500">{children}</div>;
}

interface HUDProps {
  state: SceneState;
  clockLabel: string;
  timeZone: string;
  onTimeChange: (time: number) => void;
  onLive: () => void;
  onWeather: (weather: WeatherMode) => void;
  onCamera: (camera: CameraPreset) => void;
  onOverdrive: (enabled: boolean) => void;
  onAudio: () => void;
}

export function SceneHUD({
  state,
  clockLabel,
  timeZone,
  onTimeChange,
  onLive,
  onWeather,
  onCamera,
  onOverdrive,
  onAudio,
}: HUDProps) {
  const handleAudioToggle = () => {
    void ambientAudio.setEnabled(!state.audioEnabled, state.weather);
    onAudio();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none p-3 sm:p-5">
      {/* Clock / live system status */}
      <section className="glass-panel pointer-events-auto absolute left-3 top-3 w-[232px] rounded-xl p-3.5 sm:left-5 sm:top-5 sm:w-[268px] sm:p-4" aria-label="System clock">
        <div className="flex items-center justify-between gap-3">
          <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-cyan-200/60">SGN.DEV // ROOFTOP 07</div>
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#4df7ff]" />
        </div>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <div className="font-mono text-[28px] font-medium leading-none tracking-[-0.055em] text-white tabular-nums sm:text-[34px]">
              {clockLabel}
            </div>
            <div className="mt-2 font-mono text-[8px] uppercase tracking-[0.15em] text-slate-500">
              {timeZone} · {timePhase(state.timeOfDay)}
            </div>
          </div>
          <Button
            variant={state.isLiveTime ? "default" : "outline"}
            size="xs"
            onClick={onLive}
            className={cn(
              "mb-0.5 h-6 gap-1.5 rounded-full px-2.5 font-mono text-[9px] tracking-[0.12em]",
              state.isLiveTime
                ? "animate-pulse-live bg-emerald-400/15 text-emerald-300 ring-1 ring-inset ring-emerald-300/30 hover:bg-emerald-400/25"
                : "text-slate-400",
            )}
            aria-label="LIVE: đồng bộ lại với giờ hệ thống"
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", state.isLiveTime ? "bg-emerald-300" : "bg-slate-500")} />
            LIVE
          </Button>
        </div>
        <div className="mt-3 flex gap-1.5 border-t border-white/[0.065] pt-2.5">
          <Badge className={state.weather === "storm" ? "border-indigo-300/20 text-indigo-200" : ""}>
            {WEATHER_LABELS[state.weather]}
          </Badge>
          <Badge className={state.overdrive ? "border-red-400/30 bg-red-500/10 text-red-300" : "text-slate-500"}>
            {state.overdrive ? "Overdrive" : "Chill mode"}
          </Badge>
        </div>
      </section>

      {/* About link + scene identity */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2 sm:right-5 sm:top-5">
        <a
          href="https://hoaxvo16-portfolio.pages.dev"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="About me — mở portfolio trong tab mới"
          title="About me"
          className="glass-panel group pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-cyan-100/85 transition-all hover:border-cyan-300/40 hover:text-white hover:shadow-[0_0_24px_-6px_rgba(77,247,255,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 sm:px-3"
        >
          <UserRound className="h-3.5 w-3.5 text-fuchsia-300/85 transition-colors group-hover:text-fuchsia-200" />
          <span className="hidden sm:inline">About me</span>
          <ExternalLink className="hidden h-3 w-3 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:block" />
        </a>
        <div className="hidden text-right lg:block">
          <div className="font-mono text-[9px] uppercase tracking-[0.28em] text-fuchsia-300/65">Interactive diorama</div>
          <h1 className="mt-1.5 max-w-[330px] text-[22px] font-medium leading-[1.08] tracking-[-0.035em] text-white/90">
            Saigon Cyberpunk<br />Coding Bunker
          </h1>
          <div className="mt-2 font-mono text-[8px] uppercase tracking-[0.17em] text-slate-500">10.7769° N · 106.7009° E</div>
        </div>
      </div>

      {/* Control deck */}
      <section className="glass-panel pointer-events-auto absolute bottom-3 left-1/2 w-[calc(100%-24px)] max-w-[940px] -translate-x-1/2 rounded-xl p-3 sm:bottom-5 sm:rounded-2xl sm:p-4" aria-label="Diorama controls">
        <div className="flex items-center justify-between gap-3">
          <GroupLabel>Timeline // 00:00 — 24:00</GroupLabel>
          <span className="font-mono text-[10px] text-cyan-200/80 tabular-nums">{formatTimeOfDay(state.timeOfDay, false)}</span>
        </div>
        <Slider
          value={[state.timeOfDay]}
          min={0}
          max={24}
          step={0.01}
          onValueChange={(value) => onTimeChange(value[0] ?? 0)}
          aria-label="Thời gian trong ngày"
          className="py-1.5"
        />
        <div className="mt-0.5 flex justify-between font-mono text-[7px] uppercase tracking-[0.08em] text-slate-600 sm:text-[8px]">
          <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
        </div>

        <div className="mt-3 grid gap-3 border-t border-white/[0.065] pt-3 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-5">
          <div>
            <GroupLabel>Thời tiết</GroupLabel>
            <div className="flex gap-1" role="group" aria-label="Chọn thời tiết">
              {(Object.keys(WEATHER_LABELS) as WeatherMode[]).map((weather) => {
                const Icon = WEATHER_ICONS[weather];
                const active = state.weather === weather;
                return (
                  <Button
                    key={weather}
                    size="xs"
                    variant={active ? "active" : "ghost"}
                    onClick={() => onWeather(weather)}
                    aria-pressed={active}
                    className={cn("gap-1.5 px-2 sm:px-2.5", active && weather === "storm" && "border-indigo-300/40 bg-indigo-400/15 text-indigo-100")}
                  >
                    <Icon className="h-3 w-3" />
                    {WEATHER_LABELS[weather]}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="md:justify-self-center">
            <GroupLabel>Góc nhìn</GroupLabel>
            <div className="flex gap-1" role="group" aria-label="Camera presets">
              {CAMERA_OPTIONS.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  size="xs"
                  variant={state.cameraPreset === id ? "active" : "ghost"}
                  onClick={() => onCamera(id)}
                  aria-pressed={state.cameraPreset === id}
                  className="gap-1.5 px-2 sm:px-2.5"
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/[0.055] pt-2.5 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <label htmlFor="overdrive" className="flex cursor-pointer items-center gap-2">
              <Zap className={cn("h-3.5 w-3.5", state.overdrive ? "text-red-400" : "text-slate-500")} />
              <span className={cn("font-mono text-[9px] uppercase tracking-[0.1em]", state.overdrive ? "text-red-300" : "text-slate-400")}>
                Overdrive
              </span>
              <Switch id="overdrive" checked={state.overdrive} onCheckedChange={onOverdrive} aria-label="Overdrive mode" />
            </label>
            <Button
              variant="ghost"
              size="xs"
              onClick={handleAudioToggle}
              aria-pressed={state.audioEnabled}
              aria-label={state.audioEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
              className={cn("gap-1.5 px-2", state.audioEnabled ? "text-cyan-200" : "text-slate-500")}
            >
              {state.audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden font-mono text-[9px] uppercase tracking-[0.08em] sm:inline">Âm thanh</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="absolute bottom-5 right-5 hidden font-mono text-[8px] uppercase tracking-[0.17em] text-slate-600 xl:block">
        Drag to orbit · Scroll to zoom
      </div>
    </div>
  );
}
