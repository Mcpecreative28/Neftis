"use client";

import { useEffect, useRef, useState } from "react";

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

const melody = [
  392, 0, 523.25, 0, 587.33, 0, 523.25, 0,
  440, 0, 392, 0, 329.63, 0, 392, 0,
  523.25, 0, 587.33, 0, 659.25, 0, 587.33, 0,
  523.25, 0, 440, 0, 392, 0, 329.63, 0,
];
const chords = [
  [130.81, 164.81, 196],
  [174.61, 220, 261.63],
  [196, 246.94, 293.66],
  [146.83, 174.61, 220],
];

function playTone(
  context: AudioContext,
  output: AudioNode,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  waveform: OscillatorType = "sine",
) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.035);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(envelope);
  envelope.connect(output);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
}

export default function NeftisSoundscape() {
  const [enabled, setEnabled] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  function stopMusic() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    const context = contextRef.current;
    contextRef.current = null;
    if (context) {
      void context.close();
    }
    setEnabled(false);
  }

  async function startMusic() {
    const AudioContextConstructor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
    if (!AudioContextConstructor) return;

    const context = new AudioContextConstructor();
    const master = context.createGain();
    const filter = context.createBiquadFilter();
    const delay = context.createDelay(0.8);
    const feedback = context.createGain();
    master.gain.value = 0.62;
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    delay.delayTime.value = 0.28;
    feedback.gain.value = 0.13;
    master.connect(filter);
    filter.connect(context.destination);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(context.destination);

    try {
      await context.resume();
    } catch {
      await context.close();
      return;
    }

    contextRef.current = context;
    setEnabled(true);

    const beatSeconds = 60 / 76 / 2;
    let step = 0;
    let nextStepAt = context.currentTime + 0.08;

    const scheduleStep = () => {
      const now = context.currentTime;
      while (nextStepAt < now + 0.22) {
        const bar = Math.floor(step / 8) % chords.length;
        if (step % 8 === 0) {
          const chord = chords[bar];
          chord.forEach((frequency, index) => {
            playTone(context, master, frequency, nextStepAt, 3.05, index === 0 ? 0.012 : 0.008, "triangle");
          });
          playTone(context, master, chord[0] / 2, nextStepAt, 0.8, 0.025, "sine");
        }
        const note = melody[step];
        if (note > 0) {
          playTone(context, master, note, nextStepAt, 0.46, 0.038, "sine");
          playTone(context, master, note * 2, nextStepAt + 0.012, 0.24, 0.009, "triangle");
        }
        nextStepAt += beatSeconds;
        step = (step + 1) % melody.length;
      }
    };

    scheduleStep();
    timerRef.current = window.setInterval(scheduleStep, 90);
  }

  async function toggle() {
    if (contextRef.current) {
      stopMusic();
      return;
    }
    await startMusic();
  }

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    if (contextRef.current) void contextRef.current.close();
  }, []);

  return (
    <button
      type="button"
      className="icon-button neftis-sound-toggle"
      onClick={() => void toggle()}
      aria-label={enabled ? "Matikan musik Neftis" : "Putar musik Neftis"}
      aria-pressed={enabled}
      title={enabled ? "Musik Neftis aktif" : "Putar musik Neftis"}
    >
      <span aria-hidden="true">{enabled ? "♫" : "♪"}</span>
      <span className="sr-only">{enabled ? "Musik aktif" : "Musik mati"}</span>
    </button>
  );
}
