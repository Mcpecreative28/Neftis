export type Att = {
  id: string;
  kind: "image" | "pdf" | "text";
  name: string;
  mime: string;
  size: number;
  data?: string;
  preview?: string;
};

// Vercel functions accept about 4.5 MB per request, so attachments are capped well below that.
export const MAX_TOTAL = 3_000_000;

const split = (url: string) => url.slice(url.indexOf(",") + 1);
const bytes = (b64: string) => Math.floor(b64.length * 0.75);

function shrink(src: CanvasImageSource, w: number, h: number, max: number, q: number): string {
  const s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s));
  c.height = Math.max(1, Math.round(h * s));
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Image processing is not available in this browser");
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}

/** Photos are resized and re-encoded in the browser so they stay small. */
export async function fromImage(file: File): Promise<Att> {
  const bmp = await createImageBitmap(file);
  const url = shrink(bmp, bmp.width, bmp.height, 1568, 0.82);
  bmp.close();
  const data = split(url);
  return { id: crypto.randomUUID(), kind: "image", name: file.name, mime: "image/jpeg", size: bytes(data), data, preview: url };
}

/** Videos are turned into evenly spaced frames, so any vision model can look at them. */
export async function fromVideo(file: File): Promise<Att[]> {
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    await new Promise<void>((res, rej) => {
      v.onloadedmetadata = () => res();
      v.onerror = () => rej(new Error("This video format cannot be read in the browser"));
    });
    const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
    const n = 6;
    const out: Att[] = [];
    for (let i = 0; i < n; i++) {
      const seeked = new Promise<void>((res) => { v.onseeked = () => res(); });
      v.currentTime = Math.max(0.01, (dur * (i + 0.5)) / n);
      await seeked;
      const du = shrink(v, v.videoWidth, v.videoHeight, 768, 0.7);
      const data = split(du);
      out.push({ id: crypto.randomUUID(), kind: "image", name: file.name + " (frame " + (i + 1) + "/" + n + ")", mime: "image/jpeg", size: bytes(data), data, preview: du });
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function fromDoc(file: File): Promise<Att> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > 2_500_000) throw new Error("That PDF is larger than 2.5 MB");
    const buf = new Uint8Array(await file.arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { id: crypto.randomUUID(), kind: "pdf", name: file.name, mime: "application/pdf", size: file.size, data: btoa(s) };
  }
  const text = await file.text();
  if (text.includes("\u0000")) throw new Error("This file type cannot be read as text. Try PDF, TXT, MD, CSV, JSON or code files");
  if (text.length > 150_000) throw new Error("That file is longer than 150,000 characters");
  return { id: crypto.randomUUID(), kind: "text", name: file.name, mime: "text/plain", size: text.length, data: text };
}
