"use client";

import { useEffect, useRef, useState } from "react";

export default function NeftisSoundscape() {
  const [enabled, setEnabled] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<OscillatorNode[]>([]);

  function toggle() {
    if (contextRef.current) {
      nodesRef.current.forEach((node) => { try { node.stop(); } catch {} });
      nodesRef.current = [];
      void contextRef.current.close();
      contextRef.current = null;
      setEnabled(false);
      return;
    }
    try {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 0.012;
      master.connect(context.destination);
      const notes = [110, 164.81, 220];
      const oscillators = notes.map((frequency, index) => {
        const oscillator = context.createOscillator();
        const voice = context.createGain();
        oscillator.type = index === 1 ? "triangle" : "sine";
        oscillator.frequency.value = frequency;
        voice.gain.value = index === 0 ? 0.7 : 0.28;
        oscillator.connect(voice);
        voice.connect(master);
        oscillator.start();
        return oscillator;
      });
      contextRef.current = context;
      nodesRef.current = oscillators;
      void context.resume();
      setEnabled(true);
    } catch {
      setEnabled(false);
    }
  }

  useEffect(() => () => {
    nodesRef.current.forEach((node) => { try { node.stop(); } catch {} });
    if (contextRef.current) void contextRef.current.close();
  }, []);

  return <button type="button" className="icon-button neftis-sound-toggle" onClick={toggle} aria-label={enabled ? "Matikan ambience Neftis" : "Nyalakan ambience Neftis"} aria-pressed={enabled} title={enabled ? "Ambience aktif" : "Ambience mati"}>{enabled ? "♫" : "♪"}</button>;
}
