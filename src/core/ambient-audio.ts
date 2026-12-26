import type { WeatherMode } from "./types";

const RAIN_LEVELS: Record<WeatherMode, number> = {
  clear: 0,
  rain: 0.65,
  storm: 1,
  fog: 0.15,
};

/**
 * Zero-asset ambient soundscape. The AudioContext is only constructed by
 * setEnabled(true), which is always called from a HUD user interaction.
 */
export class AmbientAudioEngine {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private enabled = false;
  private weather: WeatherMode = "clear";

  async setEnabled(enabled: boolean, weather: WeatherMode = this.weather): Promise<void> {
    this.enabled = enabled;
    this.weather = weather;

    if (enabled) {
      if (!this.context) this.initialize();
      if (this.context?.state === "suspended") await this.context.resume();
    }

    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(enabled ? 0.42 : 0, now, 0.12);
    this.updateWeather(weather);
  }

  updateWeather(weather: WeatherMode): void {
    this.weather = weather;
    if (!this.context || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(RAIN_LEVELS[weather], this.context.currentTime, 0.38);
  }

  triggerThunder(): void {
    if (!this.enabled || !this.context || !this.masterGain) return;

    const context = this.context;
    const now = context.currentTime;
    const duration = 2.8;
    const frameCount = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;

    for (let index = 0; index < frameCount; index += 1) {
      const white = Math.random() * 2 - 1;
      brown = (brown + white * 0.035) / 1.025;
      const progress = index / frameCount;
      // A little brown noise adds body while the exponential envelope removes
      // the tail cleanly, avoiding a hard cut at the end of the buffer.
      data[index] = (white * 0.24 + brown * 2.8) * Math.exp(-3.6 * progress);
    }

    const source = context.createBufferSource();
    source.buffer = buffer;

    const lowpass = context.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(220, now);
    lowpass.frequency.exponentialRampToValueAtTime(65, now + duration);
    lowpass.Q.value = 0.72;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.82, now + 0.15);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(lowpass).connect(envelope).connect(this.masterGain);
    source.onended = () => {
      source.disconnect();
      lowpass.disconnect();
      envelope.disconnect();
    };
    source.start(now);
    source.stop(now + duration);
  }

  dispose(): void {
    const context = this.context;
    this.context = null;
    this.masterGain = null;
    this.rainGain = null;
    this.fanGain = null;
    this.enabled = false;
    if (context && context.state !== "closed") void context.close();
  }

  private initialize(): void {
    const context = new AudioContext();
    this.context = context;

    this.masterGain = context.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(context.destination);

    // Two seconds of seamless, independently generated stereo pink noise.
    const seconds = 2;
    const buffer = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let index = 0; index < data.length; index += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[index] = pink * 0.085;
      }
    }

    const rainSource = context.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const rainLowpass = context.createBiquadFilter();
    rainLowpass.type = "lowpass";
    rainLowpass.frequency.value = 1100;
    rainLowpass.Q.value = 0.55;

    this.rainGain = context.createGain();
    this.rainGain.gain.value = 0;
    rainSource.connect(rainLowpass).connect(this.rainGain).connect(this.masterGain);
    rainSource.start();

    // Barely audible PC / AC hum, present even in clear weather.
    const fan = context.createOscillator();
    fan.type = "sine";
    fan.frequency.value = 62;
    const fanLowpass = context.createBiquadFilter();
    fanLowpass.type = "lowpass";
    fanLowpass.frequency.value = 120;
    this.fanGain = context.createGain();
    this.fanGain.gain.value = 0.04;
    fan.connect(fanLowpass).connect(this.fanGain).connect(this.masterGain);
    fan.start();

    this.updateWeather(this.weather);
  }
}

export const ambientAudio = new AmbientAudioEngine();
