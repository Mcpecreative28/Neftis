export type Ev = { t: string; [k: string]: unknown };

/** Reads the newline-delimited event stream from /api/chat. */
export async function readEvents(body: ReadableStream<Uint8Array>, on: (e: Ev) => void) {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.trim()) continue;
      let e: Ev | null = null;
      try {
        e = JSON.parse(l) as Ev;
      } catch {
        /* skip a broken line */
      }
      if (e) on(e);
    }
  }
}
