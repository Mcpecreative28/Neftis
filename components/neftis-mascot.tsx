"use client";

import { useEffect, useState } from "react";

export type NeftisPose = "calm" | "wave" | "crystal" | "think" | "work" | "cheer" | "book" | "shy" | "sleep";

const poses: Record<NeftisPose, string> = {
  calm: "0% 0%", wave: "50% 0%", crystal: "100% 0%",
  think: "0% 50%", work: "50% 50%", cheer: "100% 50%",
  book: "0% 100%", shy: "50% 100%", sleep: "100% 100%",
};
const idlePoses: NeftisPose[] = ["calm", "sleep", "think", "wave", "book", "shy"];

export function NeftisMascot({ pose = "calm", className = "", interactive = true }: { pose?: NeftisPose; className?: string; interactive?: boolean }) {
  const [activePose, setActivePose] = useState<NeftisPose>(pose);
  const [reaction, setReaction] = useState<"idle" | "hello" | "excited">("idle");

  useEffect(() => {
    setActivePose(pose);
  }, [pose]);

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let index = Math.max(0, idlePoses.indexOf(pose));
    const timer = window.setInterval(() => {
      if (reaction !== "idle") return;
      index = (index + 1) % idlePoses.length;
      setActivePose(idlePoses[index]);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [pose, reaction]);

  function greet() {
    setReaction("excited");
    setActivePose("cheer");
    window.setTimeout(() => {
      setReaction("idle");
      setActivePose(pose);
    }, 1500);
  }

  const art = <>
    <span className="neftis-mascot-art" role="img" aria-label="Neftis chibi" style={{ backgroundImage: "url(/neftis-chibi-sprite.webp)", backgroundSize: "300% 300%", backgroundRepeat: "no-repeat", backgroundPosition: poses[activePose] }} />
    <span className="neftis-mascot-spark" aria-hidden="true">✦</span>
    <span className="neftis-mascot-ripple" aria-hidden="true" />
  </>;
  if (!interactive) return <span className={`neftis-mascot ${className}`} data-reaction={reaction} role="img" aria-label="Neftis chibi">{art}</span>;
  return (
    <button
      type="button"
      className={`neftis-mascot ${className}`}
      data-reaction={reaction}
      aria-label="Sapa Neftis"
      onClick={greet}
      onPointerEnter={() => { if (reaction === "idle") { setReaction("hello"); setActivePose("wave"); } }}
      onPointerLeave={() => { if (reaction === "hello") { setReaction("idle"); setActivePose(pose); } }}
      title="Sapa Neftis"
    >
      {art}
    </button>
  );
}
