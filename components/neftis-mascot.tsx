"use client";

import { useState } from "react";

export type NeftisPose = "calm" | "wave" | "crystal" | "think" | "work" | "cheer" | "book" | "shy" | "sleep";

const poses: Record<NeftisPose, string> = {
  calm: "0% 0%",
  wave: "50% 0%",
  crystal: "100% 0%",
  think: "0% 50%",
  work: "50% 50%",
  cheer: "100% 50%",
  book: "0% 100%",
  shy: "50% 100%",
  sleep: "100% 100%",
};

export function NeftisMascot({ pose = "calm", className = "" }: { pose?: NeftisPose; className?: string }) {
  const [cheered, setCheered] = useState(false);
  const activePose = cheered ? "cheer" : pose;
  return (
    <button
      type="button"
      className={`neftis-mascot ${className}`}
      aria-label="Sapa Neftis"
      onClick={() => setCheered((value) => !value)}
      title="Sapa Neftis"
    >
      <span
        className="neftis-mascot-art"
        role="img"
        aria-label="Neftis chibi"
        style={{ backgroundPosition: poses[activePose] }}
      />
      <span className="neftis-mascot-spark" aria-hidden="true">✦</span>
    </button>
  );
}
