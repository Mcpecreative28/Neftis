export const FILE_GUIDE = [
  'File output: when the user asks for a file, document, image, video or any downloadable result, put the complete content in a fenced block whose info string is file:NAME.EXT (no spaces in NAME). Neftis turns the block into a download card.',
  'Supported extensions: txt, md, csv, tsv, json, xml, yaml, html, css, js, ts, py, sql, sh, ics, svg, docx, pdf, xlsx, png, webm, wav.',
  'docx and pdf: write the content as Markdown (headings, paragraphs, lists, tables). xlsx: write CSV or one Markdown table.',
  'Images: write one complete standalone SVG with a viewBox in file:NAME.svg, or in file:NAME.png to receive a PNG. Use pure SVG with no external resources.',
  'Video: write one animated SVG (SMIL or CSS animation that loops) with width, height and data-seconds=N (2 to 30) on the svg element, inside file:NAME.webm. Neftis records it as WebM in the browser.',\n  'Music: for a simple original synthesized melody, write JSON with tempo, waveform, volume and notes [{pitch, beats, velocity}] inside file:NAME.wav. Supported waveforms are sine, triangle, square and sawtooth; note names use C4/F#3/Bb4 notation. The browser renders a monophonic WAV, not studio-quality audio.',
  'Use a file block only when a file is wanted, and explain briefly outside the block.',
].join('\n');
